import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DEPOSIT_RULES,
  PUBLIC_LISTING_STATUSES,
  type DepositDto,
  type DepositDecisionResponseDto,
  type LedgerEntryDto,
} from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/request';
import type { CreateDepositDto } from './escrow.dto';
import { PaymentGatewayService } from './payment-gateway.service';

const PUBLIC = PUBLIC_LISTING_STATUSES as readonly string[];

function depositPercent(): number {
  return Number(process.env.DEPOSIT_PERCENT ?? DEPOSIT_RULES.PERCENT);
}
function depositMin(): bigint {
  return BigInt(process.env.DEPOSIT_MIN_VND ?? DEPOSIT_RULES.MIN_VND);
}
function depositMax(): bigint {
  return BigInt(process.env.DEPOSIT_MAX_VND ?? DEPOSIT_RULES.MAX_VND);
}
function holdHours(): number {
  return Number(process.env.DEPOSIT_HOLD_HOURS ?? DEPOSIT_RULES.HOLD_HOURS);
}

export function computeDepositAmount(askingPrice: bigint): bigint {
  const raw = (askingPrice * BigInt(depositPercent())) / 100n;
  const min = depositMin();
  const max = depositMax();
  return raw < min ? min : raw > max ? max : raw;
}

type DepositRow = Prisma.EscrowDepositGetPayload<object>;

@Injectable()
export class EscrowService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: PaymentGatewayService,
  ) {}

  /** `BR-18`: one HELD deposit per buyer+listing; idempotent by payment token key. */
  async createHold(
    buyerId: string,
    listingId: string,
    dto: CreateDepositDto,
  ): Promise<DepositDto> {
    const byKey = await this.prisma.escrowDeposit.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (byKey) return this.toDto(byKey);

    const { gatewayRef, tokenHash } = this.gateway.chargeSandbox(dto.paymentToken);

    try {
      const deposit = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM car_listings WHERE id = ${listingId}::uuid FOR UPDATE`;
        const listing = await tx.carListing.findUnique({
          where: { id: listingId },
          select: {
            id: true,
            status: true,
            sellerId: true,
            askingPrice: true,
            seller: { select: { role: true, sellerProfile: { select: { kycStatus: true } } } },
          },
        });
        if (!listing || !PUBLIC.includes(listing.status)) {
          throw new NotFoundException({
            code: 'LISTING_NOT_PUBLIC',
            message: 'Only public vehicles can receive a deposit.',
          });
        }
        if (listing.seller.role !== 'DEALER' || listing.seller.sellerProfile?.kycStatus !== 'VERIFIED') {
          throw new ForbiddenException({
            code: 'KYC_REQUIRED',
            message: 'This dealer is not verified to receive deposits.',
          });
        }

        const existing = await tx.escrowDeposit.findFirst({
          where: { buyerId, listingId, status: 'HELD' },
        });
        if (existing) {
          if (existing.buyerId === buyerId) return existing;
          throw new ConflictException({
            code: 'LISTING_ON_HOLD',
            message: 'This vehicle is already held by another deposit.',
          });
        }

        const created = await tx.escrowDeposit.create({
          data: {
            buyerId,
            sellerId: listing.sellerId,
            listingId,
            askingPriceSnapshot: listing.askingPrice,
            depositAmount: computeDepositAmount(listing.askingPrice),
            status: 'HELD',
            expiresAt: new Date(Date.now() + holdHours() * 60 * 60 * 1000),
            paymentTokenHash: tokenHash,
            gatewayRef,
            idempotencyKey: dto.idempotencyKey,
          },
        });
        await tx.escrowLedgerEntry.create({
          data: {
            depositId: created.id,
            eventType: 'HOLD',
            amount: created.depositAmount,
            actorId: buyerId,
            gatewayEventId: `hold:${dto.idempotencyKey}`,
          },
        });
        return created;
      });
      return this.toDto(deposit);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const existing = await this.prisma.escrowDeposit.findFirst({
          where: { listingId, status: 'HELD' },
        });
        if (existing && existing.buyerId === buyerId) return this.toDto(existing);
        throw new ConflictException({
          code: 'LISTING_ON_HOLD',
          message: 'This vehicle is already held by another deposit.',
        });
      }
      throw error;
    }
  }

  async listBuyer(buyerId: string, status: string | undefined, page: number, limit: number) {
    const where = { buyerId, ...(status ? { status: status as never } : {}) };
    const [rows, total] = await Promise.all([
      this.prisma.escrowDeposit.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.escrowDeposit.count({ where }),
    ]);
    const items = await Promise.all(rows.map((row) => this.expireIfNeeded(row)));
    return paginate(items.map((row) => this.toDto(row)), total, page, limit);
  }

  async getById(user: AuthenticatedUser, id: string): Promise<DepositDto> {
    const row = await this.prisma.escrowDeposit.findUnique({ where: { id } });
    if (!row) throw new NotFoundException({ code: 'DEPOSIT_NOT_FOUND', message: 'Deposit was not found.' });
    const isAdmin = user.role === 'ADMIN';
    const isParty = row.buyerId === user.sub || row.sellerId === user.sub;
    if (!isAdmin && !isParty) {
      throw new ForbiddenException({ code: 'NOT_RESOURCE_OWNER', message: 'Deposit is not accessible.' });
    }
    return this.toDto(await this.expireIfNeeded(row));
  }

  /** `BR-19`: release only after COMPLETED inspection. */
  async release(adminId: string, id: string): Promise<DepositDecisionResponseDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM escrow_deposits WHERE id = ${id}::uuid FOR UPDATE`;
      const deposit = await tx.escrowDeposit.findUnique({ where: { id } });
      if (!deposit) throw new NotFoundException({ code: 'DEPOSIT_NOT_FOUND', message: 'Deposit was not found.' });
      if (deposit.status !== 'HELD') {
        if (deposit.status === 'REFUNDED' && deposit.expiresAt < new Date()) { /* already decided */ }
        throw new ConflictException({ code: 'DEPOSIT_ALREADY_DECIDED', message: 'Deposit is already decided.' });
      }
      const inspection = deposit.inspectionId
        ? await tx.inspection.findUnique({ where: { id: deposit.inspectionId } })
        : await tx.inspection.findFirst({ where: { depositId: id, status: 'COMPLETED' } });
      if (!inspection || inspection.status !== 'COMPLETED') {
        throw new ConflictException({
          code: 'ESCROW_RELEASE_BLOCKED',
          message: 'Escrow can only be released after a completed inspection.',
        });
      }
      const now = new Date();
      await tx.escrowDeposit.update({
        where: { id },
        data: { status: 'RELEASED', decidedBy: adminId, decidedAt: now },
      });
      const ledger = await tx.escrowLedgerEntry.create({
        data: { depositId: id, eventType: 'RELEASE', amount: deposit.depositAmount, actorId: adminId },
      });
      return { id, status: 'RELEASED', decidedBy: adminId, decidedAt: now.toISOString(), ledgerEntryId: ledger.id };
    });
  }

  async refund(adminId: string, id: string, reason?: string): Promise<DepositDecisionResponseDto> {
    const trimmed = reason?.trim() ?? '';
    if (!trimmed) {
      throw new BadRequestException({ code: 'REASON_REQUIRED', message: 'A non-empty refund reason is required.' });
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM escrow_deposits WHERE id = ${id}::uuid FOR UPDATE`;
      const deposit = await tx.escrowDeposit.findUnique({ where: { id } });
      if (!deposit) throw new NotFoundException({ code: 'DEPOSIT_NOT_FOUND', message: 'Deposit was not found.' });
      if (deposit.status !== 'HELD') {
        throw new ConflictException({ code: 'DEPOSIT_ALREADY_DECIDED', message: 'Deposit is already decided.' });
      }
      const now = new Date();
      await tx.escrowDeposit.update({
        where: { id },
        data: { status: 'REFUNDED', decisionReason: trimmed, decidedBy: adminId, decidedAt: now },
      });
      const ledger = await tx.escrowLedgerEntry.create({
        data: { depositId: id, eventType: 'REFUND', amount: deposit.depositAmount, actorId: adminId, reason: trimmed },
      });
      return { id, status: 'REFUNDED', decidedBy: adminId, decidedAt: now.toISOString(), ledgerEntryId: ledger.id };
    });
  }

  /** Sandbox webhook: exactly-once per gateway_event_id (`NFR-11`). */
  async handleWebhook(
    body: unknown,
    signature: string | undefined,
  ): Promise<{ processed: boolean; duplicate: boolean }> {
    const raw = JSON.stringify(body ?? {});
    if (!this.gateway.verifyWebhookSignature(raw, signature)) {
      throw new UnauthorizedException({
        code: 'WEBHOOK_SIGNATURE_INVALID',
        message: 'Webhook signature is invalid.',
      });
    }
    const payload = body as { gatewayEventId?: string; depositId?: string; eventType?: string; reason?: string };
    if (!payload.gatewayEventId || !payload.depositId) {
      throw new BadRequestException({ code: 'VALIDATION_ERROR', message: 'gatewayEventId and depositId are required.' });
    }
    const existing = await this.prisma.escrowLedgerEntry.findUnique({
      where: { gatewayEventId: payload.gatewayEventId },
    });
    if (existing) return { processed: false, duplicate: true };

    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM escrow_deposits WHERE id = ${payload.depositId}::uuid FOR UPDATE`;
      const deposit = await tx.escrowDeposit.findUnique({ where: { id: payload.depositId! } });
      if (!deposit) throw new NotFoundException({ code: 'DEPOSIT_NOT_FOUND', message: 'Deposit was not found.' });
      if (deposit.status !== 'HELD') return { processed: false, duplicate: true };

      const eventType = payload.eventType === 'RELEASE' ? 'RELEASE' : 'REFUND';
      const nextStatus = eventType === 'RELEASE' ? 'RELEASED' : 'REFUNDED';
      const reason = payload.reason?.trim() || null;
      if (eventType === 'REFUND' && !reason) {
        throw new BadRequestException({ code: 'REASON_REQUIRED', message: 'A refund reason is required.' });
      }
      await tx.escrowDeposit.update({
        where: { id: deposit.id },
        data: { status: nextStatus as never, decisionReason: reason, decidedAt: new Date() },
      });
      await tx.escrowLedgerEntry.create({
        data: {
          depositId: deposit.id,
          eventType: eventType as never,
          amount: deposit.depositAmount,
          reason,
          gatewayEventId: payload.gatewayEventId!,
        },
      });
      return { processed: true, duplicate: false };
    });
  }

  async adminQueue(status: string, page: number, limit: number): Promise<PaginatedResult<DepositDto>> {
    const [rows, total] = await Promise.all([
      this.prisma.escrowDeposit.findMany({
        where: { status: status as never },
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.escrowDeposit.count({ where: { status: status as never } }),
    ]);
    const items = await Promise.all(rows.map((row) => this.expireIfNeeded(row)));
    return paginate(items.map((row) => this.toDto(row)), total, page, limit);
  }

  async ledger(depositId: string): Promise<LedgerEntryDto[]> {
    const rows = await this.prisma.escrowLedgerEntry.findMany({
      where: depositId ? { depositId } : {},
      orderBy: { createdAt: 'asc' },
      take: 200,
    });
    return rows.map((row) => ({
      id: row.id,
      depositId: row.depositId,
      eventType: row.eventType,
      amount: Number(row.amount),
      actorId: row.actorId,
      reason: row.reason,
      gatewayEventId: row.gatewayEventId,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  private async expireIfNeeded(row: DepositRow): Promise<DepositRow> {
    if (row.status !== 'HELD' || row.expiresAt >= new Date()) return row;
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM escrow_deposits WHERE id = ${row.id}::uuid FOR UPDATE`;
      const current = await tx.escrowDeposit.findUnique({ where: { id: row.id } });
      if (!current || current.status !== 'HELD') return current ?? row;
      const updated = await tx.escrowDeposit.update({
        where: { id: row.id },
        data: { status: 'REFUNDED', decisionReason: 'Hold expired', decidedAt: new Date() },
      });
      await tx.escrowLedgerEntry.create({
        data: { depositId: row.id, eventType: 'REFUND', amount: row.depositAmount, reason: 'Hold expired' },
      });
      return updated;
    });
  }

  private toDto(row: DepositRow): DepositDto {
    return {
      id: row.id,
      listingId: row.listingId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      inspectionId: row.inspectionId,
      askingPriceSnapshot: Number(row.askingPriceSnapshot),
      depositAmount: Number(row.depositAmount),
      status: row.status,
      expiresAt: row.expiresAt.toISOString(),
      gatewayRef: row.gatewayRef,
      decisionReason: row.decisionReason,
      decidedBy: row.decidedBy,
      decidedAt: row.decidedAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
