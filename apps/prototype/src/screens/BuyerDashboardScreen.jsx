import React, { useState } from 'react';
import { Calendar, Heart, MapPin, Clock, XCircle } from 'lucide-react';
import { CarCard } from '../components/CarCard';
import { StatusBadge } from '../components/StatusBadge';
import { formatFullVND } from '../utils/formatters';

/**
 * SCR-05: Buyer Dashboard — Saved Vehicles (Wishlist) & My Appointments (FT-07, FT-10)
 */
export function BuyerDashboardScreen({
  initialTab = 'wishlist',
  cars,
  sellers,
  wishlist,
  appointments,
  currentUserId,
  onToggleWishlist,
  onSelectCar,
  onOpenStorefront,
  onCancelAppointment,
}) {
  const [tab, setTab] = useState(initialTab);

  // Per US-10: Sold vehicles remain visible in Wishlist clearly labeled Sold
  const savedCars = cars.filter((c) => wishlist.includes(c.id));
  const myAppointments = appointments.filter((a) => a.buyerId === currentUserId);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#0F172A]">Buyer Workspace</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Manage your shortlisted vehicles and track test-drive appointment confirmations.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setTab('wishlist')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'wishlist'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Heart className="h-4 w-4" />
          Saved Vehicles ({savedCars.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'appointments'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          <Calendar className="h-4 w-4" />
          My Appointments ({myAppointments.length})
        </button>
      </div>

      {tab === 'wishlist' ? (
        savedCars.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-sm text-[#475569]">
            You have no saved vehicles yet. Click the heart icon on any car card to shortlist it.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {savedCars.map((car) => (
              <CarCard
                key={car.id}
                car={car}
                seller={sellers.find((s) => s.id === car.sellerId)}
                isWishlisted={true}
                onToggleWishlist={onToggleWishlist}
                onSelectCar={onSelectCar}
                onOpenStorefront={onOpenStorefront}
              />
            ))}
          </div>
        )
      ) : myAppointments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-sm text-[#475569]">
          No test-drive appointments scheduled yet.
        </div>
      ) : (
        <div className="space-y-4">
          {myAppointments.map((apt) => {
            const car = cars.find((c) => c.id === apt.carId);
            const seller = sellers.find((s) => s.id === apt.sellerId);
            const canCancel =
              apt.status === 'Pending' || apt.status === 'Confirmed';

            return (
              <div
                key={apt.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  {car && (
                    <img
                      src={car.photos[0]}
                      alt={car.title}
                      onClick={() => onSelectCar(car.id)}
                      className="h-20 w-28 shrink-0 cursor-pointer rounded-lg object-cover"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => car && onSelectCar(car.id)}
                        className="text-left text-base font-bold text-[#0F172A] hover:text-[#1E3A8A]"
                      >
                        {car?.title || 'Vehicle'}
                      </button>
                      <StatusBadge status={apt.status} type="appointment" />
                    </div>
                    {car && (
                      <div className="mt-0.5 text-sm font-bold text-[#1E3A8A] tabular-nums">
                        {formatFullVND(car.price)}
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#0284C7]" />
                        {apt.date}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#0284C7]" />
                        {apt.timeSlot}
                      </span>
                      {seller && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-[#0284C7]" />
                          {seller.showroomName || seller.name} ({seller.province})
                        </span>
                      )}
                    </div>
                    {apt.reason && (
                      <div className="mt-2 rounded-md bg-rose-50 px-2.5 py-1.5 text-xs text-rose-800">
                        <strong>Reason:</strong> {apt.reason}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => onCancelAppointment(apt.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-slate-50 hover:text-rose-700"
                    >
                      <XCircle className="h-4 w-4" />
                      Cancel Appointment
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
