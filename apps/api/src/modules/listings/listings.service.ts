import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma, type ListingStatus } from '@prisma/client';
import type {
  ListingDetailDto,
  ListingImageDto,
  ListingImageInputDto,
  SellerListingDto,
  SellerSummaryDto,
  UserRole,
} from '@drivex/shared';
import {
  INDIVIDUAL_SELLER_AVAILABLE_QUOTA,
  LISTING_RULES,
  NON_CRITICAL_LISTING_FIELDS,
  SALE_CASCADE_CANCELLATION_REASON,
} from '@drivex/shared';
import { PaginatedResult, paginate } from '../../common/http/paginated';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  STORAGE_SERVICE,
  type StorageService,
} from '../../common/storage/storage.interface';
import type { AuthenticatedUser } from '../../common/types/request';
import { buildListingSearchText } from '../../common/utils/search-text';
import type { CreateListingDto, UpdateListingDto } from './dto/listing.dto';

const LISTING_INCLUDE = {
  make: { select: { id: true, name: true } },
  model: { select: { id: true, name: true } },
  bodyType: { select: { id: true, name: true } },
  province: { select: { id: true, name: true } },
  images: {
    orderBy: { sortOrder: 'asc' },
    include: { media: { select: { storageKey: true } } },
  },
} satisfies Prisma.CarListingInclude;

const DETAIL_INCLUDE = {
  make: { select: { id: true, name: true } },
  model: { select: { id: true, name: true } },
  bodyType: { select: { id: true, name: true } },
  province: { select: { id: true, name: true } },
  images: {
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      mediaId: true,
      sortOrder: true,
      isPrimary: true,
      media: { select: { storageKey: true } },
    },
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
} satisfies Prisma.CarListingInclude;

const PUBLICLY_VIEWABLE_STATUSES: ListingStatus[] = ['AVAILABLE', 'RESERVED', 'SOLD'];

type ListingWithRelations = Prisma.CarListingGetPayload<{ include: typeof LISTING_INCLUDE }>;
type PrismaClientLike = PrismaService | Prisma.TransactionClient;

interface MasterDataRefs {
  makeId: string;
  modelId: string;
  bodyTypeId: string;
  provinceId: string;
}

const NON_CRITICAL = new Set<string>(NON_CRITICAL_LISTING_FIELDS);

function currentYear(): number {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
    }).format(new Date()),
  );
}

@Injectable()
export class ListingsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_SERVICE) private readonly storage: StorageService,
  ) {}

  async listSellerListings(
    sellerId: string,
    status: ListingStatus | undefined,
    page: number,
    limit: number,
  ): Promise<PaginatedResult<SellerListingDto>> {
    const where: Prisma.CarListingWhereInput = {
      sellerId,
      ...(status ? { status } : {}),
    };

    const [total, listings] = await this.prisma.$transaction([
      this.prisma.carListing.count({ where }),
      this.prisma.carListing.findMany({
        where,
        include: LISTING_INCLUDE,
        orderBy: [{ updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return paginate(listings.map((listing) => this.toDto(listing)), total, page, limit);
  }

  async getSummary(sellerId: string): Promise<SellerSummaryDto> {
    const [
      total,
      available,
      reserved,
      pendingApproval,
      sold,
      pendingAppointments,
    ] = await this.prisma.$transaction([
      this.prisma.carListing.count({ where: { sellerId } }),
      this.prisma.carListing.count({ where: { sellerId, status: 'AVAILABLE' } }),
      this.prisma.carListing.count({ where: { sellerId, status: 'RESERVED' } }),
      this.prisma.carListing.count({ where: { sellerId, status: 'PENDING_APPROVAL' } }),
      this.prisma.carListing.count({ where: { sellerId, status: 'SOLD' } }),
      this.prisma.testDriveAppointment.count({
        where: { sellerId, status: 'PENDING' },
      }),
    ]);

    return {
      total,
      available,
      reserved,
      pendingApproval,
      sold,
      pendingAppointments,
    };
  }

  /**
   * `GET /listings/:id` — public detail. `SOLD` stays reachable by direct URL
   * (`BR-01`); `DRAFT`/`PENDING_APPROVAL`/`REJECTED` are owner/Admin only.
   */
  async getPublicDetail(
    listingId: string,
    viewer: AuthenticatedUser | null,
  ): Promise<ListingDetailDto> {
    const listing = await this.prisma.carListing.findUnique({
      where: { id: listingId },
      include: DETAIL_INCLUDE,
    });

    if (!listing) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'Listing was not found.',
      });
    }

    const isOwner = viewer?.sub === listing.sellerId;
    const isAdmin = viewer?.role === 'ADMIN';

    if (!PUBLICLY_VIEWABLE_STATUSES.includes(listing.status) && !isOwner && !isAdmin) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'This listing is not publicly visible.',
      });
    }

    // `CH-10`: count public detail views for the dealer funnel (#65); never count owner/admin self-views.
    if (!isOwner && !isAdmin && PUBLICLY_VIEWABLE_STATUSES.includes(listing.status)) {
      await this.prisma.listingView.create({
        data: { listingId: listing.id, viewerKey: viewer?.sub ?? 'anonymous' },
      });
    }

    const isWishlisted =
      viewer?.role === 'BUYER'
        ? Boolean(
            await this.prisma.wishlist.findUnique({
              where: {
                buyerId_listingId: {
                  buyerId: viewer.sub,
                  listingId: listing.id,
                },
              },
              select: { buyerId: true },
            }),
          )
        : false;

    const images: ListingImageDto[] = listing.images.map((image) => ({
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
        name:
          listing.seller.sellerProfile?.showroomName ?? listing.seller.fullName,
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
      isWishlisted,
      moderation:
        (isOwner || isAdmin) && listing.rejectionReason
          ? { rejectionReason: listing.rejectionReason }
          : null,
    };
  }

  async create(sellerId: string, dto: CreateListingDto): Promise<SellerListingDto> {
    const seller = await this.prisma.user.findUnique({
      where: { id: sellerId },
      select: { role: true },
    });

    if (!seller) {
      throw new NotFoundException({
        code: 'NOT_FOUND',
        message: 'Seller account was not found.',
      });
    }

    await this.assertActiveMasterData(this.prisma, dto);
    this.assertYear(dto.manufacturingYear);

    const images = dto.images ?? [];
    this.assertImagePayload(images, 0, LISTING_RULES.MAX_IMAGES);

    const isSubmit = dto.mode === 'SUBMIT';
    if (isSubmit) {
      this.assertImagePayload(images, LISTING_RULES.MIN_IMAGES, LISTING_RULES.MAX_IMAGES);
    }

    const listing = await this.prisma.$transaction(async (tx) => {
      await this.assertMediaAssets(tx, sellerId, images, new Set());

      if (isSubmit) {
        await this.assertIndividualQuota(tx, sellerId, seller.role);
      }

      const created = await tx.carListing.create({
        data: {
          sellerId,
          makeId: dto.makeId,
          modelId: dto.modelId,
          bodyTypeId: dto.bodyTypeId,
          provinceId: dto.provinceId,
          title: dto.title,
          description: dto.description ?? null,
          manufacturingYear: dto.manufacturingYear,
          mileageOdo: dto.mileageOdo,
          transmission: dto.transmission,
          fuelType: dto.fuelType,
          exteriorColor: dto.exteriorColor ?? null,
          origin: dto.origin ?? null,
          askingPrice: BigInt(dto.askingPrice),
          legalStatus: dto.legalStatus,
          status: isSubmit ? 'PENDING_APPROVAL' : 'DRAFT',
          submittedAt: isSubmit ? new Date() : null,
        },
      });

      await this.replaceImages(tx, created.id, sellerId, images);
      await this.refreshSearchText(tx, created.id);

      return tx.carListing.findUniqueOrThrow({
        where: { id: created.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  async update(
    sellerId: string,
    listingId: string,
    dto: UpdateListingDto,
  ): Promise<SellerListingDto> {
    const hasAnyValue = Object.values(dto).some((value) => value !== undefined);
    if (!hasAnyValue) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'At least one listing field is required.',
        details: [{ field: 'body', message: 'Provide at least one field to update.' }],
      });
    }

    const listing = await this.prisma.$transaction(async (tx) => {
      const current = await this.lockOwnedListing(tx, sellerId, listingId);

      if (current.status === 'SOLD') {
        throw new ConflictException({
          code: 'LISTING_LOCKED',
          message: 'Sold listings cannot be edited.',
        });
      }

      if (current.status === 'PENDING_APPROVAL') {
        throw new ConflictException({
          code: 'LISTING_UNDER_REVIEW',
          message: 'Listings under review cannot be edited.',
        });
      }

      const refs: MasterDataRefs = {
        makeId: dto.makeId ?? current.makeId,
        modelId: dto.modelId ?? current.modelId,
        bodyTypeId: dto.bodyTypeId ?? current.bodyTypeId,
        provinceId: dto.provinceId ?? current.provinceId,
      };
      await this.assertActiveMasterData(tx, refs);

      if (dto.manufacturingYear !== undefined) {
        this.assertYear(dto.manufacturingYear);
      }

      const images = dto.images;
      if (images) {
        const isDraftLike = current.status === 'DRAFT' || current.status === 'REJECTED';
        this.assertImagePayload(images, 0, LISTING_RULES.MAX_IMAGES);

        if (!isDraftLike) {
          this.assertImagePayload(images, LISTING_RULES.MIN_IMAGES, LISTING_RULES.MAX_IMAGES);
        }
      }

      const criticalChange =
        this.hasCriticalFieldChange(current, dto) ||
        (images !== undefined && this.imagesChanged(current, images));

      const data: Prisma.CarListingUncheckedUpdateInput = {};
      if (dto.title !== undefined) data.title = dto.title;
      if (dto.description !== undefined) data.description = dto.description;
      if (dto.makeId !== undefined) data.makeId = dto.makeId;
      if (dto.modelId !== undefined) data.modelId = dto.modelId;
      if (dto.bodyTypeId !== undefined) data.bodyTypeId = dto.bodyTypeId;
      if (dto.provinceId !== undefined) data.provinceId = dto.provinceId;
      if (dto.manufacturingYear !== undefined) data.manufacturingYear = dto.manufacturingYear;
      if (dto.mileageOdo !== undefined) data.mileageOdo = dto.mileageOdo;
      if (dto.transmission !== undefined) data.transmission = dto.transmission;
      if (dto.fuelType !== undefined) data.fuelType = dto.fuelType;
      if (dto.exteriorColor !== undefined) data.exteriorColor = dto.exteriorColor;
      if (dto.origin !== undefined) data.origin = dto.origin;
      if (dto.askingPrice !== undefined) data.askingPrice = BigInt(dto.askingPrice);
      if (dto.legalStatus !== undefined) data.legalStatus = dto.legalStatus;

      const resetsModeration =
        criticalChange && (current.status === 'AVAILABLE' || current.status === 'RESERVED');

      if (resetsModeration) {
        data.status = 'PENDING_APPROVAL';
        data.submittedAt = new Date();
        data.approvedAt = null;
        data.publishedAt = null;
        data.rejectionReason = null;
        // `CH-07`/`BR-16`: preserve the last approved price so Admin approval can detect a drop.
        if (
          dto.askingPrice !== undefined &&
          BigInt(dto.askingPrice) !== current.askingPrice
        ) {
          data.previousAskingPrice = current.askingPrice;
        }
      }

      if (images !== undefined) {
        await this.assertMediaAssets(
          tx,
          sellerId,
          images,
          new Set(current.images.map((image) => image.mediaId)),
        );
      }

      await tx.carListing.update({ where: { id: current.id }, data });

      if (images !== undefined) {
        await this.replaceImages(tx, current.id, sellerId, images);
      }

      await this.refreshSearchText(tx, current.id);

      return tx.carListing.findUniqueOrThrow({
        where: { id: current.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  async submit(sellerId: string, listingId: string): Promise<SellerListingDto> {
    const listing = await this.prisma.$transaction(async (tx) => {
      const current = await this.lockOwnedListing(tx, sellerId, listingId);
      const role = await this.getSellerRole(tx, sellerId);

      if (current.status !== 'DRAFT' && current.status !== 'REJECTED') {
        throw new ConflictException({
          code: 'INVALID_LISTING_STATE',
          message: 'Only draft or rejected listings can be submitted for review.',
        });
      }

      await this.assertActiveMasterData(tx, current);
      this.assertYear(current.manufacturingYear);
      this.assertImagePayload(
        current.images.map((image) => ({
          mediaId: image.mediaId,
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary,
        })),
        LISTING_RULES.MIN_IMAGES,
        LISTING_RULES.MAX_IMAGES,
      );

      await this.assertIndividualQuota(tx, sellerId, role);

      await tx.carListing.update({
        where: { id: current.id },
        data: {
          status: 'PENDING_APPROVAL',
          submittedAt: new Date(),
          rejectionReason: null,
          approvedAt: null,
          publishedAt: null,
        },
      });

      return tx.carListing.findUniqueOrThrow({
        where: { id: current.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  async reserve(sellerId: string, listingId: string): Promise<SellerListingDto> {
    const listing = await this.prisma.$transaction(async (tx) => {
      const current = await this.lockOwnedListing(tx, sellerId, listingId);

      if (current.status !== 'AVAILABLE') {
        throw new ConflictException({
          code: 'INVALID_LISTING_STATE',
          message: 'Only available listings can be reserved.',
        });
      }

      await tx.carListing.update({
        where: { id: current.id },
        data: { status: 'RESERVED' },
      });

      return tx.carListing.findUniqueOrThrow({
        where: { id: current.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  async unreserve(sellerId: string, listingId: string): Promise<SellerListingDto> {
    const listing = await this.prisma.$transaction(async (tx) => {
      const current = await this.lockOwnedListing(tx, sellerId, listingId);
      const role = await this.getSellerRole(tx, sellerId);

      if (current.status !== 'RESERVED') {
        throw new ConflictException({
          code: 'INVALID_LISTING_STATE',
          message: 'Only reserved listings can be returned to available.',
        });
      }

      await this.assertIndividualQuota(tx, sellerId, role);

      await tx.carListing.update({
        where: { id: current.id },
        data: { status: 'AVAILABLE' },
      });

      return tx.carListing.findUniqueOrThrow({
        where: { id: current.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  async markSold(
    sellerId: string,
    listingId: string,
    confirm: boolean | undefined,
  ): Promise<SellerListingDto> {
    if (confirm !== true) {
      throw new BadRequestException({
        code: 'CONFIRMATION_REQUIRED',
        message: 'Marking a vehicle as sold requires confirm: true.',
      });
    }

    const listing = await this.prisma.$transaction(async (tx) => {
      const current = await this.lockOwnedListing(tx, sellerId, listingId);

      if (current.status !== 'AVAILABLE' && current.status !== 'RESERVED') {
        throw new ConflictException({
          code: 'INVALID_LISTING_STATE',
          message: 'Only available or reserved listings can be marked as sold.',
        });
      }

      await tx.carListing.update({
        where: { id: current.id },
        data: { status: 'SOLD', soldAt: new Date() },
      });

      await tx.testDriveAppointment.updateMany({
        where: {
          listingId: current.id,
          status: { in: ['PENDING', 'CONFIRMED'] },
        },
        data: {
          status: 'CANCELLED',
          cancellationReason: SALE_CASCADE_CANCELLATION_REASON,
          cancelledBy: 'SYSTEM',
        },
      });

      return tx.carListing.findUniqueOrThrow({
        where: { id: current.id },
        include: LISTING_INCLUDE,
      });
    });

    return this.toDto(listing);
  }

  private async lockOwnedListing(
    tx: Prisma.TransactionClient,
    sellerId: string,
    listingId: string,
  ): Promise<ListingWithRelations> {
    await tx.$queryRaw`SELECT id FROM car_listings WHERE id = ${listingId}::uuid FOR UPDATE`;

    const listing = await tx.carListing.findUnique({
      where: { id: listingId },
      include: LISTING_INCLUDE,
    });

    if (!listing) {
      throw new NotFoundException({
        code: 'LISTING_NOT_FOUND',
        message: 'Listing was not found.',
      });
    }

    if (listing.sellerId !== sellerId) {
      throw new ForbiddenException({
        code: 'NOT_RESOURCE_OWNER',
        message: 'You do not own this listing.',
      });
    }

    return listing;
  }

  private async getSellerRole(
    client: PrismaClientLike,
    sellerId: string,
  ): Promise<UserRole> {
    const seller = await client.user.findUnique({
      where: { id: sellerId },
      select: { role: true },
    });

    return (seller?.role ?? 'BUYER') as UserRole;
  }

  private async assertActiveMasterData(
    client: PrismaClientLike,
    refs: MasterDataRefs,
  ): Promise<void> {
    const [make, model, bodyType, province] = await Promise.all([
      client.make.findFirst({ where: { id: refs.makeId, isActive: true }, select: { id: true } }),
      client.model.findFirst({ where: { id: refs.modelId, isActive: true }, select: { id: true, makeId: true } }),
      client.bodyType.findFirst({ where: { id: refs.bodyTypeId, isActive: true }, select: { id: true } }),
      client.province.findFirst({ where: { id: refs.provinceId, isActive: true }, select: { id: true } }),
    ]);

    if (!make || !model || !bodyType || !province) {
      throw new NotFoundException({
        code: 'MASTER_DATA_NOT_FOUND',
        message: 'One or more catalog references are invalid or inactive.',
      });
    }

    if (model.makeId !== refs.makeId) {
      throw new ConflictException({
        code: 'INVALID_MODEL_FOR_MAKE',
        message: 'The selected model does not belong to the selected make.',
      });
    }
  }

  private assertYear(year: number): void {
    const upper = currentYear();
    if (!Number.isInteger(year) || year < LISTING_RULES.MIN_MANUFACTURING_YEAR || year > upper) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: `manufacturingYear must be between ${LISTING_RULES.MIN_MANUFACTURING_YEAR} and ${upper}.`,
        details: [
          {
            field: 'manufacturingYear',
            message: `Use a year between ${LISTING_RULES.MIN_MANUFACTURING_YEAR} and ${upper}.`,
          },
        ],
      });
    }
  }

  private assertImagePayload(
    images: ListingImageInputDto[],
    min: number,
    max: number,
  ): void {
    if (images.length < min || images.length > max) {
      throw new UnprocessableEntityException({
        code: 'IMAGE_COUNT_INVALID',
        message:
          min === max
            ? `Exactly ${min} images are required.`
            : `Between ${min} and ${max} images are required.`,
      });
    }

    if (images.length === 0) {
      return;
    }

    const mediaIds = new Set<string>();
    const sortOrders = new Set<number>();
    let primaryCount = 0;

    for (const image of images) {
      if (mediaIds.has(image.mediaId) || sortOrders.has(image.sortOrder)) {
        throw new BadRequestException({
          code: 'VALIDATION_ERROR',
          message: 'Duplicate media or sort order in the image payload.',
          details: [{ field: 'images', message: 'Use unique media and sortOrder values.' }],
        });
      }

      mediaIds.add(image.mediaId);
      sortOrders.add(image.sortOrder);

      if (image.isPrimary) {
        primaryCount += 1;
      }
    }

    if (primaryCount !== 1) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Exactly one image must be marked as primary.',
        details: [{ field: 'images', message: 'Set isPrimary: true on exactly one image.' }],
      });
    }
  }

  private async assertMediaAssets(
    tx: Prisma.TransactionClient,
    ownerId: string,
    images: ListingImageInputDto[],
    alreadyAttachedToThisListing: Set<string>,
  ): Promise<void> {
    if (images.length === 0) {
      return;
    }

    const assets = await tx.mediaAsset.findMany({
      where: { id: { in: images.map((image) => image.mediaId) } },
      select: { id: true, ownerId: true, status: true },
    });

    if (assets.length !== images.length) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'One or more media assets do not exist.',
        details: [{ field: 'images', message: 'Upload the images before attaching them.' }],
      });
    }

    for (const asset of assets) {
      if (asset.ownerId !== ownerId) {
        throw new ForbiddenException({
          code: 'NOT_RESOURCE_OWNER',
          message: 'You do not own every media asset in this payload.',
        });
      }

      if (asset.status === 'ATTACHED' && !alreadyAttachedToThisListing.has(asset.id)) {
        throw new ConflictException({
          code: 'MEDIA_ALREADY_ATTACHED',
          message: 'One or more media assets are already attached to another listing.',
        });
      }
    }
  }

  private async replaceImages(
    tx: Prisma.TransactionClient,
    listingId: string,
    ownerId: string,
    images: ListingImageInputDto[],
  ): Promise<void> {
    const existing = await tx.carImage.findMany({
      where: { listingId },
      select: { mediaId: true },
    });
    const keep = new Set(images.map((image) => image.mediaId));
    const detached = existing
      .map((image) => image.mediaId)
      .filter((mediaId) => !keep.has(mediaId));

    if (detached.length > 0) {
      await tx.mediaAsset.updateMany({
        where: { id: { in: detached }, ownerId, status: 'ATTACHED' },
        data: { status: 'PENDING' },
      });
    }

    await tx.carImage.deleteMany({ where: { listingId } });

    if (images.length > 0) {
      await tx.carImage.createMany({
        data: images.map((image) => ({
          listingId,
          mediaId: image.mediaId,
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary,
        })),
      });

      await tx.mediaAsset.updateMany({
        where: { id: { in: [...keep] }, ownerId },
        data: { status: 'ATTACHED' },
      });
    }
  }

  private hasCriticalFieldChange(
    current: ListingWithRelations,
    dto: UpdateListingDto,
  ): boolean {
    const currentRecord = current as unknown as Record<string, unknown>;
    const dtoRecord = dto as unknown as Record<string, unknown>;

    for (const key of Object.keys(dtoRecord)) {
      if (key === 'images' || NON_CRITICAL.has(key)) {
        continue;
      }

      const nextValue = dtoRecord[key];
      if (nextValue === undefined) {
        continue;
      }

      const next = this.normalizeComparable(key, nextValue);
      const previous = this.normalizeComparable(key, currentRecord[key]);

      if (next !== previous) {
        return true;
      }
    }

    return false;
  }

  private normalizeComparable(key: string, value: unknown): string {
    if (value === null || value === undefined) {
      return '';
    }

    if (key === 'askingPrice') {
      return String(Number(value));
    }

    return typeof value === 'string' ? value.trim() : String(value);
  }

  private imagesChanged(
    current: ListingWithRelations,
    images: ListingImageInputDto[],
  ): boolean {
    const signature = (
      items: Array<{ mediaId: string; sortOrder: number; isPrimary: boolean }>,
    ): string =>
      items
        .map((item) => `${item.mediaId}:${item.sortOrder}:${item.isPrimary}`)
        .sort()
        .join('|');

    return (
      signature(
        current.images.map((image) => ({
          mediaId: image.mediaId,
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary,
        })),
      ) !== signature(images)
    );
  }

  private async assertIndividualQuota(
    tx: Prisma.TransactionClient,
    sellerId: string,
    role: UserRole,
  ): Promise<void> {
    if (role !== 'INDIVIDUAL_SELLER') {
      return;
    }

    await tx.$queryRaw`SELECT id FROM users WHERE id = ${sellerId}::uuid FOR UPDATE`;

    const available = await tx.carListing.count({
      where: { sellerId, status: 'AVAILABLE' },
    });

    if (available >= INDIVIDUAL_SELLER_AVAILABLE_QUOTA) {
      throw new ConflictException({
        code: 'SELLER_QUOTA_EXCEEDED',
        message: `Individual sellers can have at most ${INDIVIDUAL_SELLER_AVAILABLE_QUOTA} available listings.`,
      });
    }
  }

  /**
   * Keeps the denormalized trigram column aligned with the display fields
   * (`database-schema` §5.1). Called inside listing create/update transactions.
   */
  private async refreshSearchText(
    tx: Prisma.TransactionClient,
    listingId: string,
  ): Promise<void> {
    const row = await tx.carListing.findUnique({
      where: { id: listingId },
      select: {
        title: true,
        make: { select: { name: true } },
        model: { select: { name: true } },
        bodyType: { select: { name: true } },
        province: { select: { name: true } },
      },
    });

    if (!row) {
      return;
    }

    await tx.carListing.update({
      where: { id: listingId },
      data: {
        searchText: buildListingSearchText([
          row.title,
          row.make.name,
          row.model.name,
          row.bodyType.name,
          row.province.name,
        ]),
      },
    });
  }

  private toDto(listing: ListingWithRelations): SellerListingDto {
    const images: ListingImageDto[] = listing.images.map((image) => ({
      id: image.id,
      mediaId: image.mediaId,
      url: this.storage.getUrl(image.media.storageKey),
      sortOrder: image.sortOrder,
      isPrimary: image.isPrimary,
    }));

    return {
      id: listing.id,
      title: listing.title,
      description: listing.description,
      status: listing.status,
      rejectionReason: listing.rejectionReason,
      askingPrice: Number(listing.askingPrice),
      manufacturingYear: listing.manufacturingYear,
      mileageOdo: listing.mileageOdo,
      transmission: listing.transmission,
      fuelType: listing.fuelType,
      exteriorColor: listing.exteriorColor,
      origin: listing.origin,
      legalStatus: listing.legalStatus,
      make: listing.make,
      model: listing.model,
      bodyType: listing.bodyType,
      province: listing.province,
      images,
      submittedAt: listing.submittedAt?.toISOString() ?? null,
      approvedAt: listing.approvedAt?.toISOString() ?? null,
      publishedAt: listing.publishedAt?.toISOString() ?? null,
      soldAt: listing.soldAt?.toISOString() ?? null,
      createdAt: listing.createdAt.toISOString(),
      updatedAt: listing.updatedAt.toISOString(),
    };
  }
}
