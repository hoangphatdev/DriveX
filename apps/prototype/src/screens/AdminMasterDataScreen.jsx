import React, { useState } from 'react';
import {
  ArrowLeft,
  Database,
  Plus,
  ShieldAlert,
  MapPin,
  Car,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { formatFullVND } from '../utils/formatters';

/**
 * SCR-09: Admin Master Data & Vietnam Fee Configuration Console (FT-14, US-14)
 */
export function AdminMasterDataScreen({
  masterData,
  onAddMake,
  onToggleMake,
  onAddModel,
  onToggleModel,
  onUpdateProvinceFee,
  onToggleProvince,
  onBackToModeration,
}) {
  const [tab, setTab] = useState('catalog');
  const [newMakeName, setNewMakeName] = useState('');
  const [newModelMakeId, setNewModelMakeId] = useState(
    masterData.makes[0]?.id || ''
  );
  const [newModelName, setNewModelName] = useState('');

  const handleAddMakeSubmit = (e) => {
    e.preventDefault();
    if (!newMakeName.trim()) return;
    onAddMake(newMakeName.trim());
    setNewMakeName('');
  };

  const handleAddModelSubmit = (e) => {
    e.preventDefault();
    if (!newModelName.trim() || !newModelMakeId) return;
    onAddModel(newModelMakeId, newModelName.trim());
    setNewModelName('');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      <button
        type="button"
        onClick={onBackToModeration}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#1E3A8A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Moderation Queue
      </button>

      <div className="mb-6">
        <div className="flex items-center gap-2">
          <Database className="h-6 w-6 text-[#1E3A8A]" />
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Master Data & Vietnam Fee Schedule Console
          </h1>
        </div>
        <p className="mt-1 text-sm text-[#475569]">
          Updates immediately propagate to Seller Listing Forms, Search Filters, and the Vietnam On-Road Cost Estimator.
        </p>
      </div>

      {/* Non-destructive Soft-Delete Policy Notice (US-14) */}
      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-[#EFF6FF] p-3.5 text-xs text-[#1E3A8A]">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          <strong>Data Integrity Rule:</strong> Master Data records referenced by existing listings cannot be hard-deleted. Toggle records to <strong>Inactive</strong> to hide them from new forms while preserving historical vehicles.
        </span>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => setTab('catalog')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === 'catalog'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569]'
          }`}
        >
          <Car className="h-4 w-4" />
          Vehicle Makes & Models
        </button>
        <button
          type="button"
          onClick={() => setTab('fees')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${
            tab === 'fees'
              ? 'border-[#1E3A8A] text-[#1E3A8A]'
              : 'border-transparent text-[#475569]'
          }`}
        >
          <MapPin className="h-4 w-4" />
          Provinces & Vietnam On-Road Fees
        </button>
      </div>

      {tab === 'catalog' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Makes */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-base font-bold text-[#0F172A]">
              Vehicle Makes ({masterData.makes.length})
            </h2>
            <form onSubmit={handleAddMakeSubmit} className="mb-4 flex gap-2">
              <input
                type="text"
                value={newMakeName}
                onChange={(e) => setNewMakeName(e.target.value)}
                placeholder="New Make (e.g. Suzuki, Mercedes-Benz)"
                className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Make
              </button>
            </form>

            <div className="divide-y divide-[#E2E8F0]">
              {masterData.makes.map((mk) => (
                <div
                  key={mk.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <span className="font-semibold text-[#0F172A]">
                    {mk.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={mk.active ? 'Active' : 'Inactive'}
                      type="master"
                    />
                    <button
                      type="button"
                      onClick={() => onToggleMake(mk.id)}
                      className="rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-slate-50"
                    >
                      {mk.active ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Models */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-base font-bold text-[#0F172A]">
              Vehicle Models ({masterData.models.length})
            </h2>
            <form
              onSubmit={handleAddModelSubmit}
              className="mb-4 flex flex-col gap-2 sm:flex-row"
            >
              <select
                value={newModelMakeId}
                onChange={(e) => setNewModelMakeId(e.target.value)}
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
              >
                {masterData.makes.map((mk) => (
                  <option key={mk.id} value={mk.id}>
                    {mk.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={newModelName}
                onChange={(e) => setNewModelName(e.target.value)}
                placeholder="New Model (e.g. Yaris Cross)"
                className="flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#172554]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Model
              </button>
            </form>

            <div className="max-h-[420px] divide-y divide-[#E2E8F0] overflow-y-auto pr-1">
              {masterData.models.map((md) => {
                const mk = masterData.makes.find((m) => m.id === md.makeId);
                return (
                  <div
                    key={md.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-semibold text-[#0F172A]">
                        {md.name}
                      </span>{' '}
                      <span className="text-xs text-[#64748B]">
                        ({mk?.name})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={md.active ? 'Active' : 'Inactive'}
                        type="master"
                      />
                      <button
                        type="button"
                        onClick={() => onToggleModel(md.id)}
                        className="rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-slate-50"
                      >
                        {md.active ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <tr>
                  <th className="px-4 py-3">Province / City</th>
                  <th className="px-4 py-3">Transfer Tax Rate (%)</th>
                  <th className="px-4 py-3">Regional Plate Fee (VNĐ)</th>
                  <th className="px-4 py-3">Road + Inspection + Ins.</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {masterData.provinces.map((pv) => {
                  const fixedFees =
                    pv.roadMaintenanceFee +
                    pv.inspectionFee +
                    pv.civilInsuranceFee;
                  return (
                    <tr key={pv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-bold text-[#0F172A]">
                        {pv.name}
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max="15"
                          value={Number((pv.transferTaxRate * 100).toFixed(1))}
                          onChange={(e) =>
                            onUpdateProvinceFee(
                              pv.id,
                              'transferTaxRate',
                              Number(e.target.value) / 100
                            )
                          }
                          className="w-20 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold tabular-nums"
                        />{' '}
                        <span className="text-xs text-[#64748B]">%</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <input
                          type="number"
                          step="500000"
                          min="0"
                          value={pv.licensePlateFee}
                          onChange={(e) =>
                            onUpdateProvinceFee(
                              pv.id,
                              'licensePlateFee',
                              Number(e.target.value)
                            )
                          }
                          className="w-36 rounded-lg border border-[#E2E8F0] px-2.5 py-1 text-xs font-semibold tabular-nums"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#475569] tabular-nums">
                        {formatFullVND(fixedFees)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={pv.active ? 'Active' : 'Inactive'}
                          type="master"
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onToggleProvince(pv.id)}
                          className="rounded-md border border-[#E2E8F0] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-slate-50"
                        >
                          {pv.active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
