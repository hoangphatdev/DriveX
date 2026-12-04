import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  ShieldCheck,
  Database,
  X,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { formatFullVND, formatOdo } from '../utils/formatters';

/**
 * SCR-08: Admin Listing Moderation Queue & Inspection Drawer (FT-13, US-13)
 */
export function AdminModerationScreen({
  cars,
  sellers,
  onApproveCar,
  onRequestRejectCar,
  onOpenMasterData,
}) {
  const [filterTab, setFilterTab] = useState('Pending Approval');
  const [inspectCarId, setInspectCarId] = useState(null);

  const pendingCount = cars.filter((c) => c.status === 'Pending Approval').length;
  const visibleCars =
    filterTab === 'All' ? cars : cars.filter((c) => c.status === filterTab);

  const inspectCar = cars.find((c) => c.id === inspectCarId);
  const inspectSeller = sellers.find((s) => s.id === inspectCar?.sellerId);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#1E3A8A]" />
            <h1 className="text-2xl font-bold text-[#0F172A]">
              Admin Listing Moderation Queue
            </h1>
          </div>
          <p className="mt-1 text-sm text-[#475569]">
            100% of newly submitted and critically edited listings require Admin verification before becoming publicly searchable.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMasterData}
          className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] shadow-xs hover:bg-slate-50"
        >
          <Database className="h-4 w-4 text-[#1E3A8A]" />
          Master Data & Fee Console
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        {['Pending Approval', 'Available', 'Rejected', 'All'].map((tab) => {
          const count =
            tab === 'All'
              ? cars.length
              : cars.filter((c) => c.status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterTab(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filterTab === tab
                  ? 'bg-[#1E3A8A] text-white'
                  : 'border border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50'
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* Moderation Table (COMP-10) */}
      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
        {visibleCars.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#475569]">
            No listings in <strong>{filterTab}</strong> status.{' '}
            {pendingCount === 0 && 'All moderation reviews are up to date!'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Seller</th>
                  <th className="px-4 py-3">Price & ODO</th>
                  <th className="px-4 py-3">Photos</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {visibleCars.map((car) => {
                  const seller = sellers.find((s) => s.id === car.sellerId);
                  return (
                    <tr key={car.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={car.photos[0]}
                            alt={car.title}
                            className="h-12 w-16 shrink-0 rounded-md object-cover"
                          />
                          <div>
                            <div className="font-bold text-[#0F172A]">
                              {car.title}
                            </div>
                            <div className="text-xs text-[#64748B]">
                              {car.year} • {car.transmission} • {car.fuelType} •{' '}
                              {car.province}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-semibold text-[#0F172A]">
                          {seller?.showroomName || seller?.name}
                        </div>
                        <div className="text-[#64748B]">
                          {seller?.sellerType}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums">
                        <div className="font-bold text-[#1E3A8A]">
                          {formatFullVND(car.price)}
                        </div>
                        <div className="text-[#475569]">
                          {formatOdo(car.odo)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#0F172A] tabular-nums">
                        {car.photos.length} photos
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={car.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectCarId(car.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Inspect
                          </button>
                          {car.status === 'Pending Approval' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onApproveCar(car.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onRequestRejectCar(car)}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Inspection Slide-Over Drawer */}
      {inspectCar && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  Listing Moderation Inspection
                </h2>
                <p className="text-xs text-[#64748B]">
                  Submitted {inspectCar.submittedAt} by{' '}
                  {inspectSeller?.showroomName || inspectSeller?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectCarId(null)}
                className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">
                {inspectCar.title}
              </h3>
              <StatusBadge status={inspectCar.status} />
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2">
              {inspectCar.photos.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Inspect ${i + 1}`}
                  className="aspect-video w-full rounded-lg border border-[#E2E8F0] object-cover"
                />
              ))}
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] p-4 text-xs">
              <div>
                <span className="text-[#64748B]">Asking Price:</span>{' '}
                <strong className="text-[#1E3A8A] tabular-nums">
                  {formatFullVND(inspectCar.price)}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">ODO:</span>{' '}
                <strong className="tabular-nums">
                  {formatOdo(inspectCar.odo)}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Make / Model:</span>{' '}
                <strong>
                  {inspectCar.make} {inspectCar.model}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">Year / Body:</span>{' '}
                <strong>
                  {inspectCar.year} / {inspectCar.bodyType}
                </strong>
              </div>
              <div className="col-span-2">
                <span className="text-[#64748B]">Legal & Inspection:</span>{' '}
                <strong className="text-emerald-800">
                  {inspectCar.legalStatus}
                </strong>
              </div>
            </div>

            <p className="mb-6 text-xs leading-relaxed text-[#475569]">
              {inspectCar.description}
            </p>

            {inspectCar.status === 'Pending Approval' && (
              <div className="flex gap-3 border-t border-[#E2E8F0] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onApproveCar(inspectCar.id);
                    setInspectCarId(null);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Approve Listing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRequestRejectCar(inspectCar);
                    setInspectCarId(null);
                  }}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <XCircle className="h-4 w-4" />
                  Reject with Reason
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
