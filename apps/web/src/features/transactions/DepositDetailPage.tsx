import type { DepositDto, InspectionDto } from '@drivex/shared';
import { ChevronLeft, Wallet } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiPost, ApiError } from '../../lib/api-client';
import { formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const STATUS_LABELS: Record<DepositDto['status'], string> = {
  HELD: 'Đang giữ ký quỹ',
  RELEASED: 'Đã giải ngân',
  REFUNDED: 'Đã hoàn tiền',
};

export function DepositDetailPage(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [deposit, setDeposit] = useState<DepositDto | null>(null);
  const [inspection, setInspection] = useState<InspectionDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [slot, setSlot] = useState('');
  const [result, setResult] = useState<'PASS' | 'FAIL'>('PASS');
  const [accident, setAccident] = useState(false);
  const [flood, setFlood] = useState(false);
  const [odoVerified, setOdoVerified] = useState(true);
  const [findings, setFindings] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const detail = await apiGet<DepositDto>(`/deposits/${id}`);
      setDeposit(detail);
      if (detail.inspectionId) {
        try {
          setInspection(await apiGet<InspectionDto>(`/inspections/${detail.inspectionId}`));
        } catch {
          setInspection(null);
        }
      } else {
        setInspection(null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải thông tin đặt cọc.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function bookInspection(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!deposit || !slot) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/listings/${deposit.listingId}/inspections`, {
        depositId: deposit.id,
        scheduledAt: new Date(slot).toISOString(),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể đặt lịch kiểm định.');
    } finally {
      setBusy(false);
    }
  }

  async function submitResult(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!inspection) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/inspections/${inspection.id}/result`, {
        overallResult: result,
        accidentFound: accident,
        floodFound: flood,
        odoVerified,
        findings: findings || undefined,
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể gửi kết quả kiểm định.');
    } finally {
      setBusy(false);
    }
  }

  const isAdmin = user?.role === 'ADMIN';

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <nav className="mb-4 flex flex-wrap items-center gap-3" aria-label="Quay lại">
          <Link
            to={deposit ? `/listings/${deposit.listingId}` : '/'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-primary-600 dark:hover:text-primary-300"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            {deposit ? 'Quay lại tin đăng' : 'Về trang mua xe'}
          </Link>
          {isAdmin && (
            <Link
              to="/admin/kyc-escrow"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
            >
              <Wallet className="size-4" aria-hidden="true" />
              Quay lại KYC & ký quỹ
            </Link>
          )}
        </nav>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600 dark:text-sky-300">
          Đặt cọc
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Trạng thái ký quỹ (escrow)</h1>

        {loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : error && !deposit ? (
          <p className="mt-6 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">{error}</p>
        ) : deposit ? (
          <>
            <section className="mt-6 rounded-2xl border border-line bg-surface p-6" aria-label="Chi tiết đặt cọc">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">{STATUS_LABELS[deposit.status]}</h2>
                <span className="tabular text-sm font-bold text-primary-600 dark:text-primary-300">
                  {formatVndExact(deposit.depositAmount)}
                </span>
              </div>
              <dl className="tabular mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <div>Giá xe khi đặt cọc: {formatVndExact(deposit.askingPriceSnapshot)}</div>
                <div>Hạn giữ: {new Date(deposit.expiresAt).toLocaleString('vi-VN')}</div>
                <div>Mã tham chiếu sandbox: {deposit.gatewayRef ?? '—'}</div>
                <div>
                  Quyết định: {deposit.decidedAt ? new Date(deposit.decidedAt).toLocaleString('vi-VN') : '—'}
                  {deposit.decisionReason ? ` · ${deposit.decisionReason}` : ''}
                </div>
              </dl>
              <ol className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
                {['HELD', 'RELEASED', 'REFUNDED'].map((status) => (
                  <li
                    key={status}
                    className={`rounded-full px-3 py-1 ${
                      deposit.status === status
                        ? 'bg-primary-600 text-white'
                        : 'border border-line text-ink-secondary'
                    }`}
                  >
                    {STATUS_LABELS[status as DepositDto['status']]}
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-ink-muted">
                Thanh toán thử nghiệm (sandbox) — không thu tiền thật và không lưu thông tin thẻ.
              </p>
              <Link
                to={`/listings/${deposit.listingId}`}
                className="mt-3 inline-block text-sm font-semibold text-accent-600 dark:text-sky-300 hover:underline"
              >
                Xem lại xe
              </Link>
            </section>

            <section className="mt-6 rounded-2xl border border-line bg-surface p-6" aria-label="Kiểm định xe">
              <h2 className="text-base font-bold text-ink">Kiểm định bên thứ ba</h2>
              {inspection ? (
                <div className="mt-3 text-sm text-ink-secondary">
                  <p>
                    Trạng thái: <strong className="text-ink">{inspection.status}</strong>
                    {inspection.overallResult ? ` · Kết quả: ${inspection.overallResult}` : ''}
                  </p>
                  <p className="tabular mt-1">Lịch hẹn: {new Date(inspection.scheduledAt).toLocaleString('vi-VN')}</p>
                  {inspection.findings && <p className="mt-1">{inspection.findings}</p>}
                </div>
              ) : (
                <p className="mt-2 text-sm text-ink-secondary">Chưa đặt lịch kiểm định.</p>
              )}

              {deposit.status === 'HELD' && !inspection && (
                <form onSubmit={(e) => void bookInspection(e)} className="mt-4 grid gap-3 sm:max-w-md">
                  <label className="text-xs font-semibold text-ink-secondary">
                    Thời gian kiểm định
                    <input
                      type="datetime-local"
                      required
                      value={slot}
                      onChange={(e) => setSlot(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Đặt lịch kiểm định
                  </button>
                </form>
              )}

              {isAdmin && inspection?.status === 'SCHEDULED' && (
                <form onSubmit={(e) => void submitResult(e)} className="mt-5 grid max-w-md gap-3 border-t border-line pt-4">
                  <h3 className="text-sm font-bold text-ink">Ghi nhận kết quả kiểm định</h3>
                  <label className="text-xs font-semibold text-ink-secondary">
                    Kết quả tổng thể
                    <select
                      value={result}
                      onChange={(e) => setResult(e.target.value as 'PASS' | 'FAIL')}
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                    >
                      <option value="PASS">PASS</option>
                      <option value="FAIL">FAIL</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={accident} onChange={(e) => setAccident(e.target.checked)} /> Có dấu hiệu tai nạn
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={flood} onChange={(e) => setFlood(e.target.checked)} /> Có dấu hiệu ngập nước
                  </label>
                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={odoVerified} onChange={(e) => setOdoVerified(e.target.checked)} /> ODO đã xác minh
                  </label>
                  <label className="text-xs font-semibold text-ink-secondary">
                    Ghi chú
                    <textarea
                      rows={2}
                      value={findings}
                      onChange={(e) => setFindings(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Gửi kết quả
                  </button>
                </form>
              )}
            </section>
            {error && (
              <p className="mt-4 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-3 text-sm text-rose-700 dark:text-rose-300">{error}</p>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
