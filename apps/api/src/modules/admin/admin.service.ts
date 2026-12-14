import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  FALLBACK_ON_ROAD_FEES,
  INDIVIDUAL_SELLER_AVAILABLE_QUOTA,
  type AdminBodyTypeDto,
  type AdminFeeScheduleDetailDto,
  type AdminListingModerationActionDto,
  type AdminMakeDto,
  type AdminModelDto,
  type AdminProvinceDto,
  type AdminSummaryDto,
  type KycStatusDto,
  type ListingDetailDto,
} from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';
import { slugify } from '../../common/utils/slugify';
import type {
  AdminListingsQueryDto,
  CreateMasterItemDto,
  CreateModelDto,
  CreateProvinceDto,
  UpdateFeeScheduleDto,
  UpdateMasterItemDto,
  UpdateProvinceDto,
  KycDecisionDto,
} from './admin.dto';

function handleUniqueConflict(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
    throw new ConflictException({
      code: 'DUPLICATE_MASTER_DATA',
      message: 'A master data record with this name, code, or slug already exists.',
    });
  }
  throw error;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  /** `GET /admin/kyc` — #80 (`BR-22`). */
  async listKyc(
    status: KycStatusDto['kycStatus'],
    page: number,
    limit: number,
  ): Promise<PaginatedResult<KycStatusDto>> {
    const [rows, total] = await Promise.all([
      this.prisma.sellerProfile.findMany({
        where: { kycStatus: status },
        orderBy: { kycSubmittedAt: { sort: 'asc', nulls: 'last' } },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.sellerProfile.count({ where: { kycStatus: status } }),
    ]);
    return paginate(
      rows.map((row) => ({
        sellerId: row.userId,
        kycStatus: row.kycStatus,
        submittedAt: row.kycSubmittedAt?.toISOString() ?? null,
        decidedBy: row.kycDecidedBy,
        decidedAt: row.kycDecidedAt?.toISOString() ?? null,
        decisionReason: row.kycDecisionReason,
      })),
      total,
      page,
      limit,
    );
  }

  /** `POST /admin/kyc/:sellerId/decision` — #81 (`BR-22`); reason required on REJECTED. */
  async decideKyc(
    adminId: string,
    sellerId: string,
    dto: KycDecisionDto,
  ): Promise<KycStatusDto> {
    const reason = dto.reason?.trim() ?? '';
    if (dto.decision === 'REJECTED' && !reason) {
      throw new BadRequestException({ code: 'REASON_REQUIRED', message: 'A non-empty rejection reason is required.' });
    }
    const profile = await this.prisma.sellerProfile.findUnique({ where: { userId: sellerId } });
    if (!profile) throw new NotFoundException({ code: 'NOT_FOUND', message: 'Seller profile was not found.' });
    const updated = await this.prisma.sellerProfile.update({
      where: { userId: sellerId },
      data: {
        kycStatus: dto.decision,
        kycDecidedBy: adminId,
        kycDecidedAt: new Date(),
        kycDecisionReason: dto.decision === 'REJECTED' ? reason : null,
      },
    });
    return {
      sellerId: updated.userId,
      kycStatus: updated.kycStatus,
      submittedAt: updated.kycSubmittedAt?.toISOString() ?? null,
      decidedBy: updated.kycDecidedBy,
      decidedAt: updated.kycDecidedAt?.toISOString() ?? null,
      decisionReason: updated.kycDecisionReason,
    };
  }

  async getSummary(): Promise<AdminSummaryDto> {
    const grouped = await this.prisma.carListing.groupBy({
      by: ['status'],
      _count: { _all: true },
    });

    const counts = new Map<string, number>();
    for (const row of grouped) {
      counts.set(row.status, row._count._all);
    }

    return {
      pendingApprovalCount: counts.get('PENDING_APPROVAL') ?? 0,
      availableCount: counts.get('AVAILABLE') ?? 0,
      reservedCount: counts.get('RESERVED') ?? 0,
      soldCount: counts.get('SOLD') ?? 0,
      rejectedCount: counts.get('REJECTED') ?? 0,
      draftCount: counts.get('DRAFT') ?? 0,
    };
  }

  async listListings(query: AdminListingsQueryDto): Promise<PaginatedResult<ListingDetailDto>> {
    const where: Prisma.CarListingWhereInput = {
      status: query.status,
      ...(query.sellerId ? { sellerId: query.sellerId } : {}),
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.carListing.count({ where }),
      this.prisma.carListing.findMany({
        where,
        include: {
          make: { select: { id: true, name: true } },
          model: { select: { id: true, name: true } },
          bodyType: { select: { id: true, name: true } },
          province: { select: { id: true, name: true } },
          images: {
            orderBy: { sortOrder: 'asc' },
            include: { media: { select: { storageKey: true } } },
          },
          seller: {
            select: {
              id: true,
              fullName: true,
              phone: true,
              province: { select: { name: true } },
              sellerProfile: {
                select: {
                  sellerType: true,
                  showroomName: true,
                  showroomAddress: true,
                  bio: true,
                },
              },
            },
          },
        },
        orderBy: [{ submittedAt: 'asc' }, { updatedAt: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    return paginate(
      rows.map((listing) => {
        const images = listing.images.map((image) => ({
          id: image.id,
          mediaId: image.mediaId,
          url: this.storage.getUrl(image.media.storageKey),
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary,
        }));
        const primary = listing.images.find((image) => image.isPrimary) ?? listing.images[0];
        return {
          id: listing.id,
          title: listing.title,
          status: listing.status,
          askingPrice: Number(listing.askingPrice),
          manufacturingYear: listing.manufacturingYear,
          mileageOdo: listing.mileageOdo,
          transmission: listing.transmission,
          fuelType: listing.fuelType,
          make: listing.make,
          model: listing.model,
          bodyType: listing.bodyType,
          province: listing.province,
          primaryImageUrl: primary ? this.storage.getUrl(primary.media.storageKey) : null,
          photoCount: listing.images.length,
          description: listing.description,
          exteriorColor: listing.exteriorColor,
          origin: listing.origin,
          legalStatus: listing.legalStatus,
          images,
          seller: {
            id: listing.seller.id,
            name: listing.seller.sellerProfile?.showroomName ?? listing.seller.fullName,
            sellerType: listing.seller.sellerProfile?.sellerType ?? 'INDIVIDUAL',
            showroomName: listing.seller.sellerProfile?.showroomName ?? null,
            showroomAddress: listing.seller.sellerProfile?.showroomAddress ?? null,
            province: listing.seller.province?.name ?? null,
            phone: listing.seller.phone,
            bio: listing.seller.sellerProfile?.bio ?? null,
          },
          publishedAt: listing.publishedAt?.toISOString() ?? null,
          isSold: listing.status === 'SOLD',
          canBook: listing.status === 'AVAILABLE',
          isWishlisted: false,
          moderation: { rejectionReason: listing.rejectionReason },
        };
      }),
      total,
      query.page,
      query.limit,
    );
  }

  async approveListing(
    adminId: string,
    listingId: string,
  ): Promise<AdminListingModerationActionDto> {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM car_listings WHERE id = ${listingId}::uuid FOR UPDATE`;

      const listing = await tx.carListing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          status: true,
          sellerId: true,
          askingPrice: true,
          previousAskingPrice: true,
          publishedAt: true,
          seller: { select: { role: true } },
        },
      });

      if (!listing) {
        throw new NotFoundException({
          code: 'LISTING_NOT_FOUND',
          message: 'Listing was not found.',
        });
      }

      if (listing.status !== 'PENDING_APPROVAL') {
        throw new ConflictException({
          code: 'INVALID_LISTING_STATE',
          message: 'Only pending-approval listings can be approved.',
        });
      }

      if (listing.seller.role === 'INDIVIDUAL_SELLER') {
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${listing.sellerId}::uuid FOR UPDATE`;
        const available = await tx.carListing.count({
          where: { sellerId: listing.sellerId, status: 'AVAILABLE' },
        });
        if (available >= INDIVIDUAL_SELLER_AVAILABLE_QUOTA) {
          throw new ConflictException({
            code: 'SELLER_QUOTA_EXCEEDED',
            message: `Individual sellers can have at most ${INDIVIDUAL_SELLER_AVAILABLE_QUOTA} available listings.`,
          });
        }
      }

      const now = new Date();
      const updated = await tx.carListing.update({
        where: { id: listingId },
        data: {
          status: 'AVAILABLE',
          approvedAt: now,
          approvedBy: adminId,
          publishedAt: listing.publishedAt ?? now,
          rejectionReason: null,
          // `BR-16`: the saved pre-edit price is no longer pending once approved.
          previousAskingPrice: null,
        },
      });

      // `BR-16`/`ADR-17`: in-transaction alert generation with an idempotency key.
      if (
        listing.previousAskingPrice !== null &&
        listing.previousAskingPrice > listing.askingPrice
      ) {
        const watchers = await tx.wishlist.findMany({
          where: { listingId },
          select: { buyerId: true },
        });
        if (watchers.length > 0) {
          const approvalEventId = randomUUID();
          await tx.priceDropAlert.createMany({
            data: watchers.map((watcher) => ({
              buyerId: watcher.buyerId,
              listingId,
              oldPrice: listing.previousAskingPrice!,
              newPrice: listing.askingPrice,
              approvalEventId,
              status: 'UNREAD' as const,
            })),
            skipDuplicates: true,
          });
        }
      }

      return {
        id: updated.id,
        status: updated.status,
        approvedAt: updated.approvedAt?.toISOString() ?? null,
      };
    });
  }

  async rejectListing(
    listingId: string,
    reason?: string,
  ): Promise<AdminListingModerationActionDto> {
    const trimmed = reason?.trim() ?? '';
    if (!trimmed) {
      throw new BadRequestException({
        code: 'REASON_REQUIRED',
        message: 'A non-empty rejection reason is required.',
      });
    }

    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      select: { id: true, status: true },
    });

    if (!listing) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'Listing was not found.',
      });
    }

    if (listing.status !== 'PENDING_APPROVAL') {
      throw new ConflictException({
        code: 'INVALID_LISTING_STATE',
        message: 'Only pending-approval listings can be rejected.',
      });
    }

    const updated = await this.prisma.carListing.update({
      where: { id: listingId },
      data: {
        status: 'REJECTED',
        rejectionReason: trimmed,
      },
    });

    return {
      id: updated.id,
      status: updated.status,
      rejectionReason: updated.rejectionReason,
    };
  }

  async listMakes(): Promise<AdminMakeDto[]> {
    return this.prisma.make.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
    });
  }

  async createMake(dto: CreateMasterItemDto): Promise<AdminMakeDto> {
    try {
      return await this.prisma.make.create({
        data: {
          name: dto.name.trim(),
          slug: slugify(dto.slug ?? dto.name),
          sortOrder: dto.sortOrder ?? 0,
        },
        select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
      });
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async updateMake(id: string, dto: UpdateMasterItemDto): Promise<AdminMakeDto> {
    try {
      return await this.prisma.make.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.slug !== undefined ? { slug: slugify(dto.slug) } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
      });
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async listModels(makeId?: string): Promise<AdminModelDto[]> {
    const rows = await this.prisma.model.findMany({
      where: makeId ? { makeId } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        makeId: true,
        name: true,
        slug: true,
        isActive: true,
        sortOrder: true,
        make: { select: { name: true } },
      },
    });

    return rows.map((row) => ({
      id: row.id,
      makeId: row.makeId,
      makeName: row.make.name,
      name: row.name,
      slug: row.slug,
      isActive: row.isActive,
      sortOrder: row.sortOrder,
    }));
  }

  async createModel(dto: CreateModelDto): Promise<AdminModelDto> {
    try {
      const row = await this.prisma.model.create({
        data: {
          makeId: dto.makeId,
          name: dto.name.trim(),
          slug: slugify(dto.slug ?? dto.name),
          sortOrder: dto.sortOrder ?? 0,
        },
        select: {
          id: true,
          makeId: true,
          name: true,
          slug: true,
          isActive: true,
          sortOrder: true,
          make: { select: { name: true } },
        },
      });
      return { ...row, makeName: row.make.name };
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async updateModel(id: string, dto: UpdateMasterItemDto): Promise<AdminModelDto> {
    try {
      const row = await this.prisma.model.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.slug !== undefined ? { slug: slugify(dto.slug) } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        select: {
          id: true,
          makeId: true,
          name: true,
          slug: true,
          isActive: true,
          sortOrder: true,
          make: { select: { name: true } },
        },
      });
      return { ...row, makeName: row.make.name };
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async listBodyTypes(): Promise<AdminBodyTypeDto[]> {
    return this.prisma.bodyType.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
    });
  }

  async createBodyType(dto: CreateMasterItemDto): Promise<AdminBodyTypeDto> {
    try {
      return await this.prisma.bodyType.create({
        data: {
          name: dto.name.trim(),
          slug: slugify(dto.slug ?? dto.name),
          sortOrder: dto.sortOrder ?? 0,
        },
        select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
      });
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async updateBodyType(id: string, dto: UpdateMasterItemDto): Promise<AdminBodyTypeDto> {
    try {
      return await this.prisma.bodyType.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.slug !== undefined ? { slug: slugify(dto.slug) } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        select: { id: true, name: true, slug: true, isActive: true, sortOrder: true },
      });
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async listProvinces(): Promise<AdminProvinceDto[]> {
    const rows = await this.prisma.province.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { feeSchedule: true },
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      code: row.code,
      slug: row.slug,
      isActive: row.isActive,
      sortOrder: row.sortOrder,
      feeSchedule: row.feeSchedule
        ? {
            transferTaxRate: Number(row.feeSchedule.transferTaxRate),
            licensePlateFee: Number(row.feeSchedule.licensePlateFee),
            roadMaintenanceFee: Number(row.feeSchedule.roadMaintenanceFee),
            inspectionFee: Number(row.feeSchedule.inspectionFee),
            civilInsuranceFee: Number(row.feeSchedule.civilInsuranceFee),
            effectiveFrom: row.feeSchedule.effectiveFrom.toISOString().slice(0, 10),
          }
        : null,
    }));
  }

  async createProvince(adminId: string, dto: CreateProvinceDto): Promise<AdminProvinceDto> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const province = await tx.province.create({
          data: {
            name: dto.name.trim(),
            code: dto.code.trim().toUpperCase(),
            slug: slugify(dto.slug ?? dto.name),
            sortOrder: dto.sortOrder ?? 0,
          },
        });

        const schedule = await tx.regionalFeeSchedule.create({
          data: {
            provinceId: province.id,
            transferTaxRate: FALLBACK_ON_ROAD_FEES.transferTaxRate,
            licensePlateFee: BigInt(FALLBACK_ON_ROAD_FEES.licensePlateFee),
            roadMaintenanceFee: BigInt(FALLBACK_ON_ROAD_FEES.roadMaintenanceFee),
            inspectionFee: BigInt(FALLBACK_ON_ROAD_FEES.inspectionFee),
            civilInsuranceFee: BigInt(FALLBACK_ON_ROAD_FEES.civilInsuranceFee),
            effectiveFrom: new Date(),
            updatedBy: adminId,
          },
        });

        return {
          id: province.id,
          name: province.name,
          code: province.code,
          slug: province.slug,
          isActive: province.isActive,
          sortOrder: province.sortOrder,
          feeSchedule: {
            transferTaxRate: Number(schedule.transferTaxRate),
            licensePlateFee: Number(schedule.licensePlateFee),
            roadMaintenanceFee: Number(schedule.roadMaintenanceFee),
            inspectionFee: Number(schedule.inspectionFee),
            civilInsuranceFee: Number(schedule.civilInsuranceFee),
            effectiveFrom: schedule.effectiveFrom.toISOString().slice(0, 10),
          },
        };
      });
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async updateProvince(id: string, dto: UpdateProvinceDto): Promise<AdminProvinceDto> {
    try {
      const row = await this.prisma.province.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
          ...(dto.slug !== undefined ? { slug: slugify(dto.slug) } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
        include: { feeSchedule: true },
      });

      return {
        id: row.id,
        name: row.name,
        code: row.code,
        slug: row.slug,
        isActive: row.isActive,
        sortOrder: row.sortOrder,
        feeSchedule: row.feeSchedule
          ? {
              transferTaxRate: Number(row.feeSchedule.transferTaxRate),
              licensePlateFee: Number(row.feeSchedule.licensePlateFee),
              roadMaintenanceFee: Number(row.feeSchedule.roadMaintenanceFee),
              inspectionFee: Number(row.feeSchedule.inspectionFee),
              civilInsuranceFee: Number(row.feeSchedule.civilInsuranceFee),
              effectiveFrom: row.feeSchedule.effectiveFrom.toISOString().slice(0, 10),
            }
          : null,
      };
    } catch (error) {
      handleUniqueConflict(error);
    }
  }

  async getFeeSchedule(provinceId: string): Promise<AdminFeeScheduleDetailDto> {
    const province = await this.prisma.province.findUnique({
      where: { id: provinceId },
      include: { feeSchedule: true },
    });

    if (!province || !province.feeSchedule) {
      throw new NotFoundException({
        code: 'FEE_SCHEDULE_NOT_FOUND',
        message: 'Fee schedule was not found for this province.',
      });
    }

    const fs = province.feeSchedule;
    return {
      provinceId: province.id,
      provinceName: province.name,
      transferTaxRate: Number(fs.transferTaxRate),
      licensePlateFee: Number(fs.licensePlateFee),
      roadMaintenanceFee: Number(fs.roadMaintenanceFee),
      inspectionFee: Number(fs.inspectionFee),
      civilInsuranceFee: Number(fs.civilInsuranceFee),
      effectiveFrom: fs.effectiveFrom.toISOString().slice(0, 10),
      updatedBy: fs.updatedBy,
      updatedAt: fs.updatedAt.toISOString(),
    };
  }

  async updateFeeSchedule(
    adminId: string,
    provinceId: string,
    dto: UpdateFeeScheduleDto,
  ): Promise<AdminFeeScheduleDetailDto> {
    if (
      dto.transferTaxRate === undefined &&
      dto.licensePlateFee === undefined &&
      dto.roadMaintenanceFee === undefined &&
      dto.inspectionFee === undefined &&
      dto.civilInsuranceFee === undefined &&
      dto.effectiveFrom === undefined
    ) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'At least one fee field must be provided.',
      });
    }

    const updated = await this.prisma.regionalFeeSchedule.update({
      where: { provinceId },
      data: {
        ...(dto.transferTaxRate !== undefined ? { transferTaxRate: dto.transferTaxRate } : {}),
        ...(dto.licensePlateFee !== undefined
          ? { licensePlateFee: BigInt(dto.licensePlateFee) }
          : {}),
        ...(dto.roadMaintenanceFee !== undefined
          ? { roadMaintenanceFee: BigInt(dto.roadMaintenanceFee) }
          : {}),
        ...(dto.inspectionFee !== undefined ? { inspectionFee: BigInt(dto.inspectionFee) } : {}),
        ...(dto.civilInsuranceFee !== undefined
          ? { civilInsuranceFee: BigInt(dto.civilInsuranceFee) }
          : {}),
        ...(dto.effectiveFrom !== undefined
          ? { effectiveFrom: new Date(`${dto.effectiveFrom}T00:00:00.000Z`) }
          : {}),
        updatedBy: adminId,
      },
      include: { province: { select: { name: true } } },
    });

    return {
      provinceId: updated.provinceId,
      provinceName: updated.province.name,
      transferTaxRate: Number(updated.transferTaxRate),
      licensePlateFee: Number(updated.licensePlateFee),
      roadMaintenanceFee: Number(updated.roadMaintenanceFee),
      inspectionFee: Number(updated.inspectionFee),
      civilInsuranceFee: Number(updated.civilInsuranceFee),
      effectiveFrom: updated.effectiveFrom.toISOString().slice(0, 10),
      updatedBy: updated.updatedBy,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }
}
