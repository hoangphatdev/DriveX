import {
  AlertTriangle,
  CalendarDays,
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
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, Navigate } from 'react-router';
import type {
  AppointmentDto,
  AppointmentStatus,
  KycStatusDto,
  ListingFunnelMetricsDto,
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

const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  DECLINED: 'Đã từ chối',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

const APPOINTMENT_STATUS_TONES: Record<
  AppointmentStatus,
  'available' | 'reserved' | 'sold' | 'neutral'
> = {
  PENDING: 'reserved',
  CONFIRMED: 'available',
  DECLINED: 'sold',
  COMPLETED: 'available',
  CANCELLED: 'neutral',
};

const SLOT_LABELS: Record<AppointmentDto['timeSlot'], string> = {
  SLOT_09_00_10_30: '09:00 – 10:30',
  SLOT_14_00_15_30: '14:00 – 15:30',
  SLOT_16_00_17_30: '16:00 – 17:30',
};

export function SellerDashboardPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();

  const [summary, setSummary] = useState<SellerSummaryDto | null>(null);
  const [listings, setListings] = useState<SellerListingDto[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [tab, setTab] = useState<'inventory' | 'appointments' | 'analytics'>('inventory');
  const [metrics, setMetrics] = useState<ListingFunnelMetricsDto[]>([]);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [soldTarget, setSoldTarget] = useState<SellerListingDto | null>(null);
  const [apptBusyId, setApptBusyId] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<AppointmentDto | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declineError, setDeclineError] = useState<string | null>(null);
  const [kyc, setKyc] = useState<KycStatusDto | null>(null);
  const [kycBusy, setKycBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const statusQuery = filter === 'ALL' ? '' : `&status=${filter}`;
      const [summaryData, page, appointmentPage] = await Promise.all([
        apiGet<SellerSummaryDto>('/seller/summary'),
        apiGetPaginated<SellerListingDto>(`/seller/listings?page=1&limit=50${statusQuery}`),
        apiGetPaginated<AppointmentDto>('/seller/appointments?page=1&limit=50'),
      ]);
      setSummary(summaryData);
      setListings(page.data);
      setAppointments(appointmentPage.data);
      const metricRows = await Promise.all(
        page.data.map((listing) =>
          apiGet<ListingFunnelMetricsDto>(`/seller/listings/${listing.id}/metrics`).catch(() => null),
        ),
      );
      setMetrics(metricRows.filter((row): row is ListingFunnelMetricsDto => row !== null));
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

  useEffect(() => {
    if (user?.role !== 'DEALER') return;
    let active = true;
    apiGet<KycStatusDto>('/seller/kyc')
      .then((result) => {
        if (active) setKyc(result);
      })
      .catch(() => {
        if (active) setKyc(null);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function submitKyc(): Promise<void> {
    setKycBusy(true);
    try {
      setKyc(await apiPost<KycStatusDto>('/seller/kyc/submit'));
    } finally {
      setKycBusy(false);
    }
  }

  if (authLoading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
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
            <CircleAlert className="mx-auto size-8 text-accent-600 dark:text-sky-300" aria-hidden="true" />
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

  async function runAppointmentAction(
    appointment: AppointmentDto,
    action: 'confirm' | 'complete',
  ): Promise<void> {
    setApptBusyId(appointment.id);
    setError(null);

    try {
      await apiPost(`/appointments/${appointment.id}/${action}`);
      await load();
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setApptBusyId(null);
    }
  }

  async function submitDecline(): Promise<void> {
    if (!declineTarget) {
      return;
    }

    if (!declineReason.trim()) {
      setDeclineError('Vui lòng nhập lý do từ chối lịch hẹn.');
      return;
    }

    setApptBusyId(declineTarget.id);
    setDeclineError(null);

    try {
      await apiPost(`/appointments/${declineTarget.id}/decline`, {
        reason: declineReason.trim(),
      });
      setDeclineTarget(null);
      setDeclineReason('');
      await load();
    } catch (cause) {
      setError(toMessage(cause));
      setDeclineError(toMessage(cause));
    } finally {
      setApptBusyId(null);
    }
  }

  const kpis = [
    { label: 'Tổng tin đăng', value: summary?.total ?? 0, tone: 'text-ink' },
    { label: 'Đang bán', value: summary?.available ?? 0, tone: 'text-emerald-700 dark:text-emerald-300' },
    { label: 'Đã giữ chỗ', value: summary?.reserved ?? 0, tone: 'text-amber-700 dark:text-amber-300' },
    { label: 'Chờ duyệt', value: summary?.pendingApproval ?? 0, tone: 'text-sky-700 dark:text-sky-300' },
    { label: 'Đã bán', value: summary?.sold ?? 0, tone: 'text-ink-secondary' },
    {
      label: 'Lịch hẹn chờ',
      value: summary?.pendingAppointments ?? 0,
      tone: 'text-primary-700 dark:text-primary-200',
    },
  ];

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-300">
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

        {user.role === 'DEALER' && kyc && (
          <section aria-label="Trạng thái KYC" className="mt-6 flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-secondary">
              <strong className="text-ink">Xác minh đại lý (KYC):</strong>{' '}
              {kyc.kycStatus === 'VERIFIED'
                ? 'Đã xác minh — đủ điều kiện nhận đặt cọc.'
                : kyc.kycStatus === 'PENDING'
                  ? 'Đang chờ duyệt.'
                  : kyc.kycStatus === 'REJECTED'
                    ? `Bị từ chối${kyc.decisionReason ? `: ${kyc.decisionReason}` : ''}. Vui lòng gửi lại hồ sơ.`
                    : 'Chưa gửi hồ sơ — chưa thể nhận đặt cọc.'}
            </p>
            {(kyc.kycStatus === 'NOT_SUBMITTED' || kyc.kycStatus === 'REJECTED') && (
              <button
                type="button"
                disabled={kycBusy}
                onClick={() => void submitKyc()}
                className="shrink-0 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {kycBusy ? 'Đang gửi...' : 'Gửi hồ sơ KYC'}
              </button>
            )}
          </section>
        )}

        <section className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-line bg-surface p-4 shadow-sm">
              <p className="text-xs font-medium text-ink-muted">{kpi.label}</p>
              <p className={`tabular mt-1 text-2xl font-extrabold ${kpi.tone}`}>{kpi.value}</p>
            </div>
          ))}
        </section>

        <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Kênh người bán">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'inventory'}
            onClick={() => setTab('inventory')}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === 'inventory'
                ? 'bg-primary-600 text-white'
                : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
            }`}
          >
            Tin đăng của tôi
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'appointments'}
            onClick={() => setTab('appointments')}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === 'appointments'
                ? 'bg-primary-600 text-white'
                : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
            }`}
          >
            Lịch hẹn đến ({appointments.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'analytics'}
            onClick={() => setTab('analytics')}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === 'analytics'
                ? 'bg-primary-600 text-white'
                : 'border border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
            }`}
          >
            Hiệu quả tin đăng
          </button>
        </div>

        {tab === 'inventory' && (
        <section className="mt-6">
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
              <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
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
                            <CarFront className="size-8 text-primary-600/40 dark:text-primary-300/40" aria-hidden="true" />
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
                          <p className="tabular mt-1.5 text-sm font-bold text-primary-600 dark:text-primary-300">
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
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 transition hover:bg-amber-100 dark:hover:bg-amber-500/20 disabled:opacity-60"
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
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-60"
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
                          <strong>Lý do từ chối / kết quả xử lý báo cáo:</strong>{' '}
                          {listing.rejectionReason}
                        </span>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
        )}

        {tab === 'analytics' && (
          <section className="mt-6 rounded-2xl border border-line bg-surface p-5" aria-label="Hiệu quả tin đăng">
            <h2 className="text-base font-bold text-ink">Lượt xem → đặt lịch → đặt cọc</h2>
            <p className="mt-1 text-xs text-ink-secondary">Số liệu tổng hợp theo tin đăng của bạn, không hiển thị thông tin cá nhân người xem.</p>
            {metrics.length === 0 ? (
              <p className="mt-3 text-sm text-ink-secondary">Chưa có dữ liệu hiệu quả.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-ink-secondary">
                      <th className="py-2 pr-3 font-semibold">Xe</th>
                      <th className="py-2 pr-3 font-semibold">Lượt xem</th>
                      <th className="py-2 pr-3 font-semibold">Đặt lịch</th>
                      <th className="py-2 pr-3 font-semibold">Đặt cọc (HELD)</th>
                      <th className="py-2 pr-3 font-semibold">Đã giải ngân</th>
                      <th className="py-2 font-semibold">Tỷ lệ cọc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {metrics.map((metric) => {
                      const listing = listings.find((item) => item.id === metric.listingId);
                      return (
                        <tr key={metric.listingId}>
                          <td className="py-2 pr-3 font-medium text-ink">{listing?.title ?? metric.listingId.slice(0, 8)}</td>
                          <td className="tabular py-2 pr-3">{metric.views}</td>
                          <td className="tabular py-2 pr-3">{metric.bookings}</td>
                          <td className="tabular py-2 pr-3">{metric.depositsHeld}</td>
                          <td className="tabular py-2 pr-3">{metric.depositsReleased}</td>
                          <td className="tabular py-2">{(metric.depositConversion * 100).toFixed(1)}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === 'appointments' && (
          <section className="mt-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-ink">Lịch hẹn đến</h2>
                <p className="mt-1 text-sm text-ink-secondary">
                  Yêu cầu xem xe từ người mua trên các tin đăng của bạn.
                </p>
              </div>
              <p className="text-xs text-ink-muted">
                {loading ? 'Đang tải…' : `${appointments.length} lịch hẹn`}
              </p>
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
                <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
                <CalendarDays className="mx-auto size-8 text-ink-muted" aria-hidden="true" />
                <p className="mt-2 text-sm text-ink-secondary">
                  Chưa có lịch hẹn nào từ người mua.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {appointments.map((appointment) => {
                  const busy = apptBusyId === appointment.id;
                  return (
                    <article
                      key={appointment.id}
                      className="rounded-2xl border border-line bg-surface p-4 shadow-sm sm:p-5"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                        <div className="flex min-w-0 flex-1 items-start gap-4">
                          <div className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-subtle">
                            {appointment.listing.primaryImageUrl ? (
                              <img
                                src={appointment.listing.primaryImageUrl}
                                alt={appointment.listing.title}
                                className="size-full object-cover"
                              />
                            ) : (
                              <CarFront
                                className="size-8 text-primary-600/40 dark:text-primary-300/40"
                                aria-hidden="true"
                              />
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/listings/${appointment.listingId}`}
                                className="truncate text-base font-bold text-ink hover:text-primary-600 dark:hover:text-primary-300"
                              >
                                {appointment.listing.title}
                              </Link>
                              <StatusBadge
                                tone={APPOINTMENT_STATUS_TONES[appointment.status]}
                              >
                                {APPOINTMENT_STATUS_LABELS[appointment.status]}
                              </StatusBadge>
                            </div>
                            <p className="tabular mt-1 text-xs font-semibold text-ink-secondary">
                              {appointment.scheduledDate} ·{' '}
                              {SLOT_LABELS[appointment.timeSlot]}
                            </p>
                            <p className="mt-1 text-xs text-ink-secondary">
                              Người mua: <strong>{appointment.buyerName}</strong>
                              {appointment.buyerPhone && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <a
                                    href={`tel:${appointment.buyerPhone}`}
                                    className="font-semibold text-primary-600 dark:text-primary-300 hover:underline"
                                  >
                                    {appointment.buyerPhone}
                                  </a>
                                </>
                              )}
                            </p>
                            {appointment.note && (
                              <p className="mt-1 text-xs text-ink-muted">
                                Ghi chú: {appointment.note}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {appointment.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void runAppointmentAction(appointment, 'confirm')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                Xác nhận
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setDeclineTarget(appointment);
                                  setDeclineReason('');
                                  setDeclineError(null);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 transition hover:bg-rose-100 disabled:opacity-60"
                              >
                                <XCircle className="size-3.5" aria-hidden="true" />
                                Từ chối
                              </button>
                            </>
                          )}
                          {appointment.status === 'CONFIRMED' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void runAppointmentAction(appointment, 'complete')}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                              Đánh dấu hoàn thành
                            </button>
                          )}
                        </div>
                      </div>

                      {appointment.declineReason && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                          <span>
                            <strong>Lý do từ chối:</strong> {appointment.declineReason}
                          </span>
                        </div>
                      )}
                      {appointment.cancellationReason && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                          <span>
                            <strong>Lý do hủy:</strong> {appointment.cancellationReason}
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {soldTarget && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 px-4"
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
              <span className="grid size-10 place-items-center rounded-xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300">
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
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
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

      {declineTarget && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 px-4"
          role="presentation"
          onClick={() => setDeclineTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Từ chối lịch hẹn"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-ink">Từ chối lịch hẹn xem xe</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              {declineTarget.listing.title} · {declineTarget.buyerName} ·{' '}
              {declineTarget.scheduledDate}
            </p>

            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                void submitDecline();
              }}
            >
              <label className="block text-xs font-semibold text-ink-secondary">
                Lý do từ chối (bắt buộc) *
                <textarea
                  rows={3}
                  value={declineReason}
                  onChange={(event) => setDeclineReason(event.target.value)}
                  placeholder="VD: Xe đang bảo dưỡng định kỳ vào khung giờ này..."
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                />
              </label>

              {declineError && (
                <p role="alert" className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                  {declineError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDeclineTarget(null)}
                  className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink-secondary"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={apptBusyId === declineTarget.id}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {apptBusyId === declineTarget.id && (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  Xác nhận từ chối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
