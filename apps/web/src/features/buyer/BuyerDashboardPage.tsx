import type { WishlistItemDto } from '@drivex/shared';
import { Heart, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiDelete, apiGetPaginated, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndCompact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const STATUS_LABELS: Record<WishlistItemDto['status'], string> = {
  DRAFT: 'Bản nháp',
  PENDING_APPROVAL: 'Chờ duyệt',
  AVAILABLE: 'Đang bán',
  RESERVED: 'Đã giữ chỗ',
  SOLD: 'Đã bán',
  REJECTED: 'Bị từ chối',
};

const STATUS_TONES = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'neutral',
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  SOLD: 'sold',
  REJECTED: 'neutral',
} as const;

export function BuyerDashboardPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<WishlistItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadWishlist = useCallback(async () => {
    if (user?.role !== 'BUYER') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await apiGetPaginated<WishlistItemDto>('/wishlist?page=1&limit=50');
      setItems(response.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể tải danh sách xe đã lưu.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void loadWishlist();
    }
  }, [authLoading, loadWishlist]);

  async function handleRemove(listingId: string): Promise<void> {
    setBusyId(listingId);
    try {
      await apiDelete(`/wishlist/${listingId}`);
      setItems((prev) => prev.filter((item) => item.id !== listingId));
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
            <h1 className="mt-1 text-2xl font-extrabold text-ink">Xe đã lưu</h1>
          </div>
          <Link
            to="/"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
          >
            Khám phá thêm xe
          </Link>
        </div>

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'BUYER' ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center">
            <p className="text-sm font-semibold text-ink">
              Vui lòng đăng nhập bằng tài khoản Người mua để xem danh sách xe đã lưu.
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
              onClick={() => void loadWishlist()}
              className="mt-3 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        ) : items.length === 0 ? (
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
                  <StatusBadge tone={STATUS_TONES[item.status]}>
                    {STATUS_LABELS[item.status]}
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
                    onClick={() => void handleRemove(item.id)}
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
        )}
      </main>
    </div>
  );
}
