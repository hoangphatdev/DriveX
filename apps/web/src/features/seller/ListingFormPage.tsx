import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CircleAlert,
  ImagePlus,
  Loader2,
  Lock,
  Save,
  Send,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import type {
  CatalogBootstrapDto,
  FuelType,
  ListingImageInputDto,
  MediaAssetDto,
  SellerListingDto,
  Transmission,
} from '@drivex/shared';
import { AppHeader } from '../../components/layout/AppHeader';
import {
  ApiError,
  apiDelete,
  apiGet,
  apiGetPaginated,
  apiPatch,
  apiPost,
  apiUpload,
} from '../../lib/api-client';
import { useAuth } from '../auth/auth-context';

interface FormState {
  title: string;
  makeId: string;
  modelId: string;
  bodyTypeId: string;
  provinceId: string;
  manufacturingYear: string;
  mileageOdo: string;
  transmission: Transmission;
  fuelType: FuelType;
  exteriorColor: string;
  origin: string;
  askingPrice: string;
  legalStatus: string;
  description: string;
}

interface PhotoItem {
  mediaId: string;
  url: string;
  isNew: boolean;
}

const CURRENT_YEAR = new Date().getFullYear();
/** Mirrors `LISTING_RULES` in `@drivex/shared`; the API remains the source of truth. */
const LISTING_RULES = {
  MIN_MANUFACTURING_YEAR: 1990,
  MIN_IMAGES: 3,
  MAX_IMAGES: 15,
  MAX_IMAGE_BYTES: 5 * 1024 * 1024,
} as const;
const MAX_IMAGES = LISTING_RULES.MAX_IMAGES;
const MIN_IMAGES = LISTING_RULES.MIN_IMAGES;
const MAX_IMAGE_BYTES = LISTING_RULES.MAX_IMAGE_BYTES;

const TRANSMISSION_LABELS: Record<Transmission, string> = {
  AT: 'Tự động (AT)',
  MT: 'Số sàn (MT)',
};

const FUEL_LABELS: Record<FuelType, string> = {
  GASOLINE: 'Xăng',
  DIESEL: 'Dầu diesel',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Điện',
};

function isSellerRole(role: string | undefined): boolean {
  return role === 'INDIVIDUAL_SELLER' || role === 'DEALER';
}

function emptyForm(catalog: CatalogBootstrapDto | null): FormState {
  const firstMake = catalog?.makes[0];
  return {
    title: '',
    makeId: firstMake?.id ?? '',
    modelId: firstMake?.models[0]?.id ?? '',
    bodyTypeId: catalog?.bodyTypes[0]?.id ?? '',
    provinceId: catalog?.provinces[0]?.id ?? '',
    manufacturingYear: String(Math.min(CURRENT_YEAR, Math.max(2022, CURRENT_YEAR - 3))),
    mileageOdo: '0',
    transmission: 'AT',
    fuelType: 'GASOLINE',
    exteriorColor: '',
    origin: '',
    askingPrice: '',
    legalStatus: '',
    description: '',
  };
}

function toForm(listing: SellerListingDto): FormState {
  return {
    title: listing.title,
    makeId: listing.make.id,
    modelId: listing.model.id,
    bodyTypeId: listing.bodyType.id,
    provinceId: listing.province.id,
    manufacturingYear: String(listing.manufacturingYear),
    mileageOdo: String(listing.mileageOdo),
    transmission: listing.transmission,
    fuelType: listing.fuelType,
    exteriorColor: listing.exteriorColor ?? '',
    origin: listing.origin ?? '',
    askingPrice: String(listing.askingPrice),
    legalStatus: listing.legalStatus,
    description: listing.description ?? '',
  };
}

function errorMessage(cause: unknown): string {
  return cause instanceof ApiError ? cause.message : 'Không thể kết nối máy chủ.';
}

export function ListingFormPage(): ReactElement {
  const { user, loading: authLoading } = useAuth();
  const { id: listingId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [catalog, setCatalog] = useState<CatalogBootstrapDto | null>(null);
  const [existing, setExisting] = useState<SellerListingDto | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(null));
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [savingMode, setSavingMode] = useState<'DRAFT' | 'SUBMIT' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [criticalWarning, setCriticalWarning] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const [bootstrap, page] = await Promise.all([
        apiGet<CatalogBootstrapDto>('/catalog/bootstrap'),
        listingId
          ? apiGetPaginated<SellerListingDto>('/seller/listings?page=1&limit=50')
          : Promise.resolve(null),
      ]);

      setCatalog(bootstrap);

      if (!listingId) {
        setExisting(null);
        setForm(emptyForm(bootstrap));
        setPhotos([]);
        return;
      }

      const listing = page?.data.find((item) => item.id === listingId) ?? null;
      if (!listing) {
        setLoadError('Không tìm thấy tin đăng trong tài khoản của bạn.');
        return;
      }

      setExisting(listing);
      setForm(toForm(listing));
      setPhotos(
        listing.images.map((image) => ({
          mediaId: image.mediaId,
          url: image.url,
          isNew: false,
        })),
      );
    } catch (cause) {
      setLoadError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (user && isSellerRole(user.role)) {
      void load();
    }
  }, [user, load]);

  const lockedStatus =
    existing && (existing.status === 'PENDING_APPROVAL' || existing.status === 'SOLD')
      ? existing.status
      : null;

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleMakeChange(makeId: string): void {
    const make = catalog?.makes.find((item) => item.id === makeId);
    setForm((current) => ({
      ...current,
      makeId,
      modelId: make?.models[0]?.id ?? '',
    }));
  }

  async function handleFiles(files: FileList | null): Promise<void> {
    if (!files || files.length === 0) {
      return;
    }

    setError(null);

    const selected = Array.from(files);
    if (photos.length + selected.length > MAX_IMAGES) {
      setError(`Bạn chỉ có thể đăng tối đa ${MAX_IMAGES} ảnh cho mỗi xe.`);
      return;
    }

    for (const file of selected) {
      if (file.size > MAX_IMAGE_BYTES) {
        setError(`Ảnh "${file.name}" vượt quá 5 MB.`);
        return;
      }
    }

    setUploading(true);

    try {
      const data = new FormData();
      for (const file of selected) {
        data.append('images', file);
      }

      const uploaded = await apiUpload<MediaAssetDto[]>('/media/images', data);
      setPhotos((current) => [
        ...current,
        ...uploaded.map((asset) => ({ mediaId: asset.mediaId, url: asset.url, isNew: true })),
      ]);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  function removePhoto(index: number): void {
    const target = photos[index];
    if (!target) {
      return;
    }

    setPhotos((current) => current.filter((_, position) => position !== index));

    if (target.isNew) {
      void apiDelete(`/media/images/${target.mediaId}`).catch(() => undefined);
    }
  }

  function makePrimary(index: number): void {
    setPhotos((current) => {
      const next = [...current];
      const [picked] = next.splice(index, 1);
      if (picked) {
        next.unshift(picked);
      }
      return next;
    });
  }

  function suggestCriticalReset(): void {
    if (!existing || (existing.status !== 'AVAILABLE' && existing.status !== 'RESERVED')) {
      setCriticalWarning(false);
      return;
    }

    const criticalKeys: Array<keyof FormState> = [
      'title',
      'makeId',
      'modelId',
      'bodyTypeId',
      'provinceId',
      'manufacturingYear',
      'mileageOdo',
      'transmission',
      'fuelType',
      'origin',
      'askingPrice',
      'legalStatus',
    ];
    const original = toForm(existing);
    const changed =
      criticalKeys.some((key) => String(original[key]).trim() !== String(form[key]).trim()) ||
      photos.length !== existing.images.length ||
      photos.some((photo, index) => photo.mediaId !== existing.images[index]?.mediaId);

    setCriticalWarning(changed);
  }

  function validate(forSubmit: boolean): string | null {
    if (!form.title.trim()) {
      return 'Vui lòng nhập tiêu đề tin đăng.';
    }
    if (!form.makeId || !form.modelId) {
      return 'Vui lòng chọn hãng xe và dòng xe.';
    }
    if (!form.bodyTypeId || !form.provinceId) {
      return 'Vui lòng chọn kiểu dáng và tỉnh/thành.';
    }

    const year = Number(form.manufacturingYear);
    if (
      !Number.isInteger(year) ||
      year < LISTING_RULES.MIN_MANUFACTURING_YEAR ||
      year > CURRENT_YEAR
    ) {
      return `Năm sản xuất phải nằm trong khoảng ${LISTING_RULES.MIN_MANUFACTURING_YEAR}–${CURRENT_YEAR}.`;
    }

    const odo = Number(form.mileageOdo);
    if (!Number.isInteger(odo) || odo < 0) {
      return 'Số km đã đi (ODO) phải lớn hơn hoặc bằng 0.';
    }

    const price = Number(form.askingPrice);
    if (!Number.isInteger(price) || price <= 0) {
      return 'Giá bán phải lớn hơn 0 ₫.';
    }

    if (!form.legalStatus.trim()) {
      return 'Vui lòng nhập tình trạng giấy tờ / đăng kiểm.';
    }

    if (forSubmit && (photos.length < MIN_IMAGES || photos.length > MAX_IMAGES)) {
      return `Cần từ ${MIN_IMAGES} đến ${MAX_IMAGES} ảnh thực tế của xe (hiện có ${photos.length}).`;
    }

    return null;
  }

  async function handleSave(mode: 'DRAFT' | 'SUBMIT'): Promise<void> {
    setError(null);
    setCriticalWarning(false);

    const isSubmittable = !existing || existing.status === 'DRAFT' || existing.status === 'REJECTED';
    const shouldSubmit = mode === 'SUBMIT' && isSubmittable;
    const isLiveEditable = existing?.status === 'AVAILABLE' || existing?.status === 'RESERVED';
    // Live listings must always stay publish-ready (server enforces min images on PATCH).
    // Draft/rejected: only require publish-ready images when actually submitting for review.
    const requirePublishReadyImages = shouldSubmit || isLiveEditable;

    const validationError = validate(requirePublishReadyImages);
    if (validationError) {
      setError(validationError);
      return;
    }

    const images: ListingImageInputDto[] = photos.map((photo, index) => ({
      mediaId: photo.mediaId,
      sortOrder: index,
      isPrimary: index === 0,
    }));

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      makeId: form.makeId,
      modelId: form.modelId,
      bodyTypeId: form.bodyTypeId,
      provinceId: form.provinceId,
      manufacturingYear: Number(form.manufacturingYear),
      mileageOdo: Number(form.mileageOdo),
      transmission: form.transmission,
      fuelType: form.fuelType,
      exteriorColor: form.exteriorColor.trim() || null,
      origin: form.origin.trim() || null,
      askingPrice: Number(form.askingPrice),
      legalStatus: form.legalStatus.trim(),
      images,
    };

    setSavingMode(mode);

    try {
      if (!existing) {
        await apiPost<SellerListingDto>('/listings', { ...payload, mode });
      } else {
        await apiPatch<SellerListingDto>(`/listings/${existing.id}`, payload);
        if (shouldSubmit) {
          await apiPost<SellerListingDto>(`/listings/${existing.id}/submit`);
        }
      }

      navigate('/seller');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSavingMode(null);
    }
  }

  if (authLoading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isSellerRole(user.role)) {
    return (
      <div className="min-h-dvh bg-canvas">
        <AppHeader />
        <main className="mx-auto w-full max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
            <CircleAlert className="mx-auto size-8 text-accent-600 dark:text-sky-300" aria-hidden="true" />
            <h1 className="mt-3 text-xl font-bold text-ink">Khu vực dành cho người bán</h1>
            <p className="mt-2 text-sm text-ink-secondary">
              Tài khoản của bạn không có quyền đăng tin bán xe.
            </p>
            <Link
              to="/"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              Về trang chủ
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const models = catalog?.makes.find((make) => make.id === form.makeId)?.models ?? [];

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/seller"
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary transition hover:text-primary-600 dark:hover:text-primary-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Về quản lý tin đăng
        </Link>

        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <header className="border-b border-line pb-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-300">
              Kênh người bán · SCR-07
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              {existing ? 'Chỉnh sửa tin đăng' : 'Đăng xe đã qua sử dụng'}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Tin gửi duyệt sẽ vào trạng thái <strong>Chờ duyệt</strong> để DriveX kiểm duyệt
              trước khi hiển thị công khai.
            </p>
          </header>

          {loading ? (
            <div className="grid place-items-center py-16">
              <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
            </div>
          ) : loadError ? (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {loadError}
            </div>
          ) : lockedStatus ? (
            <div className="mt-6 space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
                <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">
                    {lockedStatus === 'SOLD'
                      ? 'Xe đã bán nên không thể chỉnh sửa.'
                      : 'Tin đang chờ duyệt nên không thể chỉnh sửa.'}
                  </p>
                  <p className="mt-1 text-xs">
                    {lockedStatus === 'SOLD'
                      ? 'Thông số kỹ thuật và giá của xe đã bán được khóa vĩnh viễn.'
                      : 'Vui lòng đợi Admin phê duyệt hoặc từ chối tin trước khi chỉnh sửa.'}
                  </p>
                </div>
              </div>
              <Link
                to="/seller"
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Quay lại quản lý tin
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {existing?.status === 'REJECTED' && existing.rejectionReason && (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Tin đã bị từ chối</p>
                    <p className="mt-1 text-xs">{existing.rejectionReason}</p>
                    <p className="mt-1 text-xs">
                      Hãy chỉnh sửa theo góp ý rồi bấm “Gửi duyệt” để đưa tin trở lại hàng chờ.
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {error}
                </div>
              )}

              {criticalWarning && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  Bạn đã thay đổi thông tin quan trọng. Khi lưu, tin sẽ quay lại trạng thái
                  “Chờ duyệt” và tạm ẩn khỏi trang công khai cho đến khi được duyệt lại.
                </div>
              )}

              {/* Section 1 */}
              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-300">
                  1. Thông tin xe
                </h2>

                <div>
                  <label htmlFor="title" className="mb-1 block text-xs font-semibold text-ink-secondary">
                    Tiêu đề tin đăng *
                  </label>
                  <input
                    id="title"
                    type="text"
                    value={form.title}
                    maxLength={200}
                    onChange={(event) => update('title', event.target.value)}
                    placeholder="VD: 2022 Mazda CX-5 2.0 Premium"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-primary-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="make" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Hãng xe *
                    </label>
                    <select
                      id="make"
                      value={form.makeId}
                      onChange={(event) => handleMakeChange(event.target.value)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      {catalog?.makes.map((make) => (
                        <option key={make.id} value={make.id}>
                          {make.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="model" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Dòng xe *
                    </label>
                    <select
                      id="model"
                      value={form.modelId}
                      onChange={(event) => update('modelId', event.target.value)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      <option value="">Chọn dòng xe</option>
                      {models.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="bodyType" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Kiểu dáng *
                    </label>
                    <select
                      id="bodyType"
                      value={form.bodyTypeId}
                      onChange={(event) => update('bodyTypeId', event.target.value)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      {catalog?.bodyTypes.map((bodyType) => (
                        <option key={bodyType.id} value={bodyType.id}>
                          {bodyType.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="year" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Năm sản xuất *
                    </label>
                    <input
                      id="year"
                      type="number"
                      min={LISTING_RULES.MIN_MANUFACTURING_YEAR}
                      max={CURRENT_YEAR}
                      value={form.manufacturingYear}
                      onChange={(event) => update('manufacturingYear', event.target.value)}
                      className="tabular w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                </div>
              </section>

              {/* Section 2 */}
              <section className="space-y-4 border-t border-line pt-6">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-300">
                  2. Thông số, giá bán & giấy tờ
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="price" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Giá bán (VNĐ) *
                    </label>
                    <input
                      id="price"
                      type="number"
                      min={1}
                      step={1_000_000}
                      value={form.askingPrice}
                      onChange={(event) => update('askingPrice', event.target.value)}
                      className="tabular w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink"
                    />
                  </div>

                  <div>
                    <label htmlFor="odo" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Số km đã đi (ODO) *
                    </label>
                    <input
                      id="odo"
                      type="number"
                      min={0}
                      value={form.mileageOdo}
                      onChange={(event) => update('mileageOdo', event.target.value)}
                      className="tabular w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label htmlFor="transmission" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Hộp số *
                    </label>
                    <select
                      id="transmission"
                      value={form.transmission}
                      onChange={(event) => update('transmission', event.target.value as Transmission)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      {Object.entries(TRANSMISSION_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="fuel" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Nhiên liệu *
                    </label>
                    <select
                      id="fuel"
                      value={form.fuelType}
                      onChange={(event) => update('fuelType', event.target.value as FuelType)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      {Object.entries(FUEL_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="province" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Tỉnh / Thành phố *
                    </label>
                    <select
                      id="province"
                      value={form.provinceId}
                      onChange={(event) => update('provinceId', event.target.value)}
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    >
                      {catalog?.provinces.map((province) => (
                        <option key={province.id} value={province.id}>
                          {province.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="color" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Màu ngoại thất
                    </label>
                    <input
                      id="color"
                      type="text"
                      maxLength={50}
                      value={form.exteriorColor}
                      onChange={(event) => update('exteriorColor', event.target.value)}
                      placeholder="VD: Trắng ngọc trai"
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>

                  <div>
                    <label htmlFor="origin" className="mb-1 block text-xs font-semibold text-ink-secondary">
                      Xuất xứ
                    </label>
                    <input
                      id="origin"
                      type="text"
                      maxLength={100}
                      value={form.origin}
                      onChange={(event) => update('origin', event.target.value)}
                      placeholder="VD: CKD Việt Nam"
                      className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="legal" className="mb-1 block text-xs font-semibold text-ink-secondary">
                    Tình trạng giấy tờ / đăng kiểm *
                  </label>
                  <input
                    id="legal"
                    type="text"
                    maxLength={2000}
                    value={form.legalStatus}
                    onChange={(event) => update('legalStatus', event.target.value)}
                    placeholder="VD: Biển Hà Nội, chính chủ, đăng kiểm đến 11/2027"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="description" className="mb-1 block text-xs font-semibold text-ink-secondary">
                    Mô tả xe
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    maxLength={4000}
                    value={form.description}
                    onChange={(event) => update('description', event.target.value)}
                    placeholder="Lịch sử bảo dưỡng, tình trạng xe, phụ kiện đi kèm…"
                    className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink"
                  />
                  <p className="mt-1 text-xs text-ink-muted">
                    Mô tả và màu ngoại thất có thể cập nhật nhanh mà không cần duyệt lại (BR-04).
                  </p>
                </div>
              </section>

              {/* Section 3 */}
              <section className="space-y-3 border-t border-line pt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-300">
                      3. Ảnh xe ({MIN_IMAGES}–{MAX_IMAGES} ảnh)
                    </h2>
                    <p className="mt-1 text-xs text-ink-secondary">
                      Đã có{' '}
                      <strong
                        className={`tabular ${
                          photos.length < MIN_IMAGES || photos.length > MAX_IMAGES
                            ? 'text-red-600'
                            : 'text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {photos.length} / {MAX_IMAGES}
                      </strong>{' '}
                      ảnh. Ảnh đầu tiên là ảnh chính. JPG, PNG hoặc WEBP, tối đa 5 MB/ảnh.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={uploading || photos.length >= MAX_IMAGES}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-primary-100 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700 dark:text-primary-200 transition hover:bg-primary-100 disabled:opacity-50"
                  >
                    {uploading ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <ImagePlus className="size-3.5" aria-hidden="true" />
                    )}
                    {uploading ? 'Đang tải ảnh…' : 'Thêm ảnh xe'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(event) => void handleFiles(event.target.files)}
                  />
                </div>

                {photos.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong bg-subtle/50 px-4 py-10 text-ink-secondary transition hover:border-primary-300 hover:text-primary-700 dark:hover:text-primary-200"
                  >
                    <UploadCloud className="size-8" aria-hidden="true" />
                    <span className="text-sm font-semibold">Tải ảnh thực tế của xe</span>
                    <span className="text-xs text-ink-muted">
                      Cần ít nhất {MIN_IMAGES} ảnh để gửi duyệt
                    </span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                    {photos.map((photo, index) => (
                      <div
                        key={photo.mediaId}
                        className="group relative overflow-hidden rounded-lg border border-line bg-subtle"
                      >
                        <img
                          src={photo.url}
                          alt={`Ảnh xe ${index + 1}`}
                          className="aspect-video w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(index)}
                          aria-label={`Xóa ảnh ${index + 1}`}
                          className="absolute top-1.5 right-1.5 rounded-full bg-slate-900/80 p-1 text-white transition hover:bg-red-600"
                        >
                          <Trash2 className="size-3" aria-hidden="true" />
                        </button>
                        {index === 0 ? (
                          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            <Star className="size-2.5 fill-current" aria-hidden="true" />
                            Ảnh chính
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => makePrimary(index)}
                            className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                          >
                            <Star className="size-2.5" aria-hidden="true" />
                            Đặt ảnh chính
                          </button>
                        )}
                        <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded bg-slate-900/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          <Camera className="size-2.5" aria-hidden="true" />#{index + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Footer */}
              <div className="flex flex-wrap justify-end gap-3 border-t border-line pt-5">
                <Link
                  to="/seller"
                  className="rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
                >
                  Hủy
                </Link>
                {existing && (existing.status === 'AVAILABLE' || existing.status === 'RESERVED') ? (
                  <button
                    type="button"
                    disabled={savingMode !== null || uploading}
                    onMouseEnter={suggestCriticalReset}
                    onClick={() => void handleSave('SUBMIT')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
                  >
                    {savingMode === 'SUBMIT' ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Save className="size-4" aria-hidden="true" />
                    )}
                    Lưu thay đổi
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={savingMode !== null || uploading}
                      onMouseEnter={suggestCriticalReset}
                      onClick={() => void handleSave('DRAFT')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-primary-600 dark:border-primary-500 bg-surface px-4 py-2.5 text-sm font-semibold text-primary-600 dark:text-primary-300 transition hover:bg-primary-50 disabled:opacity-60"
                    >
                      {savingMode === 'DRAFT' ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="size-4" aria-hidden="true" />
                      )}
                      Lưu nháp
                    </button>
                    <button
                      type="button"
                      disabled={savingMode !== null || uploading}
                      onMouseEnter={suggestCriticalReset}
                      onClick={() => void handleSave('SUBMIT')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
                    >
                      {savingMode === 'SUBMIT' ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="size-4" aria-hidden="true" />
                      )}
                      Gửi duyệt
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
