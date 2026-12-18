import type { AdminSummaryDto, ListingDetailDto, ListingStatus } from '@drivex/shared';
import { CheckCircle2, Eye, Loader2, Settings, ShieldAlert, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const STATUS_TABS: Array<{ value: ListingStatus | 'ALL'; label: string }> = [
  { value: 'PENDING_APPROVAL', label: 'Chờ duyệt' },
  { value: 'AVAILABLE', label: 'Đang bán' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'RESERVED', label: 'Đã giữ chỗ' },
  { value: 'SOLD', label: 'Đã bán' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'ALL', label: 'Tất cả' },
];

const ALL_STATUSES: ListingStatus[] = [
  'PENDING_APPROVAL',
  'AVAILABLE',
  'REJECTED',
  'RESERVED',
  'SOLD',
  'DRAFT',
];

export function AdminModerationPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [status, setStatus] = useState<ListingStatus | 'ALL'>('PENDING_APPROVAL');
  const [summary, setSummary] = useState<AdminSummaryDto | null>(null);
  const [listings, setListings] = useState<ListingDetailDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<ListingDetailDto | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [inspectData, setInspectData] = useState<ListingDetailDto | null>(null);
  const [inspectLoadingId, setInspectLoadingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const sumRes = await apiGet<AdminSummaryDto>('/admin/summary');
      setSummary(sumRes);

      if (status === 'ALL') {
        const pages = await Promise.all(
          ALL_STATUSES.map((singleStatus) =>
            apiGetPaginated<ListingDetailDto>(
              `/admin/listings?status=${singleStatus}&page=1&limit=50`,
            ),
          ),
        );
        const byId = new Map<string, ListingDetailDto>();
        for (const page of pages) {
          for (const item of page.data) {
            byId.set(item.id, item);
          }
        }
        setListings([...byId.values()]);
      } else {
        const listRes = await apiGetPaginated<ListingDetailDto>(
          `/admin/listings?status=${status}&page=1&limit=50`,
        );
        setListings(listRes.data);
      }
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
      setInspectData(null);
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
      setInspectData(null);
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

  async function handleInspect(item: ListingDetailDto): Promise<void> {
    setInspectData(item);
    setInspectLoadingId(item.id);
    setError(null);

    try {
      const detail = await apiGet<ListingDetailDto>(`/admin/listings/${item.id}`);
      setInspectData(detail);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải chi tiết kiểm duyệt.');
    } finally {
      setInspectLoadingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300">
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
              <p className="tabular mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-300">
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
          <Link
            to="/admin/reports"
            className="rounded-xl border border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-700 dark:text-amber-300 transition hover:bg-amber-100 dark:hover:bg-amber-500/20"
          >
            Báo cáo
          </Link>
          <Link
            to="/admin/kyc-escrow"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
          >
            KYC & ký quỹ
          </Link>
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
          <div className="mt-6 rounded-2xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-6 text-center">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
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
                    <Link to={`/listings/${item.id}`} className="hover:text-primary-600 dark:hover:text-primary-300">
                      {item.title}
                    </Link>
                  </h2>
                  <p className="tabular text-sm font-bold text-primary-600 dark:text-primary-300">
                    {formatVndExact(item.askingPrice)} · {item.manufacturingYear} ·{' '}
                    {formatOdo(item.mileageOdo)} · {item.photoCount} ảnh
                  </p>
                  {item.moderation?.rejectionReason && (
                    <p className="text-xs text-rose-700 dark:text-rose-300">
                      Lý do từ chối: {item.moderation.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={inspectLoadingId === item.id}
                    onClick={() => void handleInspect(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink"
                  >
                    {inspectLoadingId === item.id ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                    Kiểm tra
                  </button>
                  {item.status === 'PENDING_APPROVAL' && (
                    <>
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/40 px-4 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <XCircle className="size-4" aria-hidden="true" />
                        Từ chối
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {inspectData && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/60"
          role="presentation"
          onClick={() => setInspectData(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết kiểm duyệt"
            className="h-full w-full max-w-xl overflow-y-auto bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-600 dark:text-primary-300">
                  Kiểm tra tin đăng
                </p>
                <h2 className="mt-1 text-lg font-bold text-ink">{inspectData.title}</h2>
                <p className="mt-1 text-xs text-ink-secondary">
                  {inspectData.seller.name} (
                  {inspectData.seller.sellerType === 'DEALERSHIP'
                    ? 'Đại lý / Showroom'
                    : 'Người bán cá nhân'}
                  )
                  {inspectData.seller.province ? ` · ${inspectData.seller.province}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectData(null)}
                className="rounded-lg p-1.5 text-ink-muted transition hover:bg-subtle hover:text-ink"
                aria-label="Đóng"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <StatusBadge tone="neutral">{inspectData.status}</StatusBadge>
              <span className="tabular text-sm font-bold text-primary-600 dark:text-primary-300">
                {formatVndExact(inspectData.askingPrice)}
              </span>
              {inspectLoadingId === inspectData.id && (
                <Loader2 className="size-4 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
              )}
            </div>

            {inspectData.images.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {inspectData.images.map((image) => (
                  <img
                    key={image.id}
                    src={image.url}
                    alt={inspectData.title}
                    className="aspect-video w-full rounded-lg object-cover"
                  />
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-lg bg-subtle px-3 py-2 text-xs text-ink-secondary">
                Tin chưa có ảnh.
              </p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-ink-muted">Hãng / Dòng xe</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {inspectData.make.name} {inspectData.model.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Kiểu dáng</dt>
                <dd className="mt-0.5 font-semibold text-ink">{inspectData.bodyType.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Năm sản xuất</dt>
                <dd className="tabular mt-0.5 font-semibold text-ink">
                  {inspectData.manufacturingYear}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">ODO</dt>
                <dd className="tabular mt-0.5 font-semibold text-ink">
                  {formatOdo(inspectData.mileageOdo)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Hộp số / Nhiên liệu</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {inspectData.transmission} · {inspectData.fuelType}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Tỉnh / Thành</dt>
                <dd className="mt-0.5 font-semibold text-ink">{inspectData.province.name}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Màu ngoại thất</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {inspectData.exteriorColor ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-ink-muted">Xuất xứ</dt>
                <dd className="mt-0.5 font-semibold text-ink">{inspectData.origin ?? '—'}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs font-medium text-ink-muted">
                  Giấy tờ / Đăng kiểm & Pháp lý
                </dt>
                <dd className="mt-0.5 font-semibold text-ink">{inspectData.legalStatus}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs font-medium text-ink-muted">Mô tả của người bán</dt>
                <dd className="mt-0.5 text-ink-secondary">
                  {inspectData.description ?? '—'}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-xs font-medium text-ink-muted">Người bán</dt>
                <dd className="mt-0.5 font-semibold text-ink">
                  {inspectData.seller.name}
                  {inspectData.seller.phone ? ` · ${inspectData.seller.phone}` : ''}
                  {inspectData.seller.showroomAddress
                    ? ` · ${inspectData.seller.showroomAddress}`
                    : ''}
                </dd>
              </div>
            </dl>

            {inspectData.moderation?.rejectionReason && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <strong>Lý do từ chối trước đó:</strong>{' '}
                {inspectData.moderation.rejectionReason}
              </div>
            )}

            {inspectData.status === 'PENDING_APPROVAL' && (
              <div className="mt-6 flex gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={busyId === inspectData.id}
                  onClick={() => void handleApprove(inspectData.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Duyệt tin
                </button>
                <button
                  type="button"
                  disabled={busyId === inspectData.id}
                  onClick={() => {
                    setRejectTarget(inspectData);
                    setRejectReason('');
                    setRejectError(null);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  Từ chối với lý do
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {rejectTarget && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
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
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{rejectError}</p>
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
