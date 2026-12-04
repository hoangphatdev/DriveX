import React from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';

const PRICE_PRESETS = [
  { label: 'Under 500M', min: '', max: '500000000' },
  { label: '500M – 800M', min: '500000000', max: '800000000' },
  { label: '800M – 1.2B', min: '800000000', max: '1200000000' },
  { label: 'Over 1.2B', min: '1200000000', max: '' },
];

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  masterData,
  mobileOpen,
  onCloseMobile,
}) {
  const activeMakes = masterData.makes.filter((m) => m.active);
  const selectedMakeObj = activeMakes.find((m) => m.name === filters.make);
  const activeModels = masterData.models.filter(
    (md) => md.active && (!selectedMakeObj || md.makeId === selectedMakeObj.id)
  );
  const activeBodyTypes = masterData.bodyTypes.filter((b) => b.active);
  const activeProvinces = masterData.provinces.filter((p) => p.active);

  const toggleMulti = (field, value) => {
    const current = filters[field];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...filters, [field]: next });
  };

  const content = (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#1E3A8A]" />
          <h2 className="text-sm font-bold text-[#0F172A]">Filter Vehicles</h2>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0284C7] hover:text-[#1E3A8A]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Keyword */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
          Keyword
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => onChange({ ...filters, keyword: e.target.value })}
            placeholder="e.g. Camry, CX-5, VF8..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-white py-2 pr-3 pl-9 text-sm text-[#0F172A] placeholder-[#94A3B8] focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>
      </div>

      {/* Make & Dependent Model */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Make
          </label>
          <select
            value={filters.make}
            onChange={(e) =>
              onChange({ ...filters, make: e.target.value, model: '' })
            }
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">All Makes</option>
            {activeMakes.map((m) => (
              <option key={m.id} value={m.name}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Model
          </label>
          <select
            value={filters.model}
            disabled={!filters.make}
            onChange={(e) => onChange({ ...filters, model: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 disabled:text-[#94A3B8] focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">
              {filters.make ? `All ${filters.make} Models` : 'Select Make first'}
            </option>
            {activeModels.map((md) => (
              <option key={md.id} value={md.name}>
                {md.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Price Range */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
          Price Range (VNĐ)
        </label>
        <div className="mb-2 grid grid-cols-2 gap-1.5">
          {PRICE_PRESETS.map((p) => {
            const active =
              filters.minPrice === p.min && filters.maxPrice === p.max;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  onChange({ ...filters, minPrice: p.min, maxPrice: p.max })
                }
                className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            step="10000000"
            value={filters.minPrice}
            onChange={(e) => onChange({ ...filters, minPrice: e.target.value })}
            placeholder="Min VNĐ"
            className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1E3A8A] focus:outline-none"
          />
          <input
            type="number"
            min="0"
            step="10000000"
            value={filters.maxPrice}
            onChange={(e) => onChange({ ...filters, maxPrice: e.target.value })}
            placeholder="Max VNĐ"
            className="w-full rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1E3A8A] focus:outline-none"
          />
        </div>
      </div>

      {/* Year & Max ODO */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Min Year
          </label>
          <select
            value={filters.minYear}
            onChange={(e) => onChange({ ...filters, minYear: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">Any</option>
            {[2024, 2023, 2022, 2021, 2020, 2019, 2018, 2015].map((y) => (
              <option key={y} value={y}>
                From {y}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Max ODO
          </label>
          <select
            value={filters.maxOdo}
            onChange={(e) => onChange({ ...filters, maxOdo: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs tabular-nums focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">Any ODO</option>
            <option value="20000">≤ 20,000 km</option>
            <option value="40000">≤ 40,000 km</option>
            <option value="60000">≤ 60,000 km</option>
            <option value="100000">≤ 100,000 km</option>
          </select>
        </div>
      </div>

      {/* Body Type & Province */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Body Type
          </label>
          <select
            value={filters.bodyType}
            onChange={(e) => onChange({ ...filters, bodyType: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">All Body Types</option>
            {activeBodyTypes.map((b) => (
              <option key={b.id} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
            Province / City
          </label>
          <select
            value={filters.province}
            onChange={(e) => onChange({ ...filters, province: e.target.value })}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
          >
            <option value="">All Provinces</option>
            {activeProvinces.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transmission */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
          Transmission
        </label>
        <div className="flex gap-2">
          {['AT', 'MT'].map((tr) => (
            <label
              key={tr}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={filters.transmissions.includes(tr)}
                onChange={() => toggleMulti('transmissions', tr)}
                className="accent-[#1E3A8A]"
              />
              {tr === 'AT' ? 'Automatic (AT)' : 'Manual (MT)'}
            </label>
          ))}
        </div>
      </div>

      {/* Fuel Type */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
          Fuel Type
        </label>
        <div className="grid grid-cols-2 gap-2">
          {['Gasoline', 'Diesel', 'Hybrid', 'Electric'].map((fuel) => (
            <label
              key={fuel}
              className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <input
                type="checkbox"
                checked={filters.fuels.includes(fuel)}
                onChange={() => toggleMulti('fuels', fuel)}
                className="accent-[#1E3A8A]"
              />
              {fuel}
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-[280px] shrink-0 lg:block">
        <div className="sticky top-[110px] rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
          {content}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-base font-bold text-[#0F172A]">
                Search Filters
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-[#475569] hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {content}
            <button
              type="button"
              onClick={onCloseMobile}
              className="mt-6 w-full rounded-lg bg-[#1E3A8A] py-2.5 text-sm font-semibold text-white"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </>
  );
}
