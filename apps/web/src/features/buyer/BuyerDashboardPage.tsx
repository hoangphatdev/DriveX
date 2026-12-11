import type { AppointmentDto, WishlistItemDto } from '@drivex/shared';
import { Calendar, Heart, Trash2, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiDelete, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndCompact } from '../../lib/formatters';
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
  const [tab, setTab] = useState<'wishlist' | 'appointments'>('wishlist');
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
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
      const [wishlistRes, apptRes] = await Promise.all([
        apiGetPaginated<WishlistItemDto>('/wishlist?page=1&limit=50'),
        apiGetPaginated<AppointmentDto>('/appointments?page=1&limit=50'),
      ]);
      setItems(wishlistRes.data);
      setAppointments(apptRes.data);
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
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
              Không gian người mua
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-ink">
              {tab === 'wishlist' ? 'Xe đã lưu' : 'Lịch hẹn xem xe'}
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
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        ) : tab === 'wishlist' ? (
          items.length === 0 ? (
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
                      <Link to={`/listings/${item.id}`} className="hover:text-primary-600">
                        {item.title}
                      </Link>
                    </h2>
                    <p className="tabular text-lg font-extrabold text-primary-600">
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
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Bỏ lưu
                    </button>
                  </div>
                </article>
              ))}
            </div>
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
                      <Link to={`/listings/${appt.listingId}`} className="hover:text-primary-600">
                        {appt.listing.title}
                      </Link>
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      Người bán: {appt.seller.name}
                      {appt.seller.phone ? ` · ${appt.seller.phone}` : ''}
                    </p>
                    {appt.declineReason && (
                      <p className="text-xs font-medium text-rose-700">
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
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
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
