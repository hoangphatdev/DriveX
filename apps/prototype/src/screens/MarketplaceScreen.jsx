import React, { useMemo, useState } from 'react';
import {
  SlidersHorizontal,
  ArrowUpDown,
  ShieldCheck,
  Calculator,
  CalendarCheck,
  SearchX,
  RotateCcw,
} from 'lucide-react';
import { FilterSidebar } from '../components/FilterSidebar';
import { CarCard } from '../components/CarCard';

export function MarketplaceScreen({
  cars,
  sellers,
  masterData,
  filters,
  onFilterChange,
  onResetFilters,
  sortBy,
  onSortChange,
  wishlist,
  onToggleWishlist,
  onSelectCar,
  onOpenStorefront,
}) {
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Strict MVP rule (US-07): Draft, Pending Approval, Rejected, and Sold are excluded from default public search
  const publicCars = useMemo(() => {
    const kw = filters.keyword.trim().toLowerCase();
    const minPrice = filters.minPrice ? Number(filters.minPrice) : null;
    const maxPrice = filters.maxPrice ? Number(filters.maxPrice) : null;
    const minYear = filters.minYear ? Number(filters.minYear) : null;
    const maxOdo = filters.maxOdo ? Number(filters.maxOdo) : null;

    const filtered = cars.filter((car) => {
      if (car.status !== 'Available' && car.status !== 'Reserved') {
        return false;
      }
      if (kw) {
        const hay = `${car.title} ${car.make} ${car.model} ${car.province} ${car.bodyType}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      if (filters.make && car.make !== filters.make) return false;
      if (filters.model && car.model !== filters.model) return false;
      if (minPrice !== null && car.price < minPrice) return false;
      if (maxPrice !== null && car.price > maxPrice) return false;
      if (minYear !== null && car.year < minYear) return false;
      if (maxOdo !== null && car.odo > maxOdo) return false;
      if (filters.bodyType && car.bodyType !== filters.bodyType) return false;
      if (filters.province && car.province !== filters.province) return false;
      if (
        filters.transmissions.length > 0 &&
        !filters.transmissions.includes(car.transmission)
      ) {
        return false;
      }
      if (
        filters.fuels.length > 0 &&
        !filters.fuels.includes(car.fuelType)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'odo_asc') return a.odo - b.odo;
      return b.submittedAt.localeCompare(a.submittedAt);
    });
  }, [cars, filters, sortBy]);

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.keyword) chips.push({ key: 'keyword', label: `"${filters.keyword}"` });
    if (filters.make) chips.push({ key: 'make', label: filters.make });
    if (filters.model) chips.push({ key: 'model', label: filters.model });
    if (filters.bodyType) chips.push({ key: 'bodyType', label: filters.bodyType });
    if (filters.province) chips.push({ key: 'province', label: filters.province });
    if (filters.minYear) chips.push({ key: 'minYear', label: `From ${filters.minYear}` });
    if (filters.maxOdo) chips.push({ key: 'maxOdo', label: `≤ ${Number(filters.maxOdo).toLocaleString('vi-VN')} km` });
    return chips;
  }, [filters]);

  const clearChip = (key) => {
    if (key === 'make') {
      onFilterChange({ ...filters, make: '', model: '' });
    } else {
      onFilterChange({ ...filters, [key]: '' });
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6">
      {/* Compact Hero Value Banner */}
      <section className="mb-6 rounded-2xl border border-[#E2E8F0] bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] p-6 text-white shadow-sm sm:p-8">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-sky-100">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% Admin-Moderated Used Cars in Vietnam
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Find Your Verified Used Car with Transparent On-Road Costs
          </h1>
          <p className="mt-2 text-sm text-blue-100">
            Browse real-time Available and Reserved vehicles across Hanoi, Ho Chi Minh City & Da Nang. Estimate transfer taxes and book test drives in under 3 minutes.
          </p>

          <div className="mt-5 flex flex-wrap gap-4 text-xs font-medium text-blue-100">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-300" />
              Verified Specs & ODO
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-sky-300" />
              Vietnam On-Road Estimator
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarCheck className="h-4 w-4 text-amber-300" />
              Zero Bookings on Sold Cars
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="flex flex-col gap-6 lg:flex-row">
        <FilterSidebar
          filters={filters}
          onChange={onFilterChange}
          onReset={onResetFilters}
          masterData={masterData}
          mobileOpen={mobileFilterOpen}
          onCloseMobile={() => setMobileFilterOpen(false)}
        />

        <main className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 text-xs font-semibold text-[#0F172A] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#1E3A8A]" />
                Filters
              </button>
              <p className="text-sm text-[#475569]">
                Showing{' '}
                <strong className="font-bold text-[#0F172A] tabular-nums">
                  {publicCars.length}
                </strong>{' '}
                verified vehicles
              </p>
            </div>

            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-[#64748B]" />
              <select
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                aria-label="Sort vehicles"
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
              >
                <option value="newest">Newest Listed</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="odo_asc">Lowest ODO (km)</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearChip(chip.key)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 text-xs font-medium text-[#1E3A8A] hover:bg-blue-100"
                >
                  {chip.label}
                  <span aria-hidden="true">×</span>
                </button>
              ))}
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-semibold text-[#475569] underline hover:text-[#0F172A]"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Results Grid or Empty State */}
          {publicCars.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[#64748B]">
                <SearchX className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-[#0F172A]">
                No vehicles match your current filters
              </h3>
              <p className="mt-1 max-w-md text-sm text-[#475569]">
                Try broadening your price range, clearing the selected province, or resetting all active filters.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#172554]"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {publicCars.map((car) => (
                <CarCard
                  key={car.id}
                  car={car}
                  seller={sellers.find((s) => s.id === car.sellerId)}
                  isWishlisted={wishlist.includes(car.id)}
                  onToggleWishlist={onToggleWishlist}
                  onSelectCar={onSelectCar}
                  onOpenStorefront={onOpenStorefront}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
