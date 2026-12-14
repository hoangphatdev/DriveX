import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { InspectionDto } from '@drivex/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { AuthenticatedUser } from '../../common/types/request';
import type { CreateInspectionDto, SubmitInspectionResultDto } from './inspections.dto';

@Injectable()
export class InspectionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** `BR-20`: booking requires a HELD deposit; one SCHEDULED per deposit (DB partial unique). */
  async book(
    user: AuthenticatedUser,
    listingId: string,
    dto: CreateInspectionDto,
  ): Promise<InspectionDto> {
    const scheduledAt = new Date(dto.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'scheduledAt must be a future date/time.',
      });
    }

    const deposit = await this.prisma.escrowDeposit.findUnique({
      where: { id: dto.depositId },
    });
    if (!deposit || deposit.listingId !== listingId) {
      throw new NotFoundException({ code: 'DEPOSIT_NOT_FOUND', message: 'Deposit was not found for this listing.' });
    }
    const isAdmin = user.role === 'ADMIN';
    const isParty = deposit.buyerId === user.sub || deposit.sellerId === user.sub;
    if (!isAdmin && !isParty) {
      throw new ForbiddenException({ code: 'NOT_RESOURCE_OWNER', message: 'Inspection is not accessible.' });
    }
    if (deposit.status !== 'HELD') {
      throw new ConflictException({
        code: 'INSPECTION_NOT_BOOKABLE',
        message: 'Inspection requires a held deposit.',
      });
    }

    const existing = await this.prisma.inspection.findFirst({
      where: { depositId: dto.depositId, status: 'SCHEDULED' },
    });
    if (existing) return this.toDto(existing);

    const inspection = await this.prisma.$transaction(async (tx) => {
      const created = await tx.inspection.create({
        data: {
          depositId: dto.depositId,
          listingId,
          buyerId: deposit.buyerId,
          sellerId: deposit.sellerId,
          scheduledAt,
          status: 'SCHEDULED',
        },
      });
      await tx.escrowDeposit.update({
        where: { id: dto.depositId },
        data: { inspectionId: created.id },
      });
      return created;
    });
    return this.toDto(inspection);
  }

  async getById(user: AuthenticatedUser, id: string): Promise<InspectionDto> {
    const row = await this.prisma.inspection.findUnique({ where: { id } });
    if (!row) throw new NotFoundException({ code: 'INSPECTION_NOT_FOUND', message: 'Inspection was not found.' });
    const isAdmin = user.role === 'ADMIN';
    const isParty = row.buyerId === user.sub || row.sellerId === user.sub;
    if (!isAdmin && !isParty) {
      throw new ForbiddenException({ code: 'NOT_RESOURCE_OWNER', message: 'Inspection is not accessible.' });
    }
    return this.toDto(row);
  }

  /** Inspector result (Admin-mediated in v2.0); terminal SCHEDULED only. */
  async submitResult(id: string, dto: SubmitInspectionResultDto): Promise<InspectionDto> {
    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM inspections WHERE id = ${id}::uuid FOR UPDATE`;
      const current = await tx.inspection.findUnique({ where: { id } });
      if (!current) throw new NotFoundException({ code: 'INSPECTION_NOT_FOUND', message: 'Inspection was not found.' });
      if (current.status !== 'SCHEDULED') {
        throw new ConflictException({ code: 'INSPECTION_ALREADY_DECIDED', message: 'Inspection is already decided.' });
      }
      const status = dto.overallResult === 'PASS' ? 'COMPLETED' : 'FAILED';
      return tx.inspection.update({
        where: { id },
        data: {
          status,
          overallResult: dto.overallResult,
          accidentFound: dto.accidentFound,
          floodFound: dto.floodFound,
          odoVerified: dto.odoVerified,
          findings: dto.findings ?? null,
        },
      });
    });
    return this.toDto(updated);
  }

  private toDto(row: {
    id: string;
    depositId: string;
    listingId: string;
    buyerId: string;
    sellerId: string;
    externalRef: string | null;
    scheduledAt: Date;
    status: InspectionDto['status'];
    overallResult: InspectionDto['overallResult'];
    accidentFound: boolean | null;
    floodFound: boolean | null;
    odoVerified: boolean | null;
    findings: string | null;
    createdAt: Date;
  }): InspectionDto {
    return {
      id: row.id,
      depositId: row.depositId,
      listingId: row.listingId,
      buyerId: row.buyerId,
      sellerId: row.sellerId,
      externalRef: row.externalRef,
      scheduledAt: row.scheduledAt.toISOString(),
      status: row.status,
      overallResult: row.overallResult,
      accidentFound: row.accidentFound,
      floodFound: row.floodFound,
      odoVerified: row.odoVerified,
      findings: row.findings,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
