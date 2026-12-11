import { Prisma } from '@prisma/client';
import type { ListingCardDto } from '@drivex/shared';
import type { StorageService } from '../storage/storage.interface';

/**
 * Shared public-card projection used by search (`SCR-01`), storefronts
 * (`SCR-03`) and wishlist (`SCR-05`) per `api-spec` §3.4.
 */
export const LISTING_CARD_INCLUDE = {
  make: { select: { id: true, name: true } },
  model: { select: { id: true, name: true } },
  bodyType: { select: { id: true, name: true } },
  province: { select: { id: true, name: true } },
  seller: {
    select: {
      id: true,
      fullName: true,
      sellerProfile: { select: { showroomName: true, sellerType: true } },
    },
  },
  images: {
    orderBy: { sortOrder: 'asc' },
    select: {
      isPrimary: true,
      media: { select: { storageKey: true } },
    },
  },
} satisfies Prisma.CarListingInclude;

export type ListingCardRelations = Prisma.CarListingGetPayload<{
  include: typeof LISTING_CARD_INCLUDE;
}>;

export function toListingCard(
  listing: ListingCardRelations,
  storage: StorageService,
): ListingCardDto {
  const primary =
    listing.images.find((image) => image.isPrimary) ?? listing.images[0] ?? null;

  return {
    id: listing.id,
    title: listing.title,
    status: listing.status as ListingCardDto['status'],
    askingPrice: Number(listing.askingPrice),
    manufacturingYear: listing.manufacturingYear,
    mileageOdo: listing.mileageOdo,
    transmission: listing.transmission,
    fuelType: listing.fuelType,
    make: listing.make,
    model: listing.model,
    bodyType: listing.bodyType,
    province: listing.province,
    primaryImageUrl: primary ? storage.getUrl(primary.media.storageKey) : null,
    photoCount: listing.images.length,
    seller: {
      id: listing.seller.id,
      name: listing.seller.sellerProfile?.showroomName ?? listing.seller.fullName,
      sellerType: listing.seller.sellerProfile?.sellerType ?? 'INDIVIDUAL',
    },
    publishedAt: listing.publishedAt?.toISOString() ?? null,
  };
}
