import React, { useState } from 'react';
import {
  PlusCircle,
  Store,
  Edit3,
  CheckCircle2,
  XCircle,
  Calendar,
  Phone,
  AlertCircle,
  Lock,
  CheckCheck,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { formatFullVND, formatOdo } from '../utils/formatters';

const STATUS_TABS = [
  'All',
  'Available',
  'Reserved',
  'Pending Approval',
  'Rejected',
  'Draft',
  'Sold',
];

/**
 * SCR-06: Seller / Dealership Dashboard — Inventory & Leads (FT-03, FT-04, FT-11)
 */
export function SellerDashboardScreen({
  seller,
  cars,
  appointments,
  onPostCar,
  onEditCar,
  onOpenStorefront,
  onSelectCar,
  onChangeCarStatus,
  onRequestMarkSold,
  onConfirmAppointment,
  onRequestDeclineAppointment,
  onCompleteAppointment,
}) {
  const [activeTab, setActiveTab] = useState('inventory');
  const [statusFilter, setStatusFilter] = useState('All');

  const sellerCars = cars.filter((c) => c.sellerId === seller.id);
  const sellerAppointments = appointments.filter(
    (a) => a.sellerId === seller.id
  );

  const filteredCars =
    statusFilter === 'All'
      ? sellerCars
      : sellerCars.filter((c) => c.status === statusFilter);

  const kpis = [
    {
      label: 'Available',
      value: sellerCars.filter((c) => c.status === 'Available').length,
      color: 'text-emerald-700',
    },
    {
      label: 'Reserved',
      value: sellerCars.filter((c) => c.status === 'Reserved').length,
      color: 'text-amber-700',
    },
    {
      label: 'Pending Review',
      value: sellerCars.filter((c) => c.status === 'Pending Approval').length,
      color: 'text-blue-700',
    },
    {
      label: 'Sold',
      value: sellerCars.filter((c) => c.status === 'Sold').length,
      color: 'text-slate-600',
    },
    {
      label: 'Pending Leads',
      value: sellerAppointments.filter((a) => a.status === 'Pending').length,
      color: 'text-[#1E3A8A]',
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Seller Inventory & Lead Workspace
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            {seller.showroomName || seller.name} ({seller.sellerType}) •{' '}
            {seller.province}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onOpenStorefront(seller.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
          >
            <Store className="h-4 w-4 text-[#1E3A8A]" />
            Public Storefront
          </button>
          <button
            type="button"
            onClick={onPostCar}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#172554]"
          >
            <PlusCircle className="h-4 w-4" />
            Post New Car
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs"
          >
            <div className="text-xs font-medium text-[#64748B]">{k.label}</div>
            <div className={`mt-1 text-2xl font-extrabold tabular-nums ${k.color}`}>
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Workspace Tabs */}
      <div className="mb-5 flex gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'inventory'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          My Vehicle Inventory ({sellerCars.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('appointments')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'appointments'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Incoming Test-Drive Leads ({sellerAppointments.length})
        </button>
      </div>

      {activeTab === 'inventory' ? (
        <>
          {/* Status Pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            {STATUS_TABS.map((st) => {
              const count =
                st === 'All'
                  ? sellerCars.length
                  : sellerCars.filter((c) => c.status === st).length;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-[#1E3A8A] text-white'
                      : 'border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50'
                  }`}
                >
                  {st} ({count})
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {filteredCars.map((car) => {
              const isSold = car.status === 'Sold';
              const canLifecycleToggle =
                car.status === 'Available' || car.status === 'Reserved';

              return (
                <div
                  key={car.id}
                  className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-5"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-start gap-4">
                      <img
                        src={car.photos[0]}
                        alt={car.title}
                        onClick={() => onSelectCar(car.id)}
                        className="h-20 w-28 shrink-0 cursor-pointer rounded-lg object-cover"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCar(car.id)}
                            className="text-left text-base font-bold text-[#0F172A] hover:text-[#1E3A8A]"
                          >
                            {car.title}
                          </button>
                          <StatusBadge status={car.status} />
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#475569] tabular-nums">
                          <span className="font-bold text-[#1E3A8A]">
                            {formatFullVND(car.price)}
                          </span>
                          <span>• {formatOdo(car.odo)}</span>
                          <span>• {car.transmission}</span>
                          <span>• {car.province}</span>
                        </div>
                      </div>
                    </div>

                    {/* Lifecycle & Edit Controls (COMP-09) */}
                    <div className="flex flex-wrap items-center gap-2">
                      {canLifecycleToggle && (
                        <>
                          {car.status === 'Available' ? (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeCarStatus(car.id, 'Reserved')
                              }
                              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              Mark Reserved
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onChangeCarStatus(car.id, 'Available')
                              }
                              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                            >
                              Revert to Available
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onRequestMarkSold(car)}
                            className="rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                          >
                            Mark Sold
                          </button>
                        </>
                      )}

                      {isSold ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-xs font-medium text-[#64748B]">
                          <Lock className="h-3.5 w-3.5" />
                          Specs Locked (Sold)
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEditCar(car.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          {car.status === 'Rejected' || car.status === 'Draft'
                            ? 'Edit & Submit'
                            : 'Edit Listing'}
                        </button>
                      )}
                    </div>
                  </div>

                  {car.status === 'Rejected' && car.rejectionReason && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>
                        <strong>Admin Moderation Feedback:</strong>{' '}
                        {car.rejectionReason}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          {sellerAppointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-12 text-center text-sm text-[#475569]">
              No incoming test-drive requests yet.
            </div>
          ) : (
            sellerAppointments.map((apt) => {
              const car = cars.find((c) => c.id === apt.carId);

              return (
                <div
                  key={apt.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs lg:flex-row lg:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#0F172A]">
                        {apt.buyerName}
                      </span>
                      <StatusBadge status={apt.status} type="appointment" />
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#1E3A8A]">
                      {car?.title || 'Vehicle'}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#475569]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="h-3.5 w-3.5 text-[#0284C7]" />
                        {apt.buyerPhone}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5 text-[#0284C7]" />
                        {apt.date} ({apt.timeSlot})
                      </span>
                    </div>
                    {apt.note && (
                      <p className="mt-2 text-xs italic text-[#64748B]">
                        &ldquo;{apt.note}&rdquo;
                      </p>
                    )}
                    {apt.reason && (
                      <div className="mt-2 rounded-md bg-slate-100 px-2.5 py-1 text-xs text-[#475569]">
                        <strong>Status Note:</strong> {apt.reason}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {apt.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onConfirmAppointment(apt.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeclineAppointment(apt)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Decline
                        </button>
                      </>
                    )}
                    {apt.status === 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() => onCompleteAppointment(apt.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
