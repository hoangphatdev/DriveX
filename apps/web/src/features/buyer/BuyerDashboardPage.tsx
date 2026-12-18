import type {
  AppointmentDto,
  DepositDto,
  PriceDropAlertDto,
  PriceDropAlertListDto,
  WishlistItemDto,
} from '@drivex/shared';
import { Bell, Calendar, Heart, Trash2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiDelete, apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndCompact, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const LISTING_STATUS_LABELS: Record<WishlistItemDto['status'], string> = {
  DRAFT: 'Bản nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  AVAILABLE: 'Đang bán',
  RESERVED: 'Đã giữ chỗ',
  SOLD: 'Đã bán',
  REJECTED: 'Bị từ chối',
};

const LISTING_STATUS_TONES = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'neutral',
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  SOLD: 'sold',
  REJECTED: 'neutral',
} as const;

const APPOINTMENT_STATUS_LABELS: Record<AppointmentDto['status'], string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  DECLINED: 'Từ chối',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

const APPOINTMENT_STATUS_TONES = {
  PENDING: 'reserved',
  CONFIRMED: 'available',
  DECLINED: 'sold',
  COMPLETED: 'available',
  CANCELLED: 'neutral',
} as const;

const SLOT_LABELS: Record<AppointmentDto['timeSlot'], string> = {
  SLOT_09_00_10_30: '09:00 – 10:30',
  SLOT_14_00_15_30: '14:00 – 15:30',
  SLOT_16_00_17_30: '16:00 – 17:30',
};

export function BuyerDashboardPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<'wishlist' | 'deposits' | 'appointments'>('wishlist');
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [alerts, setAlerts] = useState<PriceDropAlertDto[]>([]);
  const [deposits, setDeposits] = useState<DepositDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (user?.role !== 'BUYER') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [wishlistRes, apptRes, alertRes, depositRes] = await Promise.all([
        apiGetPaginated<WishlistItemDto>('/wishlist?page=1&limit=50'),
        apiGetPaginated<AppointmentDto>('/appointments?page=1&limit=50'),
        apiGet<PriceDropAlertListDto>('/notifications/price-drops'),
        apiGetPaginated<DepositDto>('/deposits?page=1&limit=50'),
      ]);
      setItems(wishlistRes.data);
      setAppointments(apptRes.data);
      setAlerts(alertRes.items);
      setDeposits(depositRes.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể tải dữ liệu người mua.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void loadData();
    }
  }, [authLoading, loadData]);

  async function handleRemoveWishlist(listingId: string): Promise<void> {
    setBusyId(listingId);
    try {
      await apiDelete(`/wishlist/${listingId}`);
      setItems((prev) => prev.filter((item) => item.id !== listingId));
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAlertRead(alertId: string): Promise<void> {
    setBusyId(alertId);
    try {
      await apiPost(`/notifications/price-drops/${alertId}/read`);
      setAlerts((prev) =>
        prev.map((alert) =>
          alert.id === alertId ? { ...alert, status: 'READ', readAt: new Date().toISOString() } : alert,
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancelAppointment(appointmentId: string): Promise<void> {
    setBusyId(appointmentId);
    try {
      await apiPost(`/appointments/${appointmentId}/cancel`);
      setAppointments((prev) =>
        prev.map((item) =>
          item.id === appointmentId
            ? {
                ...item,
                status: 'CANCELLED',
                cancellationReason: 'Cancelled by Buyer',
                cancelledBy: 'BUYER',
              }
            : item,
        ),
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300">
              Không gian người mua
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-ink">
              {tab === 'wishlist' ? 'Xe đã lưu' : tab === 'deposits' ? 'Đặt cọc ký quỹ' : 'Lịch hẹn xem xe'}
            </h1>
          </div>
          <Link
            to="/"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
          >
            Khám phá thêm xe
          </Link>
        </div>

        <div className="mt-6 flex gap-2 border-b border-line pb-3">
          <button
            type="button"
            onClick={() => setTab('wishlist')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'wishlist'
                ? 'bg-primary-600 text-white'
                : 'bg-surface text-ink-secondary hover:bg-subtle'
            }`}
          >
            <Heart className="size-4" aria-hidden="true" />
            Xe đã lưu ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('appointments')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'appointments'
                ? 'bg-primary-600 text-white'
                : 'bg-surface text-ink-secondary hover:bg-subtle'
            }`}
          >
            <Calendar className="size-4" aria-hidden="true" />
            Lịch hẹn ({appointments.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('deposits')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === 'deposits'
                ? 'bg-primary-600 text-white'
                : 'bg-surface text-ink-secondary hover:bg-subtle'
            }`}
          >
            Đặt cọc ({deposits.length})
          </button>
        </div>

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'BUYER' ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center">
            <p className="text-sm font-semibold text-ink">
              Vui lòng đăng nhập bằng tài khoản Người mua để xem nội dung này.
            </p>
            <Link
              to="/auth"
              className="mt-4 inline-flex rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Đăng nhập
            </Link>
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        ) : tab === 'wishlist' ? (
          <>
            <section
              aria-label="Thông báo giảm giá"
              className="mt-6 rounded-2xl border border-line bg-surface p-5"
            >
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                <h2 className="text-base font-bold text-ink">Thông báo giảm giá</h2>
                {alerts.some((alert) => alert.status === 'UNREAD') && (
                  <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-600 dark:text-primary-300">
                    Mới
                  </span>
                )}
              </div>
              {alerts.length === 0 ? (
                <p className="mt-2 text-xs text-ink-secondary">
                  Chưa có xe yêu thích nào giảm giá.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {alerts.map((alert) => (
                    <li
                      key={alert.id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/listings/${alert.listingId}`}
                          className="truncate text-sm font-semibold text-ink hover:text-primary-600 dark:hover:text-primary-300"
                        >
                          {alert.title}
                        </Link>
                        <p className="tabular mt-1 text-xs text-ink-secondary">
                          <span className="text-ink-muted line-through">
                            {formatVndExact(alert.oldPrice)}
                          </span>{' '}
                          → <span className="font-bold text-emerald-600">{formatVndExact(alert.newPrice)}</span>
                          {alert.status === 'READ' && (
                            <span className="ml-2 text-ink-muted">Đã đọc</span>
                          )}
                        </p>
                      </div>
                      {alert.status === 'UNREAD' && (
                        <button
                          type="button"
                          disabled={busyId === alert.id}
                          onClick={() => void handleMarkAlertRead(alert.id)}
                          className="shrink-0 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-subtle disabled:opacity-50"
                        >
                          Đã đọc
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {items.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
              <Heart className="mx-auto size-10 text-ink-muted" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-bold text-ink">Bạn chưa lưu xe nào</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Nhấn biểu tượng trái tim trên các xe đang mở bán để theo dõi nhanh tại đây.
              </p>
              <Link
                to="/"
                className="mt-4 inline-flex rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
              >
                Tìm xe ngay
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1.5">
                    <StatusBadge tone={LISTING_STATUS_TONES[item.status]}>
                      {LISTING_STATUS_LABELS[item.status]}
                    </StatusBadge>
                    <h2 className="truncate text-base font-bold text-ink">
                      <Link to={`/listings/${item.id}`} className="hover:text-primary-600 dark:hover:text-primary-300">
                        {item.title}
                      </Link>
                    </h2>
                    <p className="tabular text-lg font-extrabold text-primary-600 dark:text-primary-300">
                      {formatVndCompact(item.askingPrice)}
                    </p>
                    <p className="tabular text-xs text-ink-secondary">
                      {item.manufacturingYear} · {formatOdo(item.mileageOdo)} · {item.province.name}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/listings/${item.id}`}
                      className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle"
                    >
                      Xem chi tiết
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleRemoveWishlist(item.id)}
                      aria-label={`Bỏ lưu ${item.title}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Bỏ lưu
                    </button>
                  </div>
                </article>
              ))}
            </div>
            )}
          </>
        ) : tab === 'deposits' ? (
          deposits.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
              <h2 className="text-lg font-bold text-ink">Chưa đặt cọc xe nào</h2>
              <p className="mt-1 text-sm text-ink-secondary">
                Khi đặt cọc giữ xe, trạng thái ký quỹ và kiểm định sẽ hiển thị tại đây.
              </p>
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {deposits.map((deposit) => (
                <li key={deposit.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link to={`/deposits/${deposit.id}`} className="tabular text-sm font-bold text-primary-600 dark:text-primary-300 hover:underline">
                      {formatVndExact(deposit.depositAmount)}
                    </Link>
                    <p className="tabular mt-1 text-xs text-ink-secondary">
                      {deposit.status} · hết hạn {new Date(deposit.expiresAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <Link to={`/deposits/${deposit.id}`} className="rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle">
                    Xem ký quỹ
                  </Link>
                </li>
              ))}
            </ul>
          )
        ) : appointments.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
            <Calendar className="mx-auto size-10 text-ink-muted" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ink">Chưa có lịch hẹn xem xe</h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Chọn một xe đang mở bán và nhấn &ldquo;Đặt lịch xem xe&rdquo; để hẹn lịch với người bán.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {appointments.map((appt) => {
              const canCancel = appt.status === 'PENDING' || appt.status === 'CONFIRMED';
              return (
                <article
                  key={appt.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={APPOINTMENT_STATUS_TONES[appt.status]}>
                        {APPOINTMENT_STATUS_LABELS[appt.status]}
                      </StatusBadge>
                      <span className="tabular text-xs font-semibold text-ink-secondary">
                        {appt.scheduledDate} · {SLOT_LABELS[appt.timeSlot]}
                      </span>
                    </div>
                    <h2 className="text-base font-bold text-ink">
                      <Link to={`/listings/${appt.listingId}`} className="hover:text-primary-600 dark:hover:text-primary-300">
                        {appt.listing.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Người bán: {appt.seller.name}
                      {appt.seller.phone ? ` · ${appt.seller.phone}` : ''}
                    </p>
                    {appt.declineReason && (
                      <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
                        Lý do từ chối: {appt.declineReason}
                      </p>
                    )}
                    {appt.cancellationReason && (
                      <p className="text-xs text-ink-muted">
                        Lý do hủy: {appt.cancellationReason}
                      </p>
                    )}
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={busyId === appt.id}
                      onClick={() => void handleCancelAppointment(appt.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/40 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      Hủy lịch hẹn
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
