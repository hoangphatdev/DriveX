import { useEffect, useState, type ReactElement } from 'react';
import {
  COMPARISON_RULES,
  type ComparisonResultDto,
  type ListingCardDto,
  type ProvinceDto,
} from '@drivex/shared';
import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { ApiError, apiGet, apiGetPaginated } from '../../lib/api-client';
import { formatOdo, formatVndExact } from '../../lib/formatters';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';

type LoadState = 'loading' | 'ready' | 'error';

const TRANSMISSION_LABELS = { AT: 'Số tự động', MT: 'Số sàn' } as const;
const FUEL_LABELS = {
  GASOLINE: 'Xăng',
  DIESEL: 'Dầu',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Điện',
} as const;

export function ComparisonPage(): ReactElement {
  const [listings, setListings] = useState<ListingCardDto[]>([]);
  const [provinces, setProvinces] = useState<ProvinceDto[]>([]);
  const [provinceId, setProvinceId] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<ComparisonResultDto | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [error, setError] = useState('');
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGetPaginated<ListingCardDto>('/listings?limit=50'),
      apiGet<ProvinceDto[]>('/provinces'),
    ])
      .then(([catalog, provinceList]) => {
        if (!active) return;
        setListings(catalog.data);
        setProvinces(provinceList);
        setProvinceId(provinceList[0]?.id ?? '');
        setSelected(catalog.data.slice(0, 2).map((listing) => listing.id));
        setState('ready');
      })
      .catch(() => {
        if (!active) return;
        setError('Không thể tải danh sách xe. Vui lòng thử lại.');
        setState('error');
      });
    return () => {
      active = false;
    };
  }, []);

  function toggle(id: string): void {
    setResult(null);
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= COMPARISON_RULES.MAX_VEHICLES) return current;
      return [...current, id];
    });
  }

  async function compare(): Promise<void> {
    if (!provinceId || selected.length < COMPARISON_RULES.MIN_VEHICLES) return;
    setComparing(true);
    setError('');
    try {
      const query = new URLSearchParams();
      for (const id of selected) query.append('listingIds', id);
      query.set('provinceId', provinceId);
      setResult(await apiGet<ComparisonResultDto>(`/comparisons?${query.toString()}`));
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.code === 'LISTING_NOT_PUBLIC'
          ? 'Chỉ có thể so sánh xe đang bán hoặc đã giữ chỗ.'
          : 'Không thể so sánh các xe đã chọn. Vui lòng thử lại.',
      );
    } finally {
      setComparing(false);
    }
  }

  if (state === 'loading') {
    return (
      <div className="min-h-dvh bg-canvas">
        <AppHeader />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="h-64 animate-pulse rounded-2xl bg-subtle" aria-hidden="true" />
        </main>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="min-h-dvh bg-canvas">
        <AppHeader />
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-4" aria-label="Quay lại">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-primary-600 dark:hover:text-primary-300"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Về trang mua xe
          </Link>
        </nav>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600 dark:text-sky-300">
              So sánh xe
            </p>
            <h1 className="mt-1 text-2xl font-bold text-ink">Chọn 2–3 xe để so sánh</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Thông số và chi phí lăn bánh được tính với cùng một tỉnh/thành phố.
            </p>
          </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="text-xs font-semibold text-ink-secondary" htmlFor="compare-province">
            Tỉnh đăng ký
          </label>
          <select
            id="compare-province"
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
            value={provinceId}
            onChange={(event) => {
              setProvinceId(event.target.value);
              setResult(null);
            }}
          >
            {provinces.map((province) => (
              <option key={province.id} value={province.id}>
                {province.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void compare()}
            disabled={comparing || selected.length < COMPARISON_RULES.MIN_VEHICLES}
            className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {comparing ? 'Đang so sánh…' : `So sánh ${selected.length} xe`}
          </button>
        </div>
      </header>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      <section className="mt-6" aria-label="Chọn xe">
        {listings.length === 0 ? (
          <p className="rounded-xl border border-line bg-surface p-6 text-sm text-ink-secondary">
            Chưa có xe nào đang bán để so sánh.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {listings.map((listing) => {
              const active = selected.includes(listing.id);
              return (
                <li key={listing.id}>
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(listing.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-primary-600 dark:border-primary-500 bg-primary-50'
                        : 'border-line bg-surface hover:border-line-strong'
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {listing.title}
                      </span>
                      <span className="tabular block text-xs text-ink-secondary">
                        {formatVndExact(listing.askingPrice)}
                      </span>
                    </span>
                    <span className="shrink-0">
                      <StatusBadge tone={listing.status === 'RESERVED' ? 'reserved' : 'available'}>
                        {active ? 'Đã chọn' : 'Chọn'}
                      </StatusBadge>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {result && (
        <section className="mt-8" aria-label="Kết quả so sánh">
          <h2 className="text-lg font-bold text-ink">Kết quả so sánh</h2>
          <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-surface">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="bg-subtle text-left text-xs uppercase tracking-wide text-ink-secondary">
                  <th className="p-3 font-semibold">Tiêu chí</th>
                  {result.vehicles.map((vehicle) => (
                    <th key={vehicle.listingId} className="p-3 font-semibold">
                      {vehicle.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                <tr>
                  <th className="p-3 text-left font-medium text-ink-secondary">Giá bán</th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="tabular p-3 font-bold text-primary-600 dark:text-primary-300">
                      {formatVndExact(vehicle.askingPrice)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-3 text-left font-medium text-ink-secondary">Năm sản xuất</th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="tabular p-3 text-ink">
                      {vehicle.specs.year}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-3 text-left font-medium text-ink-secondary">Số km</th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="tabular p-3 text-ink">
                      {formatOdo(vehicle.specs.odoKm)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-3 text-left font-medium text-ink-secondary">Hộp số</th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="p-3 text-ink">
                      {TRANSMISSION_LABELS[vehicle.specs.transmission]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <th className="p-3 text-left font-medium text-ink-secondary">Nhiên liệu</th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="p-3 text-ink">
                      {FUEL_LABELS[vehicle.specs.fuelType]}
                    </td>
                  ))}
                </tr>
                <tr className="bg-primary-50">
                  <th className="p-3 text-left font-semibold text-primary-600 dark:text-primary-300">
                    Chi phí lăn bánh ước tính
                  </th>
                  {result.vehicles.map((vehicle) => (
                    <td key={vehicle.listingId} className="tabular p-3 font-extrabold text-primary-600 dark:text-primary-300">
                      {formatVndExact(vehicle.onRoadEstimate.total)}
                      {vehicle.onRoadEstimate.fallbackApplied ? ' (ước tính)' : ''}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink-muted">{result.disclaimer}</p>
        </section>
      )}
      </main>
    </div>
  );
}
