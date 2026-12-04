import React from 'react';
import {
  Gauge,
  Settings2,
  Fuel,
  MapPin,
  Heart,
  Camera,
  Building2,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatCompactVND, formatOdo } from '../utils/formatters';

export function CarCard({
  car,
  seller,
  isWishlisted,
  onToggleWishlist,
  onSelectCar,
  onOpenStorefront,
}) {
  const isDealership = seller?.sellerType === 'Dealership / Showroom';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.10)]">
      {/* Header Media */}
      <div
        onClick={() => onSelectCar(car.id)}
        className="relative aspect-video cursor-pointer overflow-hidden bg-slate-100"
      >
        <img
          src={car.photos[0]}
          alt={car.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 left-3">
          <StatusBadge status={car.status} />
        </div>
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm tabular-nums">
            <Camera className="h-3 w-3" />
            {car.photos.length}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(car.id);
            }}
            aria-label={isWishlisted ? 'Remove from Wishlist' : 'Save to Wishlist'}
            className={`flex h-7 w-7 items-center justify-center rounded-full backdrop-blur-sm transition ${
              isWishlisted
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3">
          <button
            type="button"
            onClick={() => onSelectCar(car.id)}
            className="text-left text-[17px] font-semibold leading-snug text-[#0F172A] transition group-hover:text-[#1E3A8A] line-clamp-1"
          >
            {car.title}
          </button>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-xl font-bold text-[#1E3A8A] tabular-nums">
              {formatCompactVND(car.price)}
            </span>
            <span className="text-xs font-medium text-[#64748B] tabular-nums">
              {car.year} • {car.bodyType}
            </span>
          </div>
        </div>

        {/* 4 Core Spec Pills */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#475569] tabular-nums">
            <Gauge className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span className="truncate">{formatOdo(car.odo)}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#475569]">
            <Settings2 className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span className="truncate">{car.transmission}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#475569]">
            <Fuel className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span className="truncate">{car.fuelType}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#475569]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
            <span className="truncate">{car.province}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between border-t border-[#E2E8F0] pt-3.5">
          <button
            type="button"
            onClick={() => onOpenStorefront(seller?.id)}
            className="flex items-center gap-1.5 text-xs font-medium text-[#475569] transition hover:text-[#1E3A8A]"
          >
            {isDealership ? (
              <Building2 className="h-3.5 w-3.5 text-[#1E3A8A]" />
            ) : (
              <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
            )}
            <span className="max-w-[145px] truncate">
              {seller?.showroomName || seller?.name || 'Verified Seller'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectCar(car.id)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A8A] transition hover:text-[#172554]"
          >
            Details
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
