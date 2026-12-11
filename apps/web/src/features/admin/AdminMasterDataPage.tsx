import type { AdminMakeDto, AdminProvinceDto } from '@drivex/shared';
import { ArrowLeft, Plus, Power } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiPatch, apiPost, ApiError } from '../../lib/api-client';
import { formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

export function AdminMasterDataPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<'makes' | 'provinces'>('makes');
  const [makes, setMakes] = useState<AdminMakeDto[]>([]);
  const [provinces, setProvinces] = useState<AdminProvinceDto[]>([]);
  const [newMakeName, setNewMakeName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (user?.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [makesRes, provincesRes] = await Promise.all([
        apiGet<AdminMakeDto[]>('/admin/makes'),
        apiGet<AdminProvinceDto[]>('/admin/provinces'),
      ]);
      setMakes(makesRes);
      setProvinces(provincesRes);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      void loadData();
    }
  }, [authLoading, loadData]);

  async function handleCreateMake(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!newMakeName.trim()) return;
    setError(null);
    try {
      await apiPost('/admin/makes', { name: newMakeName.trim() });
      setNewMakeName('');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể thêm hãng xe.');
    }
  }

  async function handleToggleMake(make: AdminMakeDto): Promise<void> {
    await apiPatch(`/admin/makes/${make.id}`, { isActive: !make.isActive });
    await loadData();
  }

  async function handleToggleProvince(province: AdminProvinceDto): Promise<void> {
    await apiPatch(`/admin/provinces/${province.id}`, { isActive: !province.isActive });
    await loadData();
  }

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-primary-600"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại Kiểm duyệt
        </Link>

        <h1 className="mt-3 text-2xl font-extrabold text-ink">Danh mục & Biểu phí (Soft-Toggle)</h1>

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('makes')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'makes'
                ? 'bg-primary-600 text-white'
                : 'border border-line bg-surface text-ink-secondary'
            }`}
          >
            Hãng xe ({makes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('provinces')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === 'provinces'
                ? 'bg-primary-600 text-white'
                : 'border border-line bg-surface text-ink-secondary'
            }`}
          >
            Tỉnh / Thành & Biểu phí ({provinces.length})
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        {authLoading || loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : user?.role !== 'ADMIN' ? (
          <p className="mt-6 text-sm text-ink-secondary">Chỉ dành cho Quản trị viên.</p>
        ) : tab === 'makes' ? (
          <div className="mt-6 space-y-4">
            <form onSubmit={(e) => void handleCreateMake(e)} className="flex gap-2">
              <input
                type="text"
                placeholder="Tên hãng xe mới..."
                value={newMakeName}
                onChange={(e) => setNewMakeName(e.target.value)}
                className="flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="size-4" aria-hidden="true" />
                Thêm hãng
              </button>
            </form>

            <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {makes.map((make) => (
                <div key={make.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{make.name}</p>
                    <p className="text-xs text-ink-muted">{make.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleMake(make)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      make.isActive
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-line bg-subtle text-ink-muted'
                    }`}
                  >
                    <Power className="size-3.5" aria-hidden="true" />
                    {make.isActive ? 'Đang bật' : 'Đã tắt'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
            {provinces.map((prov) => (
              <div key={prov.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-sm font-bold text-ink">
                    {prov.name} ({prov.code})
                  </p>
                  {prov.feeSchedule && (
                    <p className="tabular text-xs text-ink-secondary">
                      Biển số: {formatVndExact(prov.feeSchedule.licensePlateFee)} · Trước bạ:{' '}
                      {Math.round(prov.feeSchedule.transferTaxRate * 100)}%
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleProvince(prov)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    prov.isActive
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-line bg-subtle text-ink-muted'
                  }`}
                >
                  <Power className="size-3.5" aria-hidden="true" />
                  {prov.isActive ? 'Đang bật' : 'Đã tắt'}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
