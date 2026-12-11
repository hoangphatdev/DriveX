import {
  AlertTriangle,
  CarFront,
  CheckCircle2,
  CircleAlert,
  Edit3,
  Loader2,
  PlusCircle,
  RotateCcw,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, Navigate } from 'react-router';
import type {
  ListingStatus,
  SellerListingDto,
  SellerSummaryDto,
} from '@drivex/shared';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ApiError, apiGet, apiGetPaginated, apiPost } from '../../lib/api-client';
import { formatOdo, formatVndCompact, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';
import {
  LISTING_STATUS_LABELS,
  LISTING_STATUS_TONES,
  SELLER_STATUS_FILTERS,
} from './listing-status';

type StatusFilter = ListingStatus | 'ALL';

function isSellerRole(role: string | undefined): boolean {
  return role === 'INDIVIDUAL_SELLER' || role === 'DEALER';
}

function toMessage(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : 'Không thể kết nối máy chủ.';
}

export function SellerDashboardPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();

  const [summary, setSummary] = useState<SellerSummaryDto | null>(null);
  const [listings, setListings] = useState<SellerListingDto[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [soldTarget, setSoldTarget] = useState<SellerListingDto | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const statusQuery = filter === 'ALL' ? '' : `&status=${filter}`;
      const [summaryData, page] = await Promise.all([
        apiGet<SellerSummaryDto>('/seller/summary'),
        apiGetPaginated<SellerListingDto>(`/seller/listings?page=1&limit=50${statusQuery}`),
      ]);
      setSummary(summaryData);
      setListings(page.data);
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    if (user && isSellerRole(user.role)) {
      void load();
    }
  }, [user, load]);

  if (authLoading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <Loader2 className="size-6 animate-spin text-primary-600" aria-label="Đang tải" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isSellerRole(user.role)) {
    return (
      <div className="min-h-dvh bg-canvas">
        <AppHeader />
        <main className="mx-auto w-full max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
            <CircleAlert className="mx-auto size-8 text-accent-600" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-bold text-ink">Khu vực dành cho người bán</h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Tài khoản của bạn không có quyền truy cập kênh người bán.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Về trang chủ
            </Link>
          </div>
        </main>
      </div>
    );
  }

  async function runAction(listing: SellerListingDto, action: string, body?: unknown): Promise<void> {
    setActionId(listing.id);
    setError(null);

    try {
      await apiPost(`/listings/${listing.id}/${action}`, body);
      await load();
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setActionId(null);
    }
  }

  const kpis = [
    { label: 'Tổng tin đăng', value: summary?.total ?? 0, tone: 'text-ink' },
    { label: 'Đang bán', value: summary?.available ?? 0, tone: 'text-emerald-700' },
    { label: 'Đã giữ chỗ', value: summary?.reserved ?? 0, tone: 'text-amber-700' },
    { label: 'Chờ duyệt', value: summary?.pendingApproval ?? 0, tone: 'text-sky-700' },
    { label: 'Đã bán', value: summary?.sold ?? 0, tone: 'text-ink-secondary' },
    {
      label: 'Lịch hẹn chờ',
      value: summary?.pendingAppointments ?? 0,
      tone: 'text-primary-700',
    },
  ];

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600">
              Kênh người bán · SCR-06
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">Quản lý tin đăng</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              {user.sellerProfile?.showroomName ?? user.fullName} ·{' '}
              {user.sellerProfile?.sellerType === 'DEALERSHIP'
                ? 'Đại lý / Showroom'
                : 'Người bán cá nhân'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/sellers/${user.id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink"
            >
              <Store className="size-4" aria-hidden="true" />
              Cửa hàng công khai
            </Link>
            <Link
              to="/seller/listings/new"
              className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
            >
              <PlusCircle className="size-4" aria-hidden="true" />
              Đăng xe mới
            </Link>
          </div>
        </header>

        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-ink-muted">{kpi.label}</p>
              <p className={`tabular mt-1 text-2xl font-extrabold ${kpi.tone}`}>{kpi.value}</p>
            </div>
          ))}
        </section>

        <section className="mt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-ink">Xe của tôi</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Tin mới gửi duyệt sẽ hiển thị công khai sau khi Admin phê duyệt.
              </p>
            </div>
            <p className="text-xs text-ink-muted">
              {loading ? 'Đang tải…' : `${listings.length} tin trong bộ lọc`}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {SELLER_STATUS_FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filter === option.value
                    ? 'bg-primary-600 text-white'
                    : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          {loading ? (
            <div className="mt-6 grid place-items-center rounded-2xl border border-line bg-surface py-16">
              <Loader2 className="size-6 animate-spin text-primary-600" aria-label="Đang tải" />
            </div>
          ) : listings.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
              <CarFront className="mx-auto size-8 text-ink-muted" aria-hidden="true" />
              <p className="mt-2 text-sm text-ink-secondary">Chưa có tin đăng trong bộ lọc này.</p>
              <Link
                to="/seller/listings/new"
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                <PlusCircle className="size-4" aria-hidden="true" />
                Đăng xe đầu tiên
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {listings.map((listing) => {
                const primary =
                  listing.images.find((image) => image.isPrimary) ?? listing.images[0] ?? null;
                const busy = actionId === listing.id;
                const editable =
                  listing.status !== 'PENDING_APPROVAL' && listing.status !== 'SOLD';

                return (
                  <article
                    key={listing.id}
                    className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-subtle">
                          {primary ? (
                            <img
                              src={primary.url}
                              alt={listing.title}
                              className="size-full object-cover"
                            />
                          ) : (
                            <CarFront className="size-8 text-primary-600/40" aria-hidden="true" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-base font-bold text-ink">
                              {listing.title}
                            </h3>
                            <StatusBadge tone={LISTING_STATUS_TONES[listing.status]}>
                              {LISTING_STATUS_LABELS[listing.status]}
                            </StatusBadge>
                          </div>
                          <p className="mt-1 text-xs text-ink-secondary">
                            {listing.make.name} {listing.model.name} · {listing.bodyType.name} ·{' '}
                            {listing.manufacturingYear} · {formatOdo(listing.mileageOdo)}
                          </p>
                          <p className="tabular mt-1.5 text-sm font-bold text-primary-600">
                            {formatVndCompact(listing.askingPrice)}
                            <span className="ml-2 font-normal text-ink-muted">
                              {formatVndExact(listing.askingPrice)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {editable && (
                          <Link
                            to={`/seller/listings/${listing.id}/edit`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink"
                          >
                            <Edit3 className="size-3.5" aria-hidden="true" />
                            Sửa
                          </Link>
                        )}

                        {listing.status === 'AVAILABLE' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void runAction(listing, 'reserve')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                          >
                            <Truck className="size-3.5" aria-hidden="true" />
                            Giữ chỗ
                          </button>
                        )}

                        {listing.status === 'RESERVED' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void runAction(listing, 'unreserve')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-secondary transition hover:bg-subtle disabled:opacity-60"
                          >
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                            Bỏ giữ chỗ
                          </button>
                        )}

                        {(listing.status === 'AVAILABLE' || listing.status === 'RESERVED') && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setSoldTarget(listing)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-xs font-semibold text-white transition hover:bg-ink/90 disabled:opacity-60"
                          >
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            Đã bán
                          </button>
                        )}
                      </div>
                    </div>

                    {listing.status === 'REJECTED' && listing.rejectionReason && (
                      <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        <span>
                          <strong>Lý do từ chối:</strong> {listing.rejectionReason}
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {soldTarget && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-ink/40 px-4"
          role="presentation"
          onClick={() => setSoldTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sold-title"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <AlertTriangle className="size-5" aria-hidden="true" />
              </span>
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                className="rounded-lg p-1.5 text-ink-muted transition hover:bg-subtle hover:text-ink"
                aria-label="Đóng"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <h2 id="sold-title" className="mt-3 text-lg font-bold text-ink">
              Xác nhận đã bán xe?
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-secondary">
              Xe sẽ bị khóa chỉnh sửa, biến mất khỏi tìm kiếm công khai và toàn bộ lịch hẹn
              đang chờ sẽ tự động hủy với lý do “Vehicle has been sold”.
            </p>
            <p className="mt-2 text-sm font-semibold text-ink">{soldTarget.title}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSoldTarget(null)}
                className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink-secondary"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={actionId === soldTarget.id}
                onClick={() => {
                  const target = soldTarget;
                  setSoldTarget(null);
                  void runAction(target, 'sold', { confirm: true });
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                {actionId === soldTarget.id && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                Xác nhận đã bán
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
