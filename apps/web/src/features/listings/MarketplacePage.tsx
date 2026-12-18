import {
  FUEL_TYPES,
  LISTING_SORT_OPTIONS,
  TRANSMISSIONS,
  type CatalogBootstrapDto,
  type FuelType,
  type ListingCardDto,
  type ListingSort,
  type Transmission,
} from '@drivex/shared';
import {
  CarFront,
  ChevronLeft,
  ChevronRight,
  Heart,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import { AppHeader } from '../../components/layout/AppHeader';
import { CarCard } from '../../components/ui/CarCard';
import { apiDelete, apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatCount } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const SORT_LABELS: Record<ListingSort, string> = {
  newest: 'Mới nhất',
  price_asc: 'Giá thấp đến cao',
  price_desc: 'Giá cao đến thấp',
  odo_asc: 'Số km thấp nhất',
};

const TRANSMISSION_LABELS: Record<Transmission, string> = {
  AT: 'Số tự động (AT)',
  MT: 'Số sàn (MT)',
};

const FUEL_LABELS: Record<FuelType, string> = {
  GASOLINE: 'Xăng',
  DIESEL: 'Dầu',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Điện',
};

interface SearchFilters {
  keyword: string;
  makeId: string;
  modelId: string;
  bodyTypeId: string;
  provinceId: string;
  minPrice: string;
  maxPrice: string;
  minYear: string;
  maxYear: string;
  maxOdo: string;
  transmission: Transmission[];
  fuelType: FuelType[];
  sort: ListingSort;
}

const INITIAL_FILTERS: SearchFilters = {
  keyword: '',
  makeId: '',
  modelId: '',
  bodyTypeId: '',
  provinceId: '',
  minPrice: '',
  maxPrice: '',
  minYear: '',
  maxYear: '',
  maxOdo: '',
  transmission: [],
  fuelType: [],
  sort: 'newest',
};

export function MarketplacePage(): ReactElement {
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<CatalogBootstrapDto | null>(null);
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);
  const [applied, setApplied] = useState<SearchFilters>(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [listings, setListings] = useState<ListingCardDto[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  const [wishlistBusyId, setWishlistBusyId] = useState<string | null>(null);

  useEffect(() => {
    void apiGet<CatalogBootstrapDto>('/catalog/bootstrap')
      .then(setCatalog)
      .catch(() => {
        // Catalog filter options degrade gracefully if bootstrap fails.
      });
  }, []);

  useEffect(() => {
    if (user?.role !== 'BUYER') {
      setWishlistedIds(new Set());
      return;
    }

    void apiGetPaginated<{ id: string }>('/wishlist?page=1&limit=50')
      .then((res) => {
        setWishlistedIds(new Set(res.data.map((item) => item.id)));
      })
      .catch(() => {
        // Non-blocking wishlist sync.
      });
  }, [user]);

  const availableModels = useMemo(() => {
    if (!catalog) return [];
    if (!filters.makeId) {
      return catalog.makes.flatMap((make) => make.models);
    }
    return catalog.makes.find((make) => make.id === filters.makeId)?.models ?? [];
  }, [catalog, filters.makeId]);

  const loadListings = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '12');
    params.set('sort', applied.sort);

    if (applied.keyword.trim()) params.set('keyword', applied.keyword.trim());
    if (applied.makeId) params.set('makeId', applied.makeId);
    if (applied.modelId) params.set('modelId', applied.modelId);
    if (applied.bodyTypeId) params.set('bodyTypeId', applied.bodyTypeId);
    if (applied.provinceId) params.set('provinceId', applied.provinceId);
    if (applied.minPrice.trim()) params.set('minPrice', applied.minPrice.trim());
    if (applied.maxPrice.trim()) params.set('maxPrice', applied.maxPrice.trim());
    if (applied.minYear.trim()) params.set('minYear', applied.minYear.trim());
    if (applied.maxYear.trim()) params.set('maxYear', applied.maxYear.trim());
    if (applied.maxOdo.trim()) params.set('maxOdo', applied.maxOdo.trim());
    for (const item of applied.transmission) params.append('transmission', item);
    for (const item of applied.fuelType) params.append('fuelType', item);

    try {
      const response = await apiGetPaginated<ListingCardDto>(`/listings?${params.toString()}`);
      setListings(response.data);
      setTotal(response.meta.total);
      setTotalPages(Math.max(1, response.meta.totalPages));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Không thể tải danh sách xe. Vui lòng thử lại.',
      );
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPage(1);
    setApplied({ ...filters });
    setMobileFiltersOpen(false);
  }

  function handleReset(): void {
    setFilters(INITIAL_FILTERS);
    setApplied(INITIAL_FILTERS);
    setPage(1);
    setMobileFiltersOpen(false);
  }

  function toggleArrayValue<T extends string>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  async function handleToggleWishlist(listingId: string): Promise<void> {
    if (user?.role !== 'BUYER' || wishlistBusyId === listingId) return;
    setWishlistBusyId(listingId);
    const saved = wishlistedIds.has(listingId);

    try {
      if (saved) {
        await apiDelete(`/wishlist/${listingId}`);
        setWishlistedIds((prev) => {
          const next = new Set(prev);
          next.delete(listingId);
          return next;
        });
      } else {
        await apiPost('/wishlist', { listingId });
        setWishlistedIds((prev) => new Set(prev).add(listingId));
      }
    } catch {
      // Ignore transient errors on quick toggle; user can retry.
    } finally {
      setWishlistBusyId(null);
    }
  }

  const filterPanel = (
    <form onSubmit={handleSearchSubmit} className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink">Bộ lọc tìm kiếm</h2>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 dark:text-primary-300 hover:text-primary-700 dark:hover:text-primary-200"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          Đặt lại
        </button>
      </div>

      <div className="space-y-3">
        <label className="block text-xs font-semibold text-ink-secondary">
          Hãng xe
          <select
            value={filters.makeId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, makeId: e.target.value, modelId: '' }))
            }
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          >
            <option value="">Tất cả hãng</option>
            {catalog?.makes.map((make) => (
              <option key={make.id} value={make.id}>
                {make.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-ink-secondary">
          Dòng xe
          <select
            value={filters.modelId}
            onChange={(e) => setFilters((prev) => ({ ...prev, modelId: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          >
            <option value="">Tất cả dòng xe</option>
            {availableModels.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-ink-secondary">
          Kiểu dáng
          <select
            value={filters.bodyTypeId}
            onChange={(e) => setFilters((prev) => ({ ...prev, bodyTypeId: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          >
            <option value="">Tất cả kiểu dáng</option>
            {catalog?.bodyTypes.map((bodyType) => (
              <option key={bodyType.id} value={bodyType.id}>
                {bodyType.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold text-ink-secondary">
          Tỉnh / Thành phố
          <select
            value={filters.provinceId}
            onChange={(e) => setFilters((prev) => ({ ...prev, provinceId: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          >
            <option value="">Toàn quốc</option>
            {catalog?.provinces.map((province) => (
              <option key={province.id} value={province.id}>
                {province.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-secondary">Khoảng giá (VND)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            step={1000000}
            placeholder="Từ"
            value={filters.minPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
            className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          />
          <input
            type="number"
            min={1}
            step={1000000}
            placeholder="Đến"
            value={filters.maxPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-secondary">Năm sản xuất (1990+)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={1990}
            placeholder="Từ năm"
            value={filters.minYear}
            onChange={(e) => setFilters((prev) => ({ ...prev, minYear: e.target.value }))}
            className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          />
          <input
            type="number"
            min={1990}
            placeholder="Đến năm"
            value={filters.maxYear}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxYear: e.target.value }))}
            className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
          />
        </div>
      </div>

      <label className="block text-xs font-semibold text-ink-secondary">
        Số km tối đa
        <input
          type="number"
          min={0}
          step={5000}
          placeholder="VD: 60000"
          value={filters.maxOdo}
          onChange={(e) => setFilters((prev) => ({ ...prev, maxOdo: e.target.value }))}
          className="tabular mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-secondary">Hộp số</p>
        <div className="flex flex-wrap gap-2">
          {TRANSMISSIONS.map((item) => {
            const active = filters.transmission.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    transmission: toggleArrayValue(prev.transmission, item),
                  }))
                }
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-primary-600 dark:border-primary-500 bg-primary-50 text-primary-700 dark:text-primary-200'
                    : 'border-line bg-surface text-ink-secondary hover:bg-subtle'
                }`}
              >
                {TRANSMISSION_LABELS[item]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-ink-secondary">Nhiên liệu</p>
        <div className="flex flex-wrap gap-2">
          {FUEL_TYPES.map((item) => {
            const active = filters.fuelType.includes(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    fuelType: toggleArrayValue(prev.fuelType, item),
                  }))
                }
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-primary-600 dark:border-primary-500 bg-primary-50 text-primary-700 dark:text-primary-200'
                    : 'border-line bg-surface text-ink-secondary hover:bg-subtle'
                }`}
              >
                {FUEL_LABELS[item]}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        className="w-full rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
      >
        Áp dụng bộ lọc
      </button>
    </form>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <section className="border-b border-line bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300">
              DriveX Marketplace
            </p>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink sm:text-4xl">
              Xe đã qua sử dụng minh bạch giá lăn bánh
            </h1>
            <p className="mt-2 text-sm text-ink-secondary sm:text-base">
              Tìm kiếm xe đang mở bán, kiểm tra thông số rõ ràng và ước tính chi phí lăn bánh theo
              từng tỉnh thành.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.keyword}
                onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
                placeholder="Tìm theo tên xe, hãng, dòng xe hoặc tỉnh thành..."
                aria-label="Tìm kiếm xe"
                className="w-full rounded-xl border border-line bg-canvas py-3 pl-10 pr-4 text-sm text-ink focus:border-primary-600 focus:bg-surface focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
            >
              <Search className="size-4" aria-hidden="true" />
              Tìm kiếm
            </button>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm font-semibold text-ink lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Bộ lọc
            </button>
          </form>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="hidden rounded-2xl border border-line bg-primary-50 p-5 lg:block lg:self-start">
            {filterPanel}
          </aside>

          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink-secondary">
                Tìm thấy{' '}
                <span className="tabular font-bold text-ink">{formatCount(total)}</span> xe phù hợp
              </p>

              <label className="inline-flex items-center gap-2 text-sm text-ink-secondary">
                <span>Sắp xếp:</span>
                <select
                  aria-label="Sắp xếp kết quả"
                  value={applied.sort}
                  onChange={(e) => {
                    const nextSort = e.target.value as ListingSort;
                    setFilters((prev) => ({ ...prev, sort: nextSort }));
                    setApplied((prev) => ({ ...prev, sort: nextSort }));
                    setPage(1);
                  }}
                  className="rounded-xl border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink focus:border-primary-600 focus:outline-none"
                >
                  {LISTING_SORT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {SORT_LABELS[option]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-80 animate-pulse rounded-2xl border border-line bg-surface"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-6 text-center">
                <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
                <button
                  type="button"
                  onClick={() => void loadListings()}
                  className="mt-4 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  Thử lại
                </button>
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-2xl border border-line bg-surface p-10 text-center">
                <CarFront className="mx-auto size-10 text-ink-muted" aria-hidden="true" />
                <h2 className="mt-3 text-lg font-bold text-ink">
                  Không tìm thấy xe phù hợp
                </h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Hãy thử nới lỏng điều kiện lọc hoặc đặt lại bộ lọc mặc định.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Đặt lại bộ lọc
                </button>
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {listings.map((listing) => {
                    const isBuyer = user?.role === 'BUYER';
                    const isSaved = wishlistedIds.has(listing.id);
                    return (
                      <CarCard
                        key={listing.id}
                        listing={listing}
                        wishlistSlot={
                          isBuyer ? (
                            <button
                              type="button"
                              aria-label={isSaved ? 'Bỏ lưu xe' : 'Lưu xe'}
                              disabled={wishlistBusyId === listing.id}
                              onClick={() => void handleToggleWishlist(listing.id)}
                              className={`grid size-9 place-items-center rounded-full border shadow-sm transition ${
                                isSaved
                                  ? 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-300'
                                  : 'border-white/60 bg-surface/90 text-ink-secondary hover:text-rose-600'
                              }`}
                            >
                              <Heart
                                className={`size-4 ${isSaved ? 'fill-current' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          ) : undefined
                        }
                      />
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="mt-8 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink disabled:opacity-40"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      Trước
                    </button>
                    <span className="tabular text-sm font-semibold text-ink-secondary">
                      Trang {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink disabled:opacity-40"
                    >
                      Sau
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {mobileFiltersOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc tìm kiếm"
        >
          <div className="h-full w-full max-w-sm overflow-y-auto bg-primary-50 p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
              <span className="text-base font-bold text-ink">Bộ lọc</span>
              <button
                type="button"
                aria-label="Đóng bộ lọc"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-subtle"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
