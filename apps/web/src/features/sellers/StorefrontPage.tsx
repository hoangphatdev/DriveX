import {
  ArrowLeft,
  Building2,
  CircleAlert,
  Loader2,
  MapPin,
  Phone,
  UserCheck,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import type { ListingCardDto, PaginationMeta, StorefrontDto } from '@drivex/shared';
import { AppHeader } from '../../components/layout/AppHeader';
import { CarCard } from '../../components/ui/CarCard';
import { ApiError, apiGet, apiGetPaginated } from '../../lib/api-client';
import { formatCount } from '../../lib/formatters';

const PAGE_SIZE = 12;

export function StorefrontPage(): ReactElement {
  const { sellerId = '' } = useParams();

  const [storefront, setStorefront] = useState<StorefrontDto | null>(null);
  const [listings, setListings] = useState<ListingCardDto[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const loadPage = useCallback(
    async (nextPage: number, append: boolean) => {
      const result = await apiGetPaginated<ListingCardDto>(
        `/sellers/${sellerId}/listings?page=${nextPage}&limit=${PAGE_SIZE}`,
      );

      setListings((current) => (append ? [...current, ...result.data] : result.data));
      setMeta(result.meta);
      setPage(nextPage);
    },
    [sellerId],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setStorefront(null);
    setListings([]);
    setMeta(null);
    setPage(1);

    Promise.all([
      apiGet<StorefrontDto>(`/sellers/${sellerId}`),
      apiGetPaginated<ListingCardDto>(
        `/sellers/${sellerId}/listings?page=1&limit=${PAGE_SIZE}`,
      ),
    ])
      .then(([storefrontData, listingPage]) => {
        if (!active) {
          return;
        }
        setStorefront(storefrontData);
        setListings(listingPage.data);
        setMeta(listingPage.meta);
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        setError(
          cause instanceof ApiError && cause.status === 404
            ? 'Không tìm thấy cửa hàng này hoặc cửa hàng đã ngừng hoạt động.'
            : cause instanceof Error
              ? cause.message
              : 'Không thể tải cửa hàng.',
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [sellerId]);

  async function handleLoadMore(): Promise<void> {
    if (!meta || page >= meta.totalPages) {
      return;
    }

    setLoadingMore(true);

    try {
      await loadPage(page + 1, true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tải thêm xe.');
    } finally {
      setLoadingMore(false);
    }
  }

  const isDealership = storefront?.sellerType === 'DEALERSHIP';

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition hover:text-primary-600 dark:hover:text-primary-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Về trang chủ
        </Link>

        {loading ? (
          <div className="grid place-items-center rounded-2xl border border-line bg-surface py-20">
            <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
          </div>
        ) : error || !storefront ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
            <p className="flex items-center gap-2 font-semibold">
              <CircleAlert className="size-5" aria-hidden="true" />
              {error ?? 'Không thể tải cửa hàng.'}
            </p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white dark:border-red-500/50 dark:bg-transparent px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Quay lại
            </Link>
          </div>
        ) : (
          <>
            <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600 dark:text-primary-300">
                    {isDealership ? (
                      <Building2 className="size-7" aria-hidden="true" />
                    ) : (
                      <UserCheck className="size-7" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight text-ink">
                        {storefront.name}
                      </h1>
                      <span className="rounded-full bg-primary-50 px-3 py-0.5 text-xs font-semibold text-primary-600 dark:text-primary-300">
                        {isDealership ? 'Đại lý / Showroom' : 'Người bán cá nhân'}
                      </span>
                    </div>
                    {storefront.bio && (
                      <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-secondary">
                        {storefront.bio}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-secondary">
                      {storefront.showroomAddress && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-accent-600 dark:text-sky-300" aria-hidden="true" />
                          {storefront.showroomAddress}
                        </span>
                      )}
                      {storefront.province && (
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-accent-600 dark:text-sky-300" aria-hidden="true" />
                          {storefront.province.name}
                        </span>
                      )}
                      <span className="tabular inline-flex items-center gap-1.5 font-semibold text-ink">
                        <Phone className="size-3.5 text-accent-600 dark:text-sky-300" aria-hidden="true" />
                        {storefront.phone}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-subtle px-5 py-3 text-center">
                  <p className="tabular text-2xl font-extrabold text-primary-600 dark:text-primary-300">
                    {formatCount(storefront.activeListingCount)}
                  </p>
                  <p className="text-xs font-medium text-ink-muted">Xe đang bán</p>
                </div>
              </div>
            </section>

            <section className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-ink">
                    Xe đang bán ({formatCount(meta?.total ?? 0)})
                  </h2>
                  <p className="mt-1 text-sm text-ink-secondary">
                    Chỉ hiển thị xe <strong>Đang bán</strong> và <strong>Đã giữ chỗ</strong> theo{' '}
                    <code className="font-mono text-xs">BR-01</code>.
                  </p>
                </div>
              </div>

              {listings.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
                  <p className="text-sm text-ink-secondary">
                    Cửa hàng hiện chưa có xe nào đang bán hoặc giữ chỗ.
                  </p>
                </div>
              ) : (
                <>
                  <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {listings.map((listing) => (
                      <CarCard key={listing.id} listing={listing} />
                    ))}
                  </div>

                  {meta && page < meta.totalPages && (
                    <div className="mt-8 flex justify-center">
                      <button
                        type="button"
                        onClick={() => void handleLoadMore()}
                        disabled={loadingMore}
                        className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-60"
                      >
                        {loadingMore && (
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                        )}
                        Xem thêm xe
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
