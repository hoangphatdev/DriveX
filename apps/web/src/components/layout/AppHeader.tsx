import { CarFront } from 'lucide-react';
import type { ReactElement } from 'react';

export function AppHeader(): ReactElement {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a className="flex items-center gap-2.5" href="/" aria-label="DriveX home">
          <span className="grid size-9 place-items-center rounded-xl bg-primary-600 text-white shadow-sm">
            <CarFront className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight text-ink">DriveX</span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Verified marketplace
            </span>
          </span>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-ink-secondary md:flex">
          <span aria-disabled="true" className="cursor-default">
            Mua xe
          </span>
          <span aria-disabled="true" className="cursor-default">
            Bán xe
          </span>
          <span aria-disabled="true" className="cursor-default">
            Lịch lái thử
          </span>
        </nav>

        <span className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-600">
          <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          M0 · Foundation
        </span>
      </div>
    </header>
  );
}
