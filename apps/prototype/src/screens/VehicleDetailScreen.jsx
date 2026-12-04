import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Heart,
  MapPin,
  Phone,
  ShieldCheck,
  Building2,
  UserCheck,
  AlertOctagon,
  Clock,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { OnRoadCalculator } from '../components/OnRoadCalculator';
import { formatFullVND, formatOdo } from '../utils/formatters';

export function VehicleDetailScreen({
  car,
  seller,
  provinces,
  isWishlisted,
  onToggleWishlist,
  onBack,
  onOpenBooking,
  onOpenStorefront,
}) {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);

  if (!car) {
    return (
      <div className="mx-auto max-w-[1280px] px-4 py-12 text-center">
        <p className="text-sm text-[#475569]">Vehicle not found.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Marketplace
        </button>
      </div>
    );
  }

  const isSold = car.status === 'Sold';
  const isReserved = car.status === 'Reserved';
  const isNotPublic =
    car.status === 'Draft' ||
    car.status === 'Pending Approval' ||
    car.status === 'Rejected';
  const bookingDisabled = isSold || isNotPublic;
  const isDealership = seller?.sellerType === 'Dealership / Showroom';

  const specs = [
    { label: 'Make', value: car.make },
    { label: 'Model', value: car.model },
    { label: 'Body Type', value: car.bodyType },
    { label: 'Manufacturing Year', value: car.year, tabular: true },
    { label: 'Mileage (ODO)', value: formatOdo(car.odo), tabular: true },
    { label: 'Transmission', value: car.transmission === 'AT' ? 'Automatic (AT)' : 'Manual (MT)' },
    { label: 'Fuel Type', value: car.fuelType },
    { label: 'Exterior Color', value: car.exteriorColor },
    { label: 'Origin', value: car.origin },
    { label: 'Location', value: car.province },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 pb-24 lg:pb-10">
      {/* Back Breadcrumb */}
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] transition hover:text-[#1E3A8A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Listings
      </button>

      {/* Sold Banner (US-08 / US-11) */}
      {isSold && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-slate-300 bg-slate-100 p-4 text-[#0F172A]">
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
          <div>
            <h2 className="text-sm font-bold">This vehicle has been sold</h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              New viewing and test-drive bookings are permanently disabled for sold vehicles (0% new bookings allowed). Browse other active cars on DriveX.
            </p>
          </div>
        </div>
      )}

      {/* Reserved Notice */}
      {isReserved && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="text-sm font-bold">Vehicle Currently Reserved</h2>
            <p className="mt-0.5 text-xs text-amber-800">
              Another buyer has placed a temporary offline hold on this car. You may still request a backup viewing appointment.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column (65% -> 8 cols) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Photo Gallery (COMP-08) */}
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
              <img
                src={car.photos[selectedPhotoIdx] || car.photos[0]}
                alt={`${car.title} photo ${selectedPhotoIdx + 1}`}
                className="h-full w-full object-cover"
              />
              <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white tabular-nums">
                {selectedPhotoIdx + 1} / {car.photos.length}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {car.photos.map((src, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedPhotoIdx(idx)}
                  className={`overflow-hidden rounded-lg border-2 transition ${
                    selectedPhotoIdx === idx
                      ? 'border-[#1E3A8A] ring-2 ring-blue-200'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    className="aspect-video w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Standardized Spec Grid (COMP-05) */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-[#0F172A]">
              Standardized Technical Specifications
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              {specs.map((item) => (
                <div
                  key={item.label}
                  className="border-b border-[#F1F5F9] pb-2.5"
                >
                  <div className="text-xs font-medium text-[#64748B]">
                    {item.label}
                  </div>
                  <div
                    className={`mt-0.5 text-sm font-semibold text-[#0F172A] ${
                      item.tabular ? 'tabular-nums' : ''
                    }`}
                  >
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Legal / Inspection & Description */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-900">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Registration, Inspection & Legal Status
              </div>
              <p className="mt-1 text-sm text-emerald-900">{car.legalStatus}</p>
            </div>

            <h3 className="text-base font-bold text-[#0F172A]">
              Seller Notes & Condition Overview
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">
              {car.description}
            </p>
          </div>
        </div>

        {/* Right Sticky Column (35% -> 4 cols) */}
        <div className="space-y-5 lg:col-span-4">
          {/* Price & Primary Actions Card */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <StatusBadge status={car.status} />
              <span className="text-xs font-medium text-[#64748B] tabular-nums">
                Listed {car.submittedAt}
              </span>
            </div>

            <h1 className="text-xl font-bold leading-snug text-[#0F172A]">
              {car.title}
            </h1>

            <div className="mt-3 text-[26px] font-extrabold leading-tight text-[#1E3A8A] tabular-nums">
              {formatFullVND(car.price)}
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={bookingDisabled}
                onClick={() => onOpenBooking(car)}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold transition ${
                  bookingDisabled
                    ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                    : 'bg-[#1E3A8A] text-white shadow-sm hover:bg-[#172554]'
                }`}
              >
                <Calendar className="h-4 w-4" />
                {isSold
                  ? 'Booking Unavailable (Sold)'
                  : isNotPublic
                    ? `Unavailable (${car.status})`
                    : 'Book Test Drive / Viewing'}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(car.id)}
                className={`flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                  isWishlisted
                    ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                    : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`}
                />
                {isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
              </button>
            </div>
          </div>

          {/* Seller / Dealership Card (FT-02) */}
          {seller && (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
                    {isDealership ? (
                      <Building2 className="h-5 w-5" />
                    ) : (
                      <UserCheck className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      {seller.showroomName || seller.name}
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {seller.sellerType}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-[#475569]">
                <div className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                  <span>{seller.address}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
                  <span className="font-semibold text-[#0F172A]">
                    {seller.phone}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenStorefront(seller.id)}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] py-2 text-xs font-semibold text-[#1E3A8A] transition hover:bg-[#EFF6FF]"
              >
                View Seller Storefront & Active Cars
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Vietnam On-Road Cost Estimator (COMP-06) */}
          <OnRoadCalculator
            askingPrice={car.price}
            defaultProvince={car.province}
            provinces={provinces}
          />
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed right-0 bottom-0 left-0 z-30 flex items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-4 py-3 shadow-lg lg:hidden">
        <div>
          <div className="text-[11px] font-medium text-[#64748B]">
            Asking Price
          </div>
          <div className="text-base font-extrabold text-[#1E3A8A] tabular-nums">
            {formatFullVND(car.price)}
          </div>
        </div>
        <button
          type="button"
          disabled={bookingDisabled}
          onClick={() => onOpenBooking(car)}
          className={`rounded-lg px-4 py-2.5 text-xs font-semibold ${
            bookingDisabled
              ? 'bg-slate-200 text-slate-500'
              : 'bg-[#1E3A8A] text-white'
          }`}
        >
          {isSold ? 'Sold — Booking Locked' : 'Book Test Drive'}
        </button>
      </div>
    </div>
  );
}
