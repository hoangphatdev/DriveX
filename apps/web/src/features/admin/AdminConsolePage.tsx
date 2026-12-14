import type { DepositDto, KycStatusDto } from '@drivex/shared';
import { ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

export function AdminConsolePage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [kycQueue, setKycQueue] = useState<KycStatusDto[]>([]);
  const [escrowQueue, setEscrowQueue] = useState<DepositDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [kycTarget, setKycTarget] = useState<KycStatusDto | null>(null);
  const [escrowTarget, setEscrowTarget] = useState<DepositDto | null>(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [kyc, escrow] = await Promise.all([
        apiGetPaginated<KycStatusDto>('/admin/kyc?status=PENDING&page=1&limit=50'),
        apiGetPaginated<DepositDto>('/admin/escrow?status=HELD&page=1&limit=50'),
      ]);
      setKycQueue(kyc.data);
      setEscrowQueue(escrow.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải dữ liệu quản trị ký quỹ.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  async function decideKyc(decision: 'VERIFIED' | 'REJECTED'): Promise<void> {
    if (!kycTarget) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/admin/kyc/${kycTarget.sellerId}/decision`, {
        decision,
        reason: reason.trim() || undefined,
      });
      setKycTarget(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể xử lý KYC.');
    } finally {
      setBusy(false);
    }
  }

  async function decideEscrow(action: 'release' | 'refund'): Promise<void> {
    if (!escrowTarget) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/deposits/${escrowTarget.id}/${action}`,
        action === 'refund' ? { reason: reason.trim() } : undefined,
      );
      setEscrowTarget(null);
      setReason('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể xử lý ký quỹ.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600">
          Quản trị · SCR-14
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">KYC & ký quỹ</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Duyệt đại lý trước khi nhận đặt cọc; giải ngân chỉ sau khi có kết quả kiểm định hoàn tất.
        </p>

        <nav className="mt-5 flex flex-wrap gap-2" aria-label="Khu vực quản trị">
          <Link to="/admin" className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-subtle">
            Duyệt tin đăng
          </Link>
          <Link to="/admin/reports" className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary hover:bg-subtle">
            Báo cáo
          </Link>
          <span className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white">
            KYC & ký quỹ
          </span>
        </nav>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>
        )}

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'ADMIN' ? (
          <div className="mt-6 rounded-2xl border border-line bg-surface p-8 text-center">
            <ShieldAlert className="mx-auto size-10 text-amber-600" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-ink">Khu vực này chỉ dành cho Quản trị viên (Admin).</p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section aria-label="Hàng đợi KYC" className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-base font-bold text-ink">Chờ duyệt KYC ({kycQueue.length})</h2>
              {kycQueue.length === 0 ? (
                <p className="mt-3 text-sm text-ink-secondary">Không có hồ sơ nào đang chờ.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {kycQueue.map((item) => (
                    <li key={item.sellerId} className="flex items-center justify-between gap-3 py-3">
                      <span className="tabular text-sm text-ink-secondary">
                        Đại lý {item.sellerId.slice(0, 8)} · gửi{' '}
                        {item.submittedAt ? new Date(item.submittedAt).toLocaleString('vi-VN') : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() => { setKycTarget(item); setEscrowTarget(null); setReason(''); }}
                        className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Xử lý
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {kycTarget && (
                <div className="mt-4 border-t border-line pt-4">
                  <label className="block text-xs font-semibold text-ink-secondary">
                    Lý do (bắt buộc khi từ chối)
                    <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink" />
                  </label>
                  <div className="mt-3 flex gap-2">
                    <button type="button" disabled={busy} onClick={() => void decideKyc('VERIFIED')} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                      Duyệt KYC
                    </button>
                    <button type="button" disabled={busy} onClick={() => void decideKyc('REJECTED')} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                      Từ chối KYC
                    </button>
                  </div>
                </div>
              )}
            </section>

            <section aria-label="Hàng đợi ký quỹ" className="rounded-2xl border border-line bg-surface p-5">
              <h2 className="text-base font-bold text-ink">Đang giữ ký quỹ ({escrowQueue.length})</h2>
              {escrowQueue.length === 0 ? (
                <p className="mt-3 text-sm text-ink-secondary">Không có khoản ký quỹ nào đang giữ.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {escrowQueue.map((deposit) => (
                    <li key={deposit.id} className="flex items-center justify-between gap-3 py-3">
                      <span className="tabular text-sm text-ink">
                        <Link to={`/deposits/${deposit.id}`} className="font-semibold text-primary-600 hover:underline">
                          {formatVndExact(deposit.depositAmount)}
                        </Link>{' '}
                        <span className="text-ink-secondary">
                          · hết hạn {new Date(deposit.expiresAt).toLocaleString('vi-VN')}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => { setEscrowTarget(deposit); setKycTarget(null); setReason(''); }}
                        className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Xử lý
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {escrowTarget && (
                <div className="mt-4 border-t border-line pt-4">
                  <label className="block text-xs font-semibold text-ink-secondary">
                    Lý do hoàn tiền (bắt buộc khi refund)
                    <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink" />
                  </label>
                  <div className="mt-3 flex gap-2">
                    <button type="button" disabled={busy} onClick={() => void decideEscrow('release')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                      Giải ngân
                    </button>
                    <button type="button" disabled={busy} onClick={() => void decideEscrow('refund')} className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                      Hoàn tiền
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
