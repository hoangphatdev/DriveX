import type { ReportDetailDto, ReportResolutionAction, ReportSummaryDto } from '@drivex/shared';
import { ArrowLeft, CheckCircle2, Flag, Loader2, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const REASON_LABELS: Record<ReportSummaryDto['reasonCategory'], string> = {
  STALE_SOLD: 'Xe đã bán / tin cũ',
  WRONG_SPECS: 'Thông số hoặc ảnh không đúng',
  SUSPECTED_FRAUD: 'Nghi ngờ gian lận',
};

export function AdminReportsPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<ReportSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<ReportDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadReports = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const page = await apiGetPaginated<ReportSummaryDto>('/reports?status=OPEN&page=1&limit=50');
      setReports(page.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải danh sách báo cáo.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) void loadReports();
  }, [authLoading, loadReports]);

  async function openDetail(id: string): Promise<void> {
    setDetailLoading(true);
    setError(null);
    try {
      setDetail(await apiGet<ReportDetailDto>(`/reports/${id}`));
      setReason('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải chi tiết báo cáo.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function resolve(action: ReportResolutionAction): Promise<void> {
    if (!detail) return;
    if (action === 'REJECT' && !reason.trim()) {
      setError('Vui lòng nhập lý do từ chối.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/reports/${detail.id}/resolve`, {
        action,
        reason: reason.trim() || undefined,
      });
      setDetail(null);
      await loadReports();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể xử lý báo cáo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-primary-600 dark:hover:text-primary-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại Kiểm duyệt
        </Link>
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-accent-600 dark:text-sky-300">
          Quản trị
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Hàng đợi báo cáo</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Xử lý báo cáo tin cũ, sai thông số hoặc nghi ngờ gian lận trong vòng 24 giờ.
        </p>

        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Khu vực quản trị">
          <Link
            to="/admin"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
          >
            Duyệt tin đăng
          </Link>
          <span className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white">
            Báo cáo ({reports.length})
          </span>
          <Link
            to="/admin/master-data"
            className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
          >
            Dữ liệu & phí
          </Link>
        </nav>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'ADMIN' ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center">
            <ShieldAlert className="mx-auto size-10 text-amber-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-ink">
              Khu vực này chỉ dành cho Quản trị viên (Admin).
            </p>
          </div>
        ) : reports.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
            <CheckCircle2 className="mx-auto size-9 text-emerald-600" aria-hidden="true" />
            <p className="mt-2 text-sm text-ink-secondary">Không có báo cáo nào chờ xử lý.</p>
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {reports.map((report) => (
              <li
                key={report.id}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Flag className="size-4 text-amber-600" aria-hidden="true" />
                    <span className="text-sm font-bold text-ink">
                      {REASON_LABELS[report.reasonCategory]}
                    </span>
                  </div>
                  {report.note && <p className="mt-1 text-xs text-ink-secondary">{report.note}</p>}
                  <p className="tabular mt-1 text-xs text-ink-muted">
                    Chờ {report.slaHours} giờ · xe {report.listingId.slice(0, 8)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void openDetail(report.id)}
                  className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-700"
                >
                  Xử lý
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      {(detailLoading || detail) && (
        <div data-lenis-prevent className="fixed inset-0 z-40 grid place-items-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết báo cáo"
            className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Chi tiết báo cáo</h2>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setDetail(null)}
                className="rounded-lg px-2 py-1 text-ink-muted hover:bg-subtle"
              >
                ×
              </button>
            </div>
            {detailLoading || !detail ? (
              <Loader2 className="mt-6 size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
            ) : (
              <>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <dt className="text-ink-secondary">Lý do</dt>
                  <dd className="font-semibold text-ink">
                    {REASON_LABELS[detail.reasonCategory]}
                  </dd>
                  <dt className="text-ink-secondary">Xe bị báo cáo</dt>
                  <dd className="font-semibold text-ink">{detail.listing.title}</dd>
                  <dt className="text-ink-secondary">Giá</dt>
                  <dd className="tabular font-semibold text-primary-600 dark:text-primary-300">
                    {formatVndExact(detail.listing.askingPrice)}
                  </dd>
                  {detail.note && (
                    <>
                      <dt className="text-ink-secondary">Ghi chú</dt>
                      <dd className="text-ink">{detail.note}</dd>
                    </>
                  )}
                </dl>
                <label className="mt-4 block text-xs font-semibold text-ink-secondary">
                  Lý do xử lý (bắt buộc nếu từ chối tin)
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void resolve('DISMISS')}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Bỏ qua
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void resolve('REQUEUE')}
                    className="rounded-xl border border-amber-300 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-700 dark:text-amber-300"
                  >
                    Gửi lại duyệt
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void resolve('REJECT')}
                    className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Từ chối tin
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
