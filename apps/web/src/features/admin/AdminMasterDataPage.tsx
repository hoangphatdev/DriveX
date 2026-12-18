import type {
  AdminBodyTypeDto,
  AdminFeeScheduleDetailDto,
  AdminMakeDto,
  AdminModelDto,
  AdminProvinceDto,
} from '@drivex/shared';
import { ArrowLeft, Loader2, PencilLine, Plus, Power, Save } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Link } from 'react-router';
import { apiGet, apiPatch, apiPost, ApiError } from '../../lib/api-client';
import { formatVndExact } from '../../lib/formatters';

type Tab = 'makes' | 'models' | 'bodyTypes' | 'provinces';

interface FeeFormState {
  transferTaxRatePercent: string;
  licensePlateFee: string;
  roadMaintenanceFee: string;
  inspectionFee: string;
  civilInsuranceFee: string;
  effectiveFrom: string;
}

const inputClass =
  'w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none';

function toMessage(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : 'Không thể kết nối máy chủ.';
}

export function AdminMasterDataPage(): ReactElement {
  const [tab, setTab] = useState<Tab>('makes');
  const [makes, setMakes] = useState<AdminMakeDto[]>([]);
  const [models, setModels] = useState<AdminModelDto[]>([]);
  const [bodyTypes, setBodyTypes] = useState<AdminBodyTypeDto[]>([]);
  const [provinces, setProvinces] = useState<AdminProvinceDto[]>([]);
  const [selectedMakeId, setSelectedMakeId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newMakeName, setNewMakeName] = useState('');
  const [newModelName, setNewModelName] = useState('');
  const [newBodyTypeName, setNewBodyTypeName] = useState('');
  const [newProvinceName, setNewProvinceName] = useState('');
  const [newProvinceCode, setNewProvinceCode] = useState('');

  const [editingProvinceId, setEditingProvinceId] = useState<string | null>(null);
  const [feeForm, setFeeForm] = useState<FeeFormState>({
    transferTaxRatePercent: '2',
    licensePlateFee: '',
    roadMaintenanceFee: '',
    inspectionFee: '',
    civilInsuranceFee: '',
    effectiveFrom: '',
  });
  const [feeLoading, setFeeLoading] = useState(false);
  const [feeSaving, setFeeSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [makesRes, bodyTypesRes, provincesRes] = await Promise.all([
        apiGet<AdminMakeDto[]>('/admin/makes'),
        apiGet<AdminBodyTypeDto[]>('/admin/body-types'),
        apiGet<AdminProvinceDto[]>('/admin/provinces'),
      ]);
      setIsAdmin(true);
      setMakes(makesRes);
      setBodyTypes(bodyTypesRes);
      setProvinces(provincesRes);

      const makeId = selectedMakeId || makesRes[0]?.id || '';
      if (makeId) {
        if (!selectedMakeId) {
          setSelectedMakeId(makeId);
        }
        const modelsRes = await apiGet<AdminModelDto[]>(`/admin/models?makeId=${makeId}`);
        setModels(modelsRes);
      } else {
        setModels([]);
      }
    } catch (cause) {
      setIsAdmin(false);
      setError(toMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [selectedMakeId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function loadModelsForMake(makeId: string): Promise<void> {
    setSelectedMakeId(makeId);
    setError(null);
    try {
      const modelsRes = await apiGet<AdminModelDto[]>(`/admin/models?makeId=${makeId}`);
      setModels(modelsRes);
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleCreateMake(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!newMakeName.trim()) return;
    setError(null);
    try {
      await apiPost('/admin/makes', { name: newMakeName.trim() });
      setNewMakeName('');
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleToggleMake(make: AdminMakeDto): Promise<void> {
    setError(null);
    try {
      await apiPatch(`/admin/makes/${make.id}`, { isActive: !make.isActive });
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleCreateModel(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!selectedMakeId || !newModelName.trim()) return;
    setError(null);
    try {
      await apiPost('/admin/models', { makeId: selectedMakeId, name: newModelName.trim() });
      setNewModelName('');
      await loadModelsForMake(selectedMakeId);
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleToggleModel(model: AdminModelDto): Promise<void> {
    setError(null);
    try {
      await apiPatch(`/admin/models/${model.id}`, { isActive: !model.isActive });
      await loadModelsForMake(selectedMakeId);
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleCreateBodyType(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!newBodyTypeName.trim()) return;
    setError(null);
    try {
      await apiPost('/admin/body-types', { name: newBodyTypeName.trim() });
      setNewBodyTypeName('');
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleToggleBodyType(bodyType: AdminBodyTypeDto): Promise<void> {
    setError(null);
    try {
      await apiPatch(`/admin/body-types/${bodyType.id}`, { isActive: !bodyType.isActive });
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleCreateProvince(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!newProvinceName.trim() || !newProvinceCode.trim()) return;
    setError(null);
    try {
      await apiPost('/admin/provinces', {
        name: newProvinceName.trim(),
        code: newProvinceCode.trim(),
      });
      setNewProvinceName('');
      setNewProvinceCode('');
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function handleToggleProvince(province: AdminProvinceDto): Promise<void> {
    setError(null);
    try {
      await apiPatch(`/admin/provinces/${province.id}`, { isActive: !province.isActive });
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    }
  }

  async function startEditFee(province: AdminProvinceDto): Promise<void> {
    setEditingProvinceId(province.id);
    setFeeLoading(true);
    setError(null);

    try {
      const fee = await apiGet<AdminFeeScheduleDetailDto>(
        `/admin/provinces/${province.id}/fee-schedule`,
      );
      setFeeForm({
        transferTaxRatePercent: String(Number(fee.transferTaxRate) * 100),
        licensePlateFee: String(fee.licensePlateFee),
        roadMaintenanceFee: String(fee.roadMaintenanceFee),
        inspectionFee: String(fee.inspectionFee),
        civilInsuranceFee: String(fee.civilInsuranceFee),
        effectiveFrom: fee.effectiveFrom,
      });
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setFeeLoading(false);
    }
  }

  async function handleSaveFee(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!editingProvinceId) return;

    const percent = Number(feeForm.transferTaxRatePercent);
    const payload = {
      transferTaxRate: percent / 100,
      licensePlateFee: Number(feeForm.licensePlateFee),
      roadMaintenanceFee: Number(feeForm.roadMaintenanceFee),
      inspectionFee: Number(feeForm.inspectionFee),
      civilInsuranceFee: Number(feeForm.civilInsuranceFee),
      ...(feeForm.effectiveFrom ? { effectiveFrom: feeForm.effectiveFrom } : {}),
    };

    setFeeSaving(true);
    setError(null);

    try {
      await apiPatch(`/admin/provinces/${editingProvinceId}/fee-schedule`, payload);
      setEditingProvinceId(null);
      await loadAll();
    } catch (cause) {
      setError(toMessage(cause));
    } finally {
      setFeeSaving(false);
    }
  }

  const tabs: Array<{ value: Tab; label: string; count: number }> = [
    { value: 'makes', label: 'Hãng xe', count: makes.length },
    { value: 'models', label: 'Dòng xe', count: models.length },
    { value: 'bodyTypes', label: 'Kiểu dáng', count: bodyTypes.length },
    { value: 'provinces', label: 'Tỉnh / Thành & Biểu phí', count: provinces.length },
  ];

  return (
    <div className="min-h-screen bg-canvas">
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-primary-600 dark:hover:text-primary-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại Kiểm duyệt
        </Link>

        <h1 className="mt-3 text-2xl font-extrabold text-ink">Danh mục & Biểu phí (Soft-Toggle)</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Quản lý hãng/dòng xe, kiểu dáng, tỉnh thành và biểu phí lăn bánh. Bản ghi đã được
          tham chiếu bởi tin đăng không bị xóa — chỉ bật/tắt trạng thái.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setTab(item.value)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === item.value
                  ? 'bg-primary-600 text-white'
                  : 'border border-line bg-surface text-ink-secondary'
              }`}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-2 text-sm text-rose-700 dark:text-rose-300"
          >
            {error}
          </p>
        )}

        {loading ? (
          <div className="mt-6 grid place-items-center rounded-2xl border border-line bg-surface py-16">
            <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
          </div>
        ) : isAdmin === false ? (
          <p className="mt-6 text-sm text-ink-secondary">Chỉ dành cho Quản trị viên.</p>
        ) : tab === 'makes' ? (
          <div className="mt-6 space-y-4">
            <form onSubmit={(e) => void handleCreateMake(e)} className="flex gap-2">
              <input
                type="text"
                value={newMakeName}
                onChange={(e) => setNewMakeName(e.target.value)}
                placeholder="Tên hãng xe mới..."
                aria-label="Tên hãng xe mới"
                className={inputClass}
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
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
                        ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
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
        ) : tab === 'models' ? (
          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="model-make" className="mb-1 block text-xs font-semibold text-ink-secondary">
                Hãng xe
              </label>
              <select
                id="model-make"
                value={selectedMakeId}
                onChange={(e) => void loadModelsForMake(e.target.value)}
                className={inputClass}
              >
                {makes.map((make) => (
                  <option key={make.id} value={make.id}>
                    {make.name}
                  </option>
                ))}
              </select>
            </div>
            <form onSubmit={(e) => void handleCreateModel(e)} className="flex gap-2">
              <input
                type="text"
                value={newModelName}
                onChange={(e) => setNewModelName(e.target.value)}
                placeholder="Tên dòng xe mới..."
                aria-label="Tên dòng xe mới"
                className={inputClass}
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="size-4" aria-hidden="true" />
                Thêm dòng xe
              </button>
            </form>
            <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {models.map((model) => (
                <div key={model.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{model.name}</p>
                    <p className="text-xs text-ink-muted">
                      {model.makeName} · {model.slug}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleModel(model)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      model.isActive
                        ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-line bg-subtle text-ink-muted'
                    }`}
                  >
                    <Power className="size-3.5" aria-hidden="true" />
                    {model.isActive ? 'Đang bật' : 'Đã tắt'}
                  </button>
                </div>
              ))}
              {models.length === 0 && (
                <p className="px-4 py-6 text-center text-sm text-ink-secondary">
                  Hãng này chưa có dòng xe nào.
                </p>
              )}
            </div>
          </div>
        ) : tab === 'bodyTypes' ? (
          <div className="mt-6 space-y-4">
            <form onSubmit={(e) => void handleCreateBodyType(e)} className="flex gap-2">
              <input
                type="text"
                value={newBodyTypeName}
                onChange={(e) => setNewBodyTypeName(e.target.value)}
                placeholder="Tên kiểu dáng mới..."
                aria-label="Tên kiểu dáng mới"
                className={inputClass}
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="size-4" aria-hidden="true" />
                Thêm kiểu dáng
              </button>
            </form>
            <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {bodyTypes.map((bodyType) => (
                <div key={bodyType.id} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="text-sm font-bold text-ink">{bodyType.name}</p>
                    <p className="text-xs text-ink-muted">{bodyType.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleBodyType(bodyType)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      bodyType.isActive
                        ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-line bg-subtle text-ink-muted'
                    }`}
                  >
                    <Power className="size-3.5" aria-hidden="true" />
                    {bodyType.isActive ? 'Đang bật' : 'Đã tắt'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <form
              onSubmit={(e) => void handleCreateProvince(e)}
              className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_140px_auto]"
            >
              <input
                type="text"
                value={newProvinceName}
                onChange={(e) => setNewProvinceName(e.target.value)}
                placeholder="Tên tỉnh / thành mới..."
                aria-label="Tên tỉnh thành mới"
                className={inputClass}
              />
              <input
                type="text"
                value={newProvinceCode}
                onChange={(e) => setNewProvinceCode(e.target.value)}
                placeholder="Mã (VD: 79)"
                aria-label="Mã tỉnh thành"
                maxLength={10}
                className={inputClass}
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="size-4" aria-hidden="true" />
                Thêm tỉnh
              </button>
            </form>

            <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
              {provinces.map((province) => (
                <div key={province.id} className="px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-ink">
                        {province.name} ({province.code})
                      </p>
                      {province.feeSchedule && (
                        <p className="tabular text-xs text-ink-secondary">
                          Biển số: {formatVndExact(province.feeSchedule.licensePlateFee)} ·
                          Trước bạ: {Math.round(province.feeSchedule.transferTaxRate * 100)}%
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void startEditFee(province)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:border-line-strong hover:text-ink"
                      >
                        <PencilLine className="size-3.5" aria-hidden="true" />
                        Sửa biểu phí
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleProvince(province)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                          province.isActive
                            ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-line bg-subtle text-ink-muted'
                        }`}
                      >
                        <Power className="size-3.5" aria-hidden="true" />
                        {province.isActive ? 'Đang bật' : 'Đã tắt'}
                      </button>
                    </div>
                  </div>

                  {editingProvinceId === province.id && (
                    <form
                      onSubmit={(e) => void handleSaveFee(e)}
                      className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-subtle p-4 sm:grid-cols-2"
                    >
                      {feeLoading ? (
                        <p className="flex items-center gap-2 text-sm text-ink-secondary">
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          Đang tải biểu phí…
                        </p>
                      ) : (
                        <>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Thuế trước bạ (%)
                            <input
                              type="number"
                              step="0.01"
                              min={0}
                              max={100}
                              required
                              value={feeForm.transferTaxRatePercent}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, transferTaxRatePercent: e.target.value }))
                              }
                              className="tabular mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Phí cấp biển số (VNĐ)
                            <input
                              type="number"
                              min={0}
                              required
                              value={feeForm.licensePlateFee}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, licensePlateFee: e.target.value }))
                              }
                              className="tabular mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Phí bảo trì đường bộ (VNĐ)
                            <input
                              type="number"
                              min={0}
                              required
                              value={feeForm.roadMaintenanceFee}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, roadMaintenanceFee: e.target.value }))
                              }
                              className="tabular mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Phí đăng kiểm (VNĐ)
                            <input
                              type="number"
                              min={0}
                              required
                              value={feeForm.inspectionFee}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, inspectionFee: e.target.value }))
                              }
                              className="tabular mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Bảo hiểm TNDS (VNĐ)
                            <input
                              type="number"
                              min={0}
                              required
                              value={feeForm.civilInsuranceFee}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, civilInsuranceFee: e.target.value }))
                              }
                              className="tabular mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <label className="block text-xs font-semibold text-ink-secondary">
                            Hiệu lực từ ngày
                            <input
                              type="date"
                              value={feeForm.effectiveFrom}
                              onChange={(e) =>
                                setFeeForm((f) => ({ ...f, effectiveFrom: e.target.value }))
                              }
                              className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                            />
                          </label>
                          <div className="flex items-end justify-end gap-2 sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => setEditingProvinceId(null)}
                              className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink-secondary"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              disabled={feeSaving}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                            >
                              {feeSaving ? (
                                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Save className="size-4" aria-hidden="true" />
                              )}
                              Lưu biểu phí
                            </button>
                          </div>
                        </>
                      )}
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
