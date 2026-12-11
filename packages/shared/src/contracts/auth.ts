import type { PaginationMeta } from './common';

/** Seller profile projection returned by `/me` and the public storefront. */
export interface SellerProfileDto {
  sellerType: 'INDIVIDUAL' | 'DEALERSHIP';
  showroomName: string | null;
  showroomAddress: string | null;
  storefrontSlug: string;
  bio: string | null;
}

/** Authenticated user projection. Never contains `passwordHash`. */
export interface CurrentUserDto {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'BUYER' | 'INDIVIDUAL_SELLER' | 'DEALER' | 'ADMIN';
  province: { id: string; name: string } | null;
  sellerProfile: SellerProfileDto | null;
}

/** `POST /auth/register` and `POST /auth/login` payload. */
export interface AuthSessionDto {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    role: CurrentUserDto['role'];
    provinceId: string | null;
  };
}

/** `GET /sellers/:sellerId` payload (`SCR-03`). */
export interface StorefrontDto {
  id: string;
  name: string;
  sellerType: 'INDIVIDUAL' | 'DEALERSHIP';
  showroomName: string | null;
  showroomAddress: string | null;
  province: { id: string; name: string } | null;
  phone: string;
  bio: string | null;
  activeListingCount: number;
}

/** Public listing card used by the storefront inventory (`api-spec` §3.4). */
export interface ListingCardDto {
  id: string;
  title: string;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  askingPrice: number;
  manufacturingYear: number;
  mileageOdo: number;
  transmission: 'AT' | 'MT';
  fuelType: 'GASOLINE' | 'DIESEL' | 'HYBRID' | 'ELECTRIC';
  make: { id: string; name: string };
  model: { id: string; name: string };
  bodyType: { id: string; name: string };
  province: { id: string; name: string };
  primaryImageUrl: string | null;
  photoCount: number;
  seller: {
    id: string;
    name: string;
    sellerType: 'INDIVIDUAL' | 'DEALERSHIP';
  };
  publishedAt: string | null;
}

export interface ListingCardPageDto {
  data: ListingCardDto[];
  meta: PaginationMeta;
}
