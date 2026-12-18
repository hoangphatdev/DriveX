import type {
  DepositDto,
  DepositStatus,
  InspectionDto,
  KycStatusDto,
  LedgerEntryDto,
  ListingDetailDto,
} from '@drivex/shared';
import { DEPOSIT_STATUSES } from '@drivex/shared';
import {
  CalendarClock,
  ChevronLeft,
  ExternalLink,
  History,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiGetPaginated, apiPost, ApiError } from '../../lib/api-client';
import { formatDateTime, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

type ConsoleTab = 'KYC' | 'ESCROW';

interface EscrowRow {
  deposit: DepositDto;
  listing: ListingDetailDto | null;
  inspection: InspectionDto | null;
}

const DEPOSIT_STATUS_LABELS: Record<DepositStatus, string> = {
  HELD: 'Đang giữ',
  RELEASED: 'Đã giải ngân',
  REFUNDED: 'Đã hoàn tiền',
};

const INSPECTION_STATUS_LABELS: Record<InspectionDto['status'], string> = {
  SCHEDULED: 'Đã đặt lịch',
  COMPLETED: 'PASS · hoàn tất',
  FAILED: 'FAIL · không đạt',
  EXPIRED: 'Hết hạn',
};

function shortId(id: string): string {
  return id.slice(0, 8);
}

function remainingLabel(expiresAt: string, now: number): string {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return 'đã hết hạn';
  const minutes = Math.floor(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `còn ${days} ngày ${hours % 24} giờ`;
  if (hours > 0) return `còn ${hours} giờ ${minutes % 60} phút`;
  return `còn ${minutes} phút`;
}

function holdUrgencyClass(expiresAt: string, now: number): string {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms < 6 * 3_600_000) return 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300';
  if (ms < 24 * 3_600_000) return 'border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300';
  return 'border-line bg-subtle text-ink-secondary';
}

function heldForLabel(createdAt: string, now: number): string {
  const hours = Math.floor((now - new Date(createdAt).getTime()) / 3_600_000);
  if (hours < 1) return 'vừa tạo';
  if (hours < 24) return `${hours} giờ`;
  return `${Math.floor(hours / 24)} ngày ${hours % 24} giờ`;
}

function inspectionBadgeClass(inspection: InspectionDto | null): string {
  if (!inspection) return 'border-line bg-subtle text-ink-secondary';
  switch (inspection.status) {
    case 'COMPLETED':
      return 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'SCHEDULED':
      return 'border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300';
    case 'FAILED':
    case 'EXPIRED':
      return 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300';
  }
}

function depositBadgeClass(status: DepositStatus): string {
  switch (status) {
    case 'HELD':
      return 'border-primary-100 bg-primary-50 text-primary-600 dark:text-primary-300';
    case 'RELEASED':
      return 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'REFUNDED':
      return 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300';
  }
}

export function AdminConsolePage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<ConsoleTab>('ESCROW');
  const [kycQueue, setKycQueue] = useState<KycStatusDto[]>([]);
  const [escrowRows, setEscrowRows] = useState<EscrowRow[]>([]);
  const [escrowTotal, setEscrowTotal] = useState(0);
  const [escrowStatus, setEscrowStatus] = useState<DepositStatus>('HELD');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [kycTarget, setKycTarget] = useState<KycStatusDto | null>(null);
  const [kycReason, setKycReason] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refundMode, setRefundMode] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntryDto[] | null>(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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
        apiGetPaginated<DepositDto>(`/admin/escrow?status=${escrowStatus}&page=1&limit=50`),
      ]);
      setKycQueue(kyc.data);
      setEscrowTotal(escrow.meta.total);
      const rows = await Promise.all(
        escrow.data.map(async (deposit): Promise<EscrowRow> => {
          const [listing, inspection] = await Promise.all([
            apiGet<ListingDetailDto>(`/listings/${deposit.listingId}`).catch(() => null),
            deposit.inspectionId
              ? apiGet<InspectionDto>(`/inspections/${deposit.inspectionId}`).catch(() => null)
              : Promise.resolve(null),
          ]);
          return { deposit, listing, inspection };
        }),
      );
      setEscrowRows(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải dữ liệu quản trị ký quỹ.');
    } finally {
      setLoading(false);
    }
  }, [user, escrowStatus]);

  useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const heldSummary = useMemo(() => {
    if (escrowStatus !== 'HELD') return null;
    const held = escrowRows.filter((row) => row.deposit.status === 'HELD');
    return {
      amount: held.reduce((sum, row) => sum + row.deposit.depositAmount, 0),
      urgent: held.filter((row) => new Date(row.deposit.expiresAt).getTime() - now < 6 * 3_600_000).length,
    };
  }, [escrowRows, escrowStatus, now]);

  async function decideKyc(decision: 'VERIFIED' | 'REJECTED'): Promise<void> {
    if (!kycTarget) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(`/admin/kyc/${kycTarget.sellerId}/decision`, {
        decision,
        reason: kycReason.trim() || undefined,
      });
      setKycTarget(null);
      setKycReason('');
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể xử lý KYC.');
    } finally {
      setBusy(false);
    }
  }

  function selectRow(id: string): void {
    setSelectedId((current) => (current === id ? null : id));
    setRefundMode(false);
    setRefundReason('');
    setLedgerEntries(null);
  }

  async function decideEscrow(action: 'release' | 'refund'): Promise<void> {
    if (!selectedId) return;
    if (action === 'refund' && !refundReason.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await apiPost(
        `/deposits/${selectedId}/${action}`,
        action === 'refund' ? { reason: refundReason.trim() } : undefined,
      );
      setSelectedId(null);
      setRefundMode(false);
      setRefundReason('');
      setLedgerEntries(null);
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể xử lý ký quỹ.');
    } finally {
      setBusy(false);
    }
  }

  async function toggleLedger(depositId: string): Promise<void> {
    if (ledgerEntries) {
      setLedgerEntries(null);
      return;
    }
    setLedgerLoading(true);
    setError(null);
    try {
      setLedgerEntries(
        await apiGet<LedgerEntryDto[]>(`/admin/escrow/ledger?depositId=${depositId}`),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải lịch sử giao dịch.');
    } finally {
      setLedgerLoading(false);
    }
  }

  function renderEscrowRow(row: EscrowRow): ReactElement {
    const { deposit, listing, inspection } = row;
    const selected = selectedId === deposit.id;
    const isHeld = deposit.status === 'HELD';
    const canRelease = isHeld && inspection?.status === 'COMPLETED';

    const inspectionChip = inspection
      ? inspection.status === 'SCHEDULED'
        ? `Đã đặt lịch · ${formatDateTime(inspection.scheduledAt)}`
        : INSPECTION_STATUS_LABELS[inspection.status]
      : deposit.inspectionId
        ? 'Không tải được thông tin kiểm định'
        : 'Chưa đặt lịch kiểm định';

    return (
      <li
        key={deposit.id}
        className={`rounded-xl border bg-canvas p-4 ${
          selected ? 'border-primary-600 dark:border-primary-500 ring-1 ring-primary-600/20' : 'border-line'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/listings/${deposit.listingId}`}
              className="block truncate text-sm font-semibold text-ink hover:text-primary-600 dark:hover:text-primary-300"
            >
              {listing?.title ?? `Tin đăng ${shortId(deposit.listingId)}`}
            </Link>
            <p className="tabular mt-0.5 text-xs text-ink-muted">
              Cọc #{shortId(deposit.id)} · tạo {formatDateTime(deposit.createdAt)} · đã giữ{' '}
              {heldForLabel(deposit.createdAt, now)}
            </p>
          </div>
          <div className="text-right">
            <p className="tabular text-lg font-bold text-primary-600 dark:text-primary-300">
              {formatVndExact(deposit.depositAmount)}
            </p>
            <p className="tabular text-xs text-ink-muted">
              Giá lúc cọc {formatVndExact(deposit.askingPriceSnapshot)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${depositBadgeClass(deposit.status)}`}
          >
            <Wallet className="size-3.5" aria-hidden="true" />
            {DEPOSIT_STATUS_LABELS[deposit.status]}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${inspectionBadgeClass(inspection)}`}
          >
            <CalendarClock className="size-3.5" aria-hidden="true" />
            Kiểm định: {inspectionChip}
          </span>
          {isHeld && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold ${holdUrgencyClass(deposit.expiresAt, now)}`}
            >
              Hạn giữ {remainingLabel(deposit.expiresAt, now)}
            </span>
          )}
        </div>

        <dl className="tabular mt-3 grid gap-x-6 gap-y-1 text-xs text-ink-secondary sm:grid-cols-2">
          <div>
            Người mua: <span className="font-semibold text-ink">{shortId(deposit.buyerId)}</span>
          </div>
          <div>
            Người bán:{' '}
            <span className="font-semibold text-ink">
              {listing?.seller.name ?? shortId(deposit.sellerId)}
            </span>
          </div>
          <div>Hết hạn giữ: {formatDateTime(deposit.expiresAt)}</div>
          <div>Mã gateway: {deposit.gatewayRef ?? '—'}</div>
          {deposit.decisionReason && (
            <div className="sm:col-span-2">Lý do quyết định: {deposit.decisionReason}</div>
          )}
        </dl>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => selectRow(deposit.id)}
            className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700"
          >
            {selected ? 'Đóng thao tác' : 'Xử lý'}
          </button>
          <Link
            to={`/deposits/${deposit.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-subtle"
          >
            <ExternalLink className="size-3.5" aria-hidden="true" />
            Chi tiết đặt cọc
          </Link>
          {inspection?.status === 'SCHEDULED' && (
            <Link
              to={`/deposits/${deposit.id}`}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/20"
            >
              Nhập kết quả kiểm định
            </Link>
          )}
        </div>

        {selected && (
          <div className="mt-4 rounded-xl border border-line bg-surface p-4">
            {!isHeld ? (
              <p className="text-xs text-ink-secondary">
                Khoản cọc đã ở trạng thái cuối “{DEPOSIT_STATUS_LABELS[deposit.status]}” — không
                thể thao tác thêm.
              </p>
            ) : (
              <>
                {!canRelease && (
                  <p className="mb-3 flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-200">
                    <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>
                      Giải ngân đang khóa: cần buổi kiểm định hoàn tất với kết quả PASS.
                      {inspection
                        ? ` Hiện tại: ${inspectionChip}.`
                        : deposit.inspectionId
                          ? ''
                          : ' Khoản cọc này chưa đặt lịch kiểm định.'}
                    </span>
                  </p>
                )}
                {!refundMode ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || !canRelease}
                      title={
                        canRelease
                          ? 'Giải ngân khoản cọc cho người bán'
                          : 'Chỉ giải ngân được sau khi kiểm định PASS'
                      }
                      onClick={() => void decideEscrow('release')}
                      className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Giải ngân cho người bán
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setRefundMode(true)}
                      className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      Hoàn tiền cho người mua
                    </button>
                    <button
                      type="button"
                      disabled={ledgerLoading}
                      onClick={() => void toggleLedger(deposit.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink-secondary hover:bg-subtle disabled:opacity-50"
                    >
                      <History className="size-3.5" aria-hidden="true" />
                      {ledgerEntries ? 'Ẩn lịch sử' : 'Lịch sử giao dịch'}
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-2">
                    <label className="text-xs font-semibold text-ink-secondary">
                      Lý do hoàn tiền (bắt buộc)
                      <textarea
                        rows={2}
                        value={refundReason}
                        onChange={(e) => setRefundReason(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy || !refundReason.trim()}
                        onClick={() => void decideEscrow('refund')}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Xác nhận hoàn tiền
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRefundMode(false);
                          setRefundReason('');
                        }}
                        className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-secondary"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
                {ledgerEntries && (
                  <div className="mt-3 rounded-lg border border-line bg-canvas p-3">
                    <h4 className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
                      Lịch sử giao dịch (chỉ đọc)
                    </h4>
                    {ledgerEntries.length === 0 ? (
                      <p className="mt-2 text-xs text-ink-muted">Chưa có bút toán nào.</p>
                    ) : (
                      <ol className="mt-2 grid gap-2">
                        {ledgerEntries.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-xs last:border-0 last:pb-0"
                          >
                            <span className="font-semibold text-ink">{entry.eventType}</span>
                            <span className="tabular text-ink-secondary">
                              {formatVndExact(entry.amount)}
                            </span>
                            <span className="text-ink-muted">{formatDateTime(entry.createdAt)}</span>
                            {entry.reason && (
                              <span className="basis-full text-ink-muted">Lý do: {entry.reason}</span>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </li>
    );
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600 dark:text-sky-300">
          Quản trị · SCR-14
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">KYC & ký quỹ</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Duyệt đại lý trước khi nhận đặt cọc; giải ngân chỉ sau khi có kết quả kiểm định hoàn tất.
        </p>

        <nav className="mt-4" aria-label="Quay lại">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-primary-600 dark:hover:text-primary-300"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            Quay lại trang quản trị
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
        ) : (
          <>
            <div
              className="mt-6 flex w-full max-w-md gap-1 rounded-xl border border-line bg-surface p-1"
              role="tablist"
              aria-label="Chọn khu vực xử lý"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'KYC'}
                onClick={() => setTab('KYC')}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${
                  tab === 'KYC' ? 'bg-primary-600 text-white' : 'text-ink-secondary hover:bg-subtle'
                }`}
              >
                Duyệt KYC ({kycQueue.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'ESCROW'}
                onClick={() => setTab('ESCROW')}
                className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold ${
                  tab === 'ESCROW'
                    ? 'bg-primary-600 text-white'
                    : 'text-ink-secondary hover:bg-subtle'
                }`}
              >
                Ký quỹ & tranh chấp ({escrowTotal})
              </button>
            </div>

            {tab === 'KYC' && (
              <section
                aria-label="Hàng đợi KYC"
                className="mt-4 rounded-2xl border border-line bg-surface p-5"
              >
                <h2 className="text-base font-bold text-ink">Chờ duyệt KYC ({kycQueue.length})</h2>
                {kycQueue.length === 0 ? (
                  <p className="mt-3 text-sm text-ink-secondary">Không có hồ sơ nào đang chờ.</p>
                ) : (
                  <ul className="mt-3 divide-y divide-line">
                    {kycQueue.map((item) => (
                      <li
                        key={item.sellerId}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <span className="tabular text-sm text-ink-secondary">
                          Đại lý {item.sellerId.slice(0, 8)} · gửi{' '}
                          {item.submittedAt ? formatDateTime(item.submittedAt) : '—'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setKycTarget(item);
                            setKycReason('');
                          }}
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
                      <textarea
                        rows={2}
                        value={kycReason}
                        onChange={(e) => setKycReason(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                      />
                    </label>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void decideKyc('VERIFIED')}
                        className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Duyệt KYC
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void decideKyc('REJECTED')}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        Từ chối KYC
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setKycTarget(null);
                          setKycReason('');
                        }}
                        className="rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink-secondary"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {tab === 'ESCROW' && (
              <section
                aria-label="Hàng đợi ký quỹ"
                className="mt-4 rounded-2xl border border-line bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-ink">Ký quỹ & tranh chấp</h2>
                    <p className="mt-1 text-xs text-ink-muted">
                      Giải ngân chỉ mở khóa khi kiểm định PASS; hoàn tiền bắt buộc nhập lý do
                      (`BR-19`).
                    </p>
                  </div>
                  <div
                    className="flex rounded-xl border border-line bg-canvas p-1"
                    role="tablist"
                    aria-label="Lọc trạng thái ký quỹ"
                  >
                    {DEPOSIT_STATUSES.map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={escrowStatus === status}
                        onClick={() => {
                          setEscrowStatus(status);
                          setSelectedId(null);
                          setRefundMode(false);
                          setRefundReason('');
                          setLedgerEntries(null);
                        }}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                          escrowStatus === status
                            ? 'bg-primary-600 text-white'
                            : 'text-ink-secondary hover:bg-subtle'
                        }`}
                      >
                        {DEPOSIT_STATUS_LABELS[status]}
                      </button>
                    ))}
                  </div>
                </div>

                {heldSummary && escrowRows.length > 0 && (
                  <p className="mt-3 text-sm text-ink-secondary">
                    Tổng đang giữ (trang này):{' '}
                    <span className="tabular font-bold text-primary-600 dark:text-primary-300">
                      {formatVndExact(heldSummary.amount)}
                    </span>
                    {heldSummary.urgent > 0 && (
                      <span className="ml-2 rounded-full border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-2 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        {heldSummary.urgent} khoản sắp hết hạn (&lt; 6 giờ)
                      </span>
                    )}
                  </p>
                )}

                {escrowRows.length === 0 ? (
                  <p className="mt-4 text-sm text-ink-secondary">
                    Không có khoản ký quỹ nào ở trạng thái “{DEPOSIT_STATUS_LABELS[escrowStatus]}”.
                  </p>
                ) : (
                  <ul className="mt-4 grid gap-3">{escrowRows.map((row) => renderEscrowRow(row))}</ul>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
