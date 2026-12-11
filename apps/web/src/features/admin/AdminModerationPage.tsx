import type { AdminSummaryDto, ListingDetailDto, ListingStatus } from '@drivex/shared';
import { CheckCircle2, Settings, ShieldAlert, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const STATUS_TABS: Array<{ value: ListingStatus; label: string }> = [
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'AVAILABLE', label: 'Đang bán' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'RESERVED', label: 'Đã giữ chỗ' },
  { value: 'SOLD', label: 'Đã bán' },
];

export function AdminModerationPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<ListingStatus>('PENDING_APPROVAL');
  const [summary, setSummary] = useState<AdminSummaryDto | null>(null);
  const [listings, setListings] = useState<ListingDetailDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<ListingDetailDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [sumRes, listRes] = await Promise.all([
        apiGet<AdminSummaryDto>('/admin/summary'),
        apiGetPaginated<ListingDetailDto>(`/admin/listings?status=${status}&page=1&limit=50`),
      ]);
      setSummary(sumRes);
      setListings(listRes.data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể tải danh sách kiểm duyệt.',
      );
    } finally {
      setLoading(false);
    }
  }, [status, user]);

  useEffect(() => {
    if (!authLoading) {
      void loadData();
    }
  }, [authLoading, loadData]);

  async function handleApprove(listingId: string): Promise<void> {
    setBusyId(listingId);
    setError(null);
    try {
      await apiPost(`/admin/listings/${listingId}/approve`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể duyệt tin đăng.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleRejectSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    setRejectError(null);
    try {
      await apiPost(`/admin/listings/${rejectTarget.id}/reject`, { reason: rejectReason });
      setRejectTarget(null);
      setRejectReason('');
      await loadData();
    } catch (err) {
      setRejectError(
        err instanceof ApiError ? err.message : 'Vui lòng nhập lý do từ chối hợp lệ.',
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600">
              Quản trị hệ thống
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-ink">Kiểm duyệt tin đăng</h1>
          </div>
          <Link
            to="/admin/master-data"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink hover:bg-subtle"
          >
            <Settings className="size-4" aria-hidden="true" />
            Danh mục & Biểu phí
          </Link>
        </div>

        {summary && (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-muted">Chờ duyệt</p>
              <p className="tabular mt-1 text-2xl font-extrabold text-amber-600">
                {summary.pendingApprovalCount}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-muted">Đang bán</p>
              <p className="tabular mt-1 text-2xl font-extrabold text-emerald-600">
                {summary.availableCount}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-muted">Bị từ chối</p>
              <p className="tabular mt-1 text-2xl font-extrabold text-rose-600">
                {summary.rejectedCount}
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs text-ink-muted">Đã bán</p>
              <p className="tabular mt-1 text-2xl font-extrabold text-ink">{summary.soldCount}</p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-2">
          {STATUS_TABS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setStatus(item.value)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                status === item.value
                  ? 'bg-primary-600 text-white'
                  : 'border border-line bg-surface text-ink-secondary hover:bg-subtle'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'ADMIN' ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center">
            <ShieldAlert className="mx-auto size-10 text-amber-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-ink">
              Khu vực này chỉ dành cho Quản trị viên (Admin).
            </p>
          </div>
        ) : error ? (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700">{error}</p>
          </div>
        ) : listings.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
            <p className="text-sm text-ink-secondary">Không có tin đăng nào ở trạng thái này.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {listings.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="neutral">{item.status}</StatusBadge>
                    <span className="text-xs text-ink-muted">
                      {item.seller.name} ({item.seller.sellerType})
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-ink">
                    <Link to={`/listings/${item.id}`} className="hover:text-primary-600">
                      {item.title}
                    </Link>
                  </h2>
                  <p className="tabular text-sm font-bold text-primary-600">
                    {formatVndExact(item.askingPrice)} · {item.manufacturingYear} ·{' '}
                    {formatOdo(item.mileageOdo)} · {item.photoCount} ảnh
                  </p>
                  {item.moderation?.rejectionReason && (
                    <p className="text-xs text-rose-700">
                      Lý do từ chối: {item.moderation.rejectionReason}
                    </p>
                  )}
                </div>

                {item.status === 'PENDING_APPROVAL' && (
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleApprove(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      Duyệt tin
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => {
                        setRejectTarget(item);
                        setRejectReason('');
                        setRejectError(null);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <XCircle className="size-4" aria-hidden="true" />
                      Từ chối
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </main>

      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Từ chối tin đăng"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-ink">Từ chối tin đăng</h2>
            <p className="mt-1 text-xs text-ink-secondary">{rejectTarget.title}</p>

            <form onSubmit={(e) => void handleRejectSubmit(e)} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-ink-secondary">
                Lý do từ chối (bắt buộc) *
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="VD: Thiếu ảnh chụp đồng hồ ODO rõ nét..."
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                />
              </label>

              {rejectError && (
                <p className="text-xs font-semibold text-rose-700">{rejectError}</p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={busyId === rejectTarget.id}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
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
