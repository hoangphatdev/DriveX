import React from 'react';
import {
  ArrowLeft,
  Building2,
  UserCheck,
  MapPin,
  Phone,
  Mail,
} from 'lucide-react';
import { CarCard } from '../components/CarCard';

/**
 * SCR-03: Seller / Dealership Public Storefront (FT-02, US-03)
 * Displays only listings in Available or Reserved status.
 */
export function SellerStorefrontScreen({
  seller,
  cars,
  wishlist,
  onToggleWishlist,
  onSelectCar,
  onBack,
}) {
  if (!seller) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12 text-center">
        <p className="text-sm text-[#475569]">Seller storefront not found.</p>
      </div>
    );
  }

  const activeInventory = cars.filter(
    (c) =>
      c.sellerId === seller.id &&
      (c.status === 'Available' || c.status === 'Reserved')
  );
  const isDealership = seller.sellerType === 'Dealership / Showroom';

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#1E3A8A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </button>

      {/* Storefront Profile Card */}
      <section className="mb-8 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1E3A8A]">
              {isDealership ? (
                <Building2 className="h-7 w-7" />
              ) : (
                <UserCheck className="h-7 w-7" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-[#0F172A]">
                  {seller.showroomName || seller.name}
                </h1>
                <span className="rounded-full bg-[#EFF6FF] px-3 py-0.5 text-xs font-semibold text-[#1E3A8A]">
                  {seller.sellerType}
                </span>
              </div>
              <p className="mt-1.5 max-w-2xl text-sm text-[#475569]">
                {seller.bio}
              </p>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#0284C7]" />
                  {seller.address}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A] tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#0284C7]" />
                  {seller.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#0284C7]" />
                  {seller.email}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] px-5 py-3 text-center">
            <div className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
              {activeInventory.length}
            </div>
            <div className="text-xs font-medium text-[#64748B]">
              Active Listings
            </div>
          </div>
        </div>
      </section>

      {/* Active Inventory */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-[#0F172A]">
          Active Vehicles ({activeInventory.length})
        </h2>
        {activeInventory.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-sm text-[#475569]">
            This seller currently has no Available or Reserved vehicles listed.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activeInventory.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                seller={seller}
                isWishlisted={wishlist.includes(car.id)}
                onToggleWishlist={onToggleWishlist}
                onSelectCar={onSelectCar}
                onOpenStorefront={() => {}}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
