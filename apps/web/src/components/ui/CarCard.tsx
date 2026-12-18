import { CarFront, Fuel, Gauge, MapPin, Settings2 } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';
import { Link } from 'react-router';
import type { ListingCardDto } from '@drivex/shared';
import { formatCount, formatOdo, formatVndCompact } from '../../lib/formatters';
import { StatusBadge } from './StatusBadge';

const STATUS_LABELS: Record<ListingCardDto['status'], string> = {
  AVAILABLE: 'Đang bán',
  RESERVED: 'Đã giữ chỗ',
  SOLD: 'Đã bán',
};

const STATUS_TONES = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  SOLD: 'sold',
} as const;

const TRANSMISSION_LABELS: Record<ListingCardDto['transmission'], string> = {
  AT: 'Số tự động',
  MT: 'Số sàn',
};

const FUEL_LABELS: Record<ListingCardDto['fuelType'], string> = {
  GASOLINE: 'Xăng',
  DIESEL: 'Dầu',
  HYBRID: 'Hybrid',
  ELECTRIC: 'Điện',
};

export function CarCard({
  listing,
  wishlistSlot,
}: {
  listing: ListingCardDto;
  wishlistSlot?: ReactNode;
}): ReactElement {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm transition hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md">
      <div className="relative aspect-[16/10] overflow-hidden bg-subtle">
        <Link
          to={`/listings/${listing.id}`}
          className="block size-full"
          aria-label={`Xem chi tiết ${listing.title}`}
        >
          {listing.primaryImageUrl ? (
            <img
              src={listing.primaryImageUrl}
              alt={listing.title}
              className="size-full object-cover transition duration-300 group-hover:scale-[1.02]"
              loading="lazy"
            />
          ) : (
            <div
              aria-hidden="true"
              className="grid size-full place-items-center bg-[radial-gradient(circle_at_20%_10%,#dbeafe_0,transparent_55%),radial-gradient(circle_at_80%_80%,#e0f2fe_0,transparent_45%)] dark:bg-[radial-gradient(circle_at_20%_10%,#1e3a8a66_0,transparent_55%),radial-gradient(circle_at_80%_80%,#0c4a6e80_0,transparent_45%)]"
            >
              <CarFront className="size-12 text-primary-600/40 dark:text-primary-300/40" />
            </div>
          )}
        </Link>
        <span className="absolute left-3 top-3">
          <StatusBadge tone={STATUS_TONES[listing.status]}>
            {STATUS_LABELS[listing.status]}
          </StatusBadge>
        </span>
        {wishlistSlot && <div className="absolute right-3 top-3 z-10">{wishlistSlot}</div>}
        {listing.photoCount > 0 && (
          <span className="tabular absolute bottom-3 right-3 rounded-lg bg-slate-900/85 px-2.5 py-1 text-xs font-semibold text-white">
            {formatCount(listing.photoCount)} ảnh
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          {listing.make.name} · {listing.bodyType.name}
        </p>
        <h3 className="mt-1 line-clamp-2 text-base font-bold leading-snug text-ink">
          <Link to={`/listings/${listing.id}`} className="transition hover:text-primary-600 dark:hover:text-primary-300">
            {listing.title}
          </Link>
        </h3>

        <p className="tabular mt-3 text-xl font-extrabold text-primary-600 dark:text-primary-300">
          {formatVndCompact(listing.askingPrice)}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-secondary">
          <div className="flex items-center gap-1.5">
            <Gauge className="size-3.5 text-ink-muted" aria-hidden="true" />
            <dt className="sr-only">Số km</dt>
            <dd className="tabular">{formatOdo(listing.mileageOdo)}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Settings2 className="size-3.5 text-ink-muted" aria-hidden="true" />
            <dt className="sr-only">Hộp số</dt>
            <dd>{TRANSMISSION_LABELS[listing.transmission]}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <CarFront className="size-3.5 text-ink-muted" aria-hidden="true" />
            <dt className="sr-only">Năm sản xuất</dt>
            <dd className="tabular">{listing.manufacturingYear}</dd>
          </div>
          <div className="flex items-center gap-1.5">
            <Fuel className="size-3.5 text-ink-muted" aria-hidden="true" />
            <dt className="sr-only">Nhiên liệu</dt>
            <dd>{FUEL_LABELS[listing.fuelType]}</dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <MapPin className="size-3.5 shrink-0 text-accent-600 dark:text-sky-300" aria-hidden="true" />
            <span className="truncate">{listing.province.name}</span>
          </span>
          <span className="shrink-0 font-semibold text-ink-muted">
            {listing.model.name}
          </span>
        </div>
      </div>
    </article>
  );
}
