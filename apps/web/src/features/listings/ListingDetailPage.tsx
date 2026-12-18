import {
  APPOINTMENT_SLOTS,
  REPORT_REASON_CATEGORIES,
  type AppointmentSlot,
  type CatalogBootstrapDto,
  type ListingDetailDto,
  type OnRoadCostDto,
  type ReportReasonCategory,
} from '@drivex/shared';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CarFront,
  CheckCircle2,
  Flag,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  Phone,
  Settings2,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { apiDelete, apiGet, apiPost, ApiError } from '../../lib/api-client';
import { formatOdo, formatVndCompact, formatVndExact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const STATUS_LABELS: Record<ListingDetailDto['status'], string> = {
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

const TRANSMISSION_LABELS = {
  AT: 'Số tự động (AT)',
  MT: 'Số sàn (MT)',
} as const;

const FUEL_LABELS = {
  GASOLINE: 'Xăng',
  DIESEL: 'Dầu',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Điện',
} as const;

export function ListingDetailPage(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [listing, setListing] = useState<ListingDetailDto | null>(null);
  const [catalog, setCatalog] = useState<CatalogBootstrapDto | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedProvinceId, setSelectedProvinceId] = useState('');
  const [estimate, setEstimate] = useState<OnRoadCostDto | null>(null);
  const [estimateLoading, setEstimateLoading] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);

  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState('');
  const [bookingSlot, setBookingSlot] = useState<AppointmentSlot>('SLOT_09_00_10_30');
  const [bookingName, setBookingName] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingNote, setBookingNote] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReasonCategory>('STALE_SOLD');
  const [reportNote, setReportNote] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);

  const [depositModalOpen, setDepositModalOpen] = useState(false);
  const [depositToken, setDepositToken] = useState('sandbox-token');
  const [depositSubmitting, setDepositSubmitting] = useState(false);
  const [depositError, setDepositError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [detailData, bootstrapData] = await Promise.all([
        apiGet<ListingDetailDto>(`/listings/${id}`),
        apiGet<CatalogBootstrapDto>('/catalog/bootstrap'),
      ]);
      setListing(detailData);
      setCatalog(bootstrapData);
      setSelectedProvinceId(detailData.province.id);
      setActiveImageIndex(0);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Không thể tải thông tin xe. Vui lòng thử lại.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!id || !selectedProvinceId) return;
    setEstimateLoading(true);
    setEstimateError(null);
    void apiGet<OnRoadCostDto>(`/listings/${id}/on-road-cost?provinceId=${selectedProvinceId}`)
      .then(setEstimate)
      .catch((err) => {
        setEstimateError(
          err instanceof ApiError ? err.message : 'Không thể tính chi phí lăn bánh.',
        );
      })
      .finally(() => setEstimateLoading(false));
  }, [id, selectedProvinceId]);

  async function handleToggleWishlist(): Promise<void> {
    if (!listing || user?.role !== 'BUYER' || wishlistBusy) return;
    setWishlistBusy(true);
    try {
      if (listing.isWishlisted) {
        await apiDelete(`/wishlist/${listing.id}`);
        setListing({ ...listing, isWishlisted: false });
      } else {
        await apiPost('/wishlist', { listingId: listing.id });
        setListing({ ...listing, isWishlisted: true });
      }
    } catch {
      // Non-blocking
    } finally {
      setWishlistBusy(false);
    }
  }

  function openBookingModal(): void {
    setBookingError(null);
    setBookingSuccess(false);
    setBookingName(user?.fullName ?? '');
    setBookingPhone(user?.phone ?? '');
    setBookingModalOpen(true);
  }

  async function handleBookingSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!listing) return;
    setBookingSubmitting(true);
    setBookingError(null);
    try {
      await apiPost(`/listings/${listing.id}/appointments`, {
        scheduledDate: bookingDate,
        timeSlot: bookingSlot,
        buyerName: bookingName,
        buyerPhone: bookingPhone,
        note: bookingNote || undefined,
      });
      setBookingSuccess(true);
    } catch (err) {
      setBookingError(
        err instanceof ApiError ? err.message : 'Không thể đặt lịch xem xe. Vui lòng thử lại.',
      );
    } finally {
      setBookingSubmitting(false);
    }
  }

  async function handleReportSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!listing) return;
    setReportSubmitting(true);
    setReportError(null);
    try {
      await apiPost(`/listings/${listing.id}/reports`, {
        reasonCategory: reportReason,
        note: reportNote || undefined,
      });
      setReportSuccess(true);
    } catch (err) {
      setReportError(
        err instanceof ApiError && err.code === 'DUPLICATE_OPEN_REPORT'
          ? 'Bạn đã gửi báo cáo cho xe này. Vui lòng chờ xử lý.'
          : 'Không thể gửi báo cáo. Vui lòng thử lại.',
      );
    } finally {
      setReportSubmitting(false);
    }
  }

  async function handleDepositSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!listing) return;
    setDepositSubmitting(true);
    setDepositError(null);
    try {
      const created = await apiPost<{ id: string }>(`/listings/${listing.id}/deposits`, {
        paymentToken: depositToken,
        idempotencyKey: crypto.randomUUID(),
      });
      navigate(`/deposits/${created.id}`);
    } catch (err) {
      setDepositError(
        err instanceof ApiError && err.code === 'KYC_REQUIRED'
          ? 'Đại lý chưa được xác minh KYC nên chưa nhận đặt cọc.'
          : 'Không thể đặt cọc. Vui lòng thử lại.',
      );
    } finally {
      setDepositSubmitting(false);
    }
  }

  const depositAmount = listing
    ? Math.min(20_000_000, Math.max(1_000_000, Math.round(listing.askingPrice * 0.05)))
    : 0;

  const activeImage = listing?.images[activeImageIndex] ?? listing?.images[0] ?? null;
  const canWishlist =
    user?.role === 'BUYER' &&
    listing !== null &&
    (listing.status === 'AVAILABLE' || listing.status === 'RESERVED');

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-primary-600 dark:hover:text-primary-300"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Quay lại danh sách xe
        </Link>

        {loading ? (
          <div className="mt-6 h-96 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : error || !listing ? (
          <div className="mt-6 rounded-2xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 p-8 text-center">
            <p className="text-base font-semibold text-rose-700 dark:text-rose-300">
              {error ?? 'Không tìm thấy tin đăng.'}
            </p>
            <button
              type="button"
              onClick={() => void loadDetail()}
              className="mt-4 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Thử lại
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            {listing.isSold && (
              <div
                role="status"
                className="flex items-center gap-3 rounded-2xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-5 py-4 text-amber-900 dark:text-amber-200"
              >
                <AlertTriangle className="size-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">Xe này đã được bán</p>
                  <p className="text-xs text-amber-800 dark:text-amber-200">
                    Thông tin hiển thị để tham khảo; chức năng đặt lịch xem xe đã được khóa.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
              <section className="space-y-4">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-line bg-subtle">
                  {activeImage ? (
                    <img
                      src={activeImage.url}
                      alt={listing.title}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center">
                      <CarFront className="size-16 text-primary-600/40 dark:text-primary-300/40" aria-hidden="true" />
                    </div>
                  )}
                  <span className="absolute left-4 top-4">
                    <StatusBadge tone={STATUS_TONES[listing.status]}>
                      {STATUS_LABELS[listing.status]}
                    </StatusBadge>
                  </span>
                </div>

                {listing.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {listing.images.map((image, index) => (
                      <button
                        key={image.id}
                        type="button"
                        onClick={() => setActiveImageIndex(index)}
                        className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                          index === activeImageIndex
                            ? 'border-primary-600 dark:border-primary-500'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={image.url}
                          alt={`${listing.title} - ảnh ${index + 1}`}
                          className="size-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className="rounded-2xl border border-line bg-surface p-6">
                  <h2 className="text-lg font-bold text-ink">Thông số kỹ thuật</h2>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <CarFront className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Hãng / Dòng / Kiểu dáng</dt>
                        <dd className="text-sm font-semibold text-ink">
                          {listing.make.name} {listing.model.name} · {listing.bodyType.name}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Năm sản xuất</dt>
                        <dd className="tabular text-sm font-semibold text-ink">
                          {listing.manufacturingYear}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Gauge className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Số km đã đi (ODO)</dt>
                        <dd className="tabular text-sm font-semibold text-ink">
                          {formatOdo(listing.mileageOdo)}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Settings2 className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Hộp số</dt>
                        <dd className="text-sm font-semibold text-ink">
                          {TRANSMISSION_LABELS[listing.transmission]}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Fuel className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Nhiên liệu</dt>
                        <dd className="text-sm font-semibold text-ink">
                          {FUEL_LABELS[listing.fuelType]}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Khu vực</dt>
                        <dd className="text-sm font-semibold text-ink">{listing.province.name}</dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 size-4 text-ink-muted" aria-hidden="true" />
                      <div>
                        <dt className="text-xs text-ink-muted">Pháp lý & Đăng kiểm</dt>
                        <dd className="text-sm font-semibold text-ink">{listing.legalStatus}</dd>
                      </div>
                    </div>
                    {listing.exteriorColor && (
                      <div>
                        <dt className="text-xs text-ink-muted">Màu ngoại thất</dt>
                        <dd className="text-sm font-semibold text-ink">{listing.exteriorColor}</dd>
                      </div>
                    )}
                    {listing.origin && (
                      <div>
                        <dt className="text-xs text-ink-muted">Xuất xứ</dt>
                        <dd className="text-sm font-semibold text-ink">{listing.origin}</dd>
                      </div>
                    )}
                  </dl>

                  {listing.description && (
                    <div className="mt-6 border-t border-line pt-5">
                      <h3 className="text-sm font-bold text-ink">Mô tả chi tiết</h3>
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
                        {listing.description}
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <aside className="space-y-5">
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    {listing.make.name} · {listing.manufacturingYear}
                  </p>
                  <h1 className="mt-1 text-2xl font-extrabold text-ink">{listing.title}</h1>

                  <div className="mt-4">
                    <p className="tabular text-3xl font-extrabold text-primary-600 dark:text-primary-300">
                      {formatVndExact(listing.askingPrice)}
                    </p>
                    <p className="tabular mt-0.5 text-xs text-ink-muted">
                      Hiển thị rút gọn: {formatVndCompact(listing.askingPrice)}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-col gap-3">
                    <button
                      type="button"
                      disabled={!listing.canBook}
                      onClick={openBookingModal}
                      className="w-full rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-subtle disabled:text-ink-muted"
                    >
                      {listing.canBook
                        ? 'Đặt lịch xem xe'
                        : listing.status === 'RESERVED'
                          ? 'Xe đang được giữ chỗ'
                          : 'Không thể đặt lịch'}
                    </button>

                    {canWishlist && (
                      <button
                        type="button"
                        disabled={wishlistBusy}
                        onClick={() => void handleToggleWishlist()}
                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                          listing.isWishlisted
                            ? 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300'
                            : 'border-line bg-surface text-ink hover:bg-subtle'
                        }`}
                      >
                        <Heart
                          className={`size-4 ${listing.isWishlisted ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        {listing.isWishlisted ? 'Đã lưu vào danh sách' : 'Lưu xe yêu thích'}
                      </button>
                    )}

                    {user?.role === 'BUYER' &&
                      (listing.status === 'AVAILABLE' || listing.status === 'RESERVED') && (
                        <button
                          type="button"
                          onClick={() => {
                            setDepositError(null);
                            setDepositModalOpen(true);
                          }}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 dark:hover:bg-slate-600"
                        >
                          <ShieldCheck className="size-4" aria-hidden="true" />
                          Đặt cọc giữ xe (ký quỹ)
                        </button>
                      )}

                    {user?.role === 'BUYER' && listing.seller.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => {
                          void (async () => {
                            try {
                              const thread = await apiPost<{ id: string }>('/chat/threads', {
                                listingId: listing.id,
                              });
                              navigate(`/chat/${thread.id}`);
                            } catch {
                              setDepositError('Không thể mở hội thoại. Vui lòng thử lại.');
                            }
                          })();
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
                      >
                        <ShieldCheck className="size-4" aria-hidden="true" />
                        Nhắn tin với người bán
                      </button>
                    )}

                    {user?.role === 'BUYER' && (
                      <button
                        type="button"
                        onClick={() => {
                          setReportError(null);
                          setReportSuccess(false);
                          setReportModalOpen(true);
                        }}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-secondary transition hover:bg-subtle"
                      >
                        <Flag className="size-4" aria-hidden="true" />
                        Báo cáo tin đăng
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-surface p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-ink">Ước tính chi phí lăn bánh</h2>
                    <CheckCircle2 className="size-4 text-emerald-600" aria-hidden="true" />
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Tính toán từ biểu phí tỉnh/thành trên máy chủ.
                  </p>

                  <label className="mt-4 block text-xs font-semibold text-ink-secondary">
                    Tỉnh / Thành phố đăng ký
                    <select
                      aria-label="Tỉnh thành ước tính lăn bánh"
                      value={selectedProvinceId}
                      onChange={(e) => setSelectedProvinceId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-primary-600 focus:bg-surface focus:outline-none"
                    >
                      {catalog?.provinces.map((province) => (
                        <option key={province.id} value={province.id}>
                          {province.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  {estimateLoading ? (
                    <div className="mt-4 h-36 animate-pulse rounded-xl bg-subtle" />
                  ) : estimateError ? (
                    <p className="mt-4 text-xs font-semibold text-rose-600 dark:text-rose-300">{estimateError}</p>
                  ) : estimate ? (
                    <div className="mt-4 space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Giá xe</span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.askingPrice)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">
                          Thuế trước bạ ({Math.round(estimate.transferTaxRate * 100)}%)
                        </span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.transferTaxAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Phí cấp biển số</span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.licensePlateFee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Phí bảo trì đường bộ</span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.roadMaintenanceFee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Phí đăng kiểm</span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.inspectionFee)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Bảo hiểm TNDS</span>
                        <span className="tabular font-semibold text-ink">
                          {formatVndExact(estimate.civilInsuranceFee)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold text-primary-600 dark:text-primary-300">
                        <span>Tổng lăn bánh dự kiến</span>
                        <span className="tabular">{formatVndExact(estimate.totalOnRoadCost)}</span>
                      </div>
                      {estimate.fallbackApplied && (
                        <p className="rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                          Đang áp dụng biểu phí dự phòng mặc định cho tỉnh/thành này.
                        </p>
                      )}
                      <p className="text-[11px] leading-relaxed text-ink-muted">
                        {estimate.disclaimer}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-line bg-surface p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        {listing.seller.sellerType === 'DEALERSHIP'
                          ? 'Đại lý / Showroom'
                          : 'Người bán cá nhân'}
                      </p>
                      <h2 className="mt-1 text-base font-bold text-ink">{listing.seller.name}</h2>
                      {listing.seller.province && (
                        <p className="mt-1 text-xs text-ink-secondary">{listing.seller.province}</p>
                      )}
                      {listing.seller.showroomAddress && (
                        <p className="mt-1 text-xs text-ink-secondary">
                          {listing.seller.showroomAddress}
                        </p>
                      )}
                      {listing.seller.phone && (
                        <p className="tabular mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                          <Phone className="size-3.5 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                          {listing.seller.phone}
                        </p>
                      )}
                    </div>
                    <Link
                      to={`/sellers/${listing.seller.id}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-xs font-semibold text-ink hover:bg-subtle"
                    >
                      <Store className="size-3.5" aria-hidden="true" />
                      Xem gian hàng
                    </Link>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      {bookingModalOpen && listing && (
        <div
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Đặt lịch xem xe"
        >
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl">
            <h2 className="text-lg font-bold text-ink">Đặt lịch xem xe</h2>
            <p className="mt-1 text-xs text-ink-secondary">{listing.title}</p>

            {user?.role !== 'BUYER' ? (
              <div className="mt-4 space-y-4">
                <p className="text-sm text-ink-secondary">
                  Vui lòng đăng nhập bằng tài khoản Người mua để đặt lịch xem xe.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Đóng
                  </button>
                  <Link
                    to="/auth"
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Đăng nhập
                  </Link>
                </div>
              </div>
            ) : bookingSuccess ? (
              <div className="mt-4 space-y-4">
                <p className="rounded-xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  Đã gửi yêu cầu đặt lịch xem xe thành công!
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Đóng
                  </button>
                  <Link
                    to="/buyer"
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Xem lịch hẹn
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleBookingSubmit(e)} className="mt-4 space-y-3">
                <label className="block text-xs font-semibold text-ink-secondary">
                  Ngày xem xe *
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>

                <label className="block text-xs font-semibold text-ink-secondary">
                  Khung giờ *
                  <select
                    value={bookingSlot}
                    onChange={(e) => setBookingSlot(e.target.value as AppointmentSlot)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  >
                    {APPOINTMENT_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot === 'SLOT_09_00_10_30'
                          ? '09:00 – 10:30'
                          : slot === 'SLOT_14_00_15_30'
                            ? '14:00 – 15:30'
                            : '16:00 – 17:30'}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-ink-secondary">
                  Họ và tên *
                  <input
                    type="text"
                    required
                    value={bookingName}
                    onChange={(e) => setBookingName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>

                <label className="block text-xs font-semibold text-ink-secondary">
                  Số điện thoại *
                  <input
                    type="tel"
                    required
                    value={bookingPhone}
                    onChange={(e) => setBookingPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>

                <label className="block text-xs font-semibold text-ink-secondary">
                  Ghi chú
                  <textarea
                    rows={2}
                    value={bookingNote}
                    onChange={(e) => setBookingNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>

                {bookingError && (
                  <p className="rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {bookingError}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBookingModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={bookingSubmitting}
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {bookingSubmitting ? 'Đang gửi...' : 'Xác nhận đặt lịch'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {reportModalOpen && listing && (
        <div data-lenis-prevent className="fixed inset-0 z-40 grid place-items-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Báo cáo tin đăng"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Báo cáo tin đăng</h2>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setReportModalOpen(false)}
                className="rounded-lg px-2 py-1 text-ink-muted hover:bg-subtle"
              >
                ×
              </button>
            </div>
            <p className="mt-1 text-xs text-ink-secondary">{listing.title}</p>

            {reportSuccess ? (
              <div className="mt-4 rounded-xl border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
                Đã gửi báo cáo. Chúng tôi sẽ xem xét trong vòng 24 giờ.
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="mt-3 block rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  Đóng
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleReportSubmit(e)} className="mt-4 space-y-3">
                <fieldset>
                  <legend className="text-xs font-semibold text-ink-secondary">
                    Lý do báo cáo *
                  </legend>
                  <div className="mt-2 space-y-2">
                    {REPORT_REASON_CATEGORIES.map((category) => (
                      <label key={category} className="flex items-center gap-2 text-sm text-ink">
                        <input
                          type="radio"
                          name="reportReason"
                          value={category}
                          checked={reportReason === category}
                          onChange={() => setReportReason(category)}
                          className="accent-primary-600"
                        />
                        {category === 'STALE_SOLD'
                          ? 'Xe đã bán / tin cũ'
                          : category === 'WRONG_SPECS'
                            ? 'Thông số hoặc ảnh không đúng'
                            : 'Nghi ngờ gian lận'}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="block text-xs font-semibold text-ink-secondary">
                  Ghi chú (tuỳ chọn)
                  <textarea
                    rows={2}
                    value={reportNote}
                    onChange={(e) => setReportNote(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                  />
                </label>
                {reportError && (
                  <p className="rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {reportError}
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {reportSubmitting ? 'Đang gửi...' : 'Gửi báo cáo'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {depositModalOpen && listing && (
        <div data-lenis-prevent className="fixed inset-0 z-40 grid place-items-center bg-slate-950/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Đặt cọc giữ xe"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-ink">Đặt cọc giữ xe</h2>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setDepositModalOpen(false)}
                className="rounded-lg px-2 py-1 text-ink-muted hover:bg-subtle"
              >
                ×
              </button>
            </div>
            <dl className="tabular mt-4 grid gap-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-secondary">Giá xe</dt><dd className="font-semibold text-ink">{formatVndExact(listing.askingPrice)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-secondary">Tiền cọc (5%, tối đa 20 triệu)</dt><dd className="font-bold text-primary-600 dark:text-primary-300">{formatVndExact(depositAmount)}</dd></div>
              <div className="flex justify-between"><dt className="text-ink-secondary">Thời gian giữ</dt><dd className="text-ink">48 giờ</dd></div>
            </dl>
            <p className="mt-3 text-xs text-ink-muted">
              Thanh toán thử nghiệm (sandbox) — tiền được giữ ký quỹ và chỉ giải ngân sau khi kiểm định hoàn tất.
            </p>
            <form onSubmit={(e) => void handleDepositSubmit(e)} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold text-ink-secondary">
                Mã thanh toán sandbox
                <input
                  value={depositToken}
                  onChange={(e) => setDepositToken(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink"
                />
              </label>
              {depositError && (
                <p className="rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">{depositError}</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDepositModalOpen(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink">
                  Hủy
                </button>
                <button type="submit" disabled={depositSubmitting} className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {depositSubmitting ? 'Đang gửi...' : 'Xác nhận đặt cọc'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
