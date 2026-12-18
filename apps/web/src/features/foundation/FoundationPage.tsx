import {
  ArrowRight,
  BadgeCheck,
  CarFront,
  Check,
  CircleAlert,
  Database,
  Gauge,
  Layers3,
  MapPin,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { AppHeader } from '../../components/layout/AppHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCount, formatDateTime } from '../../lib/formatters';
import { useFoundationData } from './use-foundation-data';

const ROADMAP = [
  { id: 'M0', label: 'Foundation & walking skeleton', state: 'done' },
  { id: 'M1', label: 'Identity & catalog', state: 'done' },
  { id: 'M2', label: 'Inventory & media', state: 'next' },
  { id: 'M3', label: 'Discovery & estimator', state: 'todo' },
  { id: 'M4', label: 'Transactions & admin', state: 'todo' },
  { id: 'M5', label: 'Hardening & release', state: 'todo' },
] as const;

function LoadingBlock({ className }: { className: string }): ReactElement {
  return <div className={`animate-pulse rounded-2xl bg-subtle ${className}`} />;
}

export function FoundationPage(): ReactElement {
  const { data, loading, error, reload } = useFoundationData();

  const modelCount = data?.catalog.makes.reduce((total, make) => total + make.models.length, 0) ?? 0;

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main>
        <section className="relative overflow-hidden border-b border-line bg-surface">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 0%, #dbeafe 0, transparent 38%), radial-gradient(circle at 88% 18%, #e0f2fe 0, transparent 34%)',
            }}
          />

          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:px-8">
            <div className="max-w-2xl">
              <StatusBadge tone="available">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Bản dựng M1 · Tài khoản & cửa hàng
              </StatusBadge>

              <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl">
                Xe đã qua sử dụng,
                <br />
                <span className="text-primary-600 dark:text-primary-300">minh bạch từng chi tiết.</span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-7 text-ink-secondary sm:text-lg">
                DriveX kết nối người mua với người bán đã xác minh, kiểm duyệt từng tin đăng và tính
                đúng chi phí lăn bánh theo từng tỉnh thành Việt Nam.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <div className="flex flex-1 items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-sm">
                  <Search className="size-5 shrink-0 text-ink-muted" aria-hidden="true" />
                  <span className="text-sm text-ink-muted">Tìm Toyota, Mazda, VinFast...</span>
                </div>
                <button
                  type="button"
                  onClick={reload}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Kiểm tra kết nối
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-secondary">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald-600" aria-hidden="true" />
                  Tin đăng được kiểm duyệt
                </span>
                <span className="inline-flex items-center gap-2">
                  <BadgeCheck className="size-4 text-emerald-600" aria-hidden="true" />
                  Người bán xác minh
                </span>
                <span className="inline-flex items-center gap-2">
                  <Gauge className="size-4 text-emerald-600" aria-hidden="true" />
                  Chi phí lăn bánh theo tỉnh
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-[0_20px_60px_-35px_rgba(15,23,42,0.35)] sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-ink-muted">
                  System status
                </h2>
                <span className="text-xs text-ink-muted">
                  {data ? formatDateTime(data.loadedAt) : 'Đang kiểm tra'}
                </span>
              </div>

              {error ? (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                  <div className="flex items-start gap-3">
                    <CircleAlert className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-red-800">Không thể tải dữ liệu</p>
                      <p className="mt-1 break-words text-sm leading-6 text-red-700 dark:text-red-300">{error}</p>
                      <p className="mt-2 text-xs leading-5 text-red-700 dark:text-red-300/80">
                        Chạy <code className="font-mono">pnpm dev</code> và kiểm tra API tại cổng
                        3000.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={reload}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white dark:border-red-500/50 dark:bg-transparent px-3 py-2 text-sm font-semibold text-red-700 dark:text-red-300 transition hover:bg-red-100 dark:hover:bg-red-500/20"
                  >
                    <RefreshCw className="size-4" aria-hidden="true" />
                    Thử lại
                  </button>
                </div>
              ) : (
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3">
                    <span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink-secondary">
                      <Server className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                      NestJS API
                    </span>
                    {loading ? (
                      <span className="text-xs font-semibold text-ink-muted">Đang kết nối…</span>
                    ) : (
                      <StatusBadge tone="available">
                        <Check className="size-3.5" aria-hidden="true" />
                        Online
                      </StatusBadge>
                    )}
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-4 py-3">
                    <span className="inline-flex items-center gap-2.5 text-sm font-medium text-ink-secondary">
                      <Database className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                      PostgreSQL 16
                    </span>
                    {loading ? (
                      <span className="text-xs font-semibold text-ink-muted">Đang kết nối…</span>
                    ) : (
                      <StatusBadge tone="available">
                        <Check className="size-3.5" aria-hidden="true" />
                        {data?.health.database === 'up' ? 'Connected' : 'Unknown'}
                      </StatusBadge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl border border-line bg-subtle/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Hãng xe
                      </p>
                      <p className="tabular mt-2 text-2xl font-bold text-ink">
                        {loading ? '—' : formatCount(data?.catalog.makes.length ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-subtle/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Dòng xe
                      </p>
                      <p className="tabular mt-2 text-2xl font-bold text-ink">
                        {loading ? '—' : formatCount(modelCount)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-subtle/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Kiểu dáng
                      </p>
                      <p className="tabular mt-2 text-2xl font-bold text-ink">
                        {loading ? '—' : formatCount(data?.catalog.bodyTypes.length ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-line bg-subtle/70 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                        Tỉnh thành
                      </p>
                      <p className="tabular mt-2 text-2xl font-bold text-ink">
                        {loading ? '—' : formatCount(data?.catalog.provinces.length ?? 0)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-5 rounded-xl bg-primary-50 px-4 py-3 text-xs leading-5 text-primary-700 dark:text-primary-200">
                Walking skeleton: React 19 → Vite proxy → NestJS 11 → Prisma 6 → PostgreSQL 16.
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-300">
                Dữ liệu thật từ PostgreSQL
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Danh mục xe đang hoạt động
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-secondary">
                Được tải trực tiếp từ <code className="font-mono text-ink">GET /api/v1/catalog/bootstrap</code>.
                Đây là nguồn dữ liệu chuẩn cho bộ lọc, form đăng tin và công cụ tính chi phí lăn bánh.
              </p>
            </div>
            <StatusBadge>
              <Layers3 className="size-3.5" aria-hidden="true" />
              {loading ? 'Đang đồng bộ' : `${formatCount(data?.catalog.makes.length ?? 0)} hãng xe`}
            </StatusBadge>
          </div>

          {loading ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <LoadingBlock key={index} className="h-40" />
              ))}
            </div>
          ) : data ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.catalog.makes.map((make) => (
                <article
                  key={make.id}
                  className="group flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid size-10 place-items-center rounded-xl bg-primary-50 text-primary-600 dark:text-primary-300">
                      <CarFront className="size-5" aria-hidden="true" />
                    </span>
                    <span className="tabular rounded-full bg-subtle px-2.5 py-1 text-xs font-semibold text-ink-secondary">
                      {formatCount(make.models.length)} dòng
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-ink">{make.name}</h3>

                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {make.models.map((model) => (
                      <li
                        key={model.id}
                        className="rounded-md border border-line bg-canvas px-2 py-1 text-xs font-medium text-ink-secondary"
                      >
                        {model.name}
                      </li>
                    ))}
                  </ul>

                  <span className="mt-auto pt-4 text-xs font-semibold text-ink-muted">
                    Sẵn sàng cho SCR-01
                  </span>
                </article>
              ))}
            </div>
          ) : null}
        </section>

        <section className="border-y border-line bg-surface">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-300">
                Phạm vi địa bàn
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                63 tỉnh thành, một công thức chi phí
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-secondary">
                Mỗi tỉnh thành có biểu phí riêng cho trước bạ, biển số, đăng kiểm, phí đường bộ và bảo
                hiểm dân sự. Hà Nội và TP. Hồ Chí Minh dùng mức phí biển số 20 triệu đồng.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {data?.catalog.provinces.slice(0, 8).map((province) => (
                  <span
                    key={province.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-secondary"
                  >
                    <MapPin className="size-3.5 text-ink-muted" aria-hidden="true" />
                    {province.name}
                  </span>
                ))}
                {data && data.catalog.provinces.length > 8 ? (
                  <span className="inline-flex items-center rounded-lg border border-dashed border-line-strong px-2.5 py-1.5 text-xs font-semibold text-ink-muted">
                    +{data.catalog.provinces.length - 8} tỉnh thành
                  </span>
                ) : null}
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-canvas p-5 sm:p-6">
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-ink-muted">
                Lộ trình triển khai
              </h3>
              <ol className="mt-4 space-y-2.5">
                {ROADMAP.map((milestone) => (
                  <li
                    key={milestone.id}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                      milestone.state === 'done'
                        ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10'
                        : milestone.state === 'next'
                          ? 'border-primary-100 bg-primary-50'
                          : 'border-line bg-surface'
                    }`}
                  >
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-lg text-xs font-bold ${
                        milestone.state === 'done'
                          ? 'bg-emerald-600 text-white'
                          : milestone.state === 'next'
                            ? 'bg-primary-600 text-white'
                            : 'bg-subtle text-ink-muted'
                      }`}
                    >
                      {milestone.state === 'done' ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : (
                        milestone.id
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-ink">
                        {milestone.id} · {milestone.label}
                      </p>
                    </div>
                    {milestone.state === 'done' ? (
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">Hoàn tất</span>
                    ) : milestone.state === 'next' ? (
                      <ArrowRight className="size-4 text-primary-600 dark:text-primary-300" aria-hidden="true" />
                    ) : (
                      <span className="text-xs font-medium text-ink-muted">Chờ</span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-4 py-8 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>DriveX · Verified Automotive Marketplace · MVP v1.0</p>
        <p className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Kiến trúc đã khóa · Dữ liệu VND · Múi giờ Asia/Ho_Chi_Minh
        </p>
      </footer>
    </div>
  );
}
