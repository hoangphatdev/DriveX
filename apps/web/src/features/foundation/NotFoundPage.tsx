import { ArrowLeft, Compass } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router';

export function NotFoundPage(): ReactElement {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-xl bg-primary-50 text-primary-600 dark:text-primary-300">
          <Compass className="size-6" aria-hidden="true" />
        </span>
        <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-ink-muted">404</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">Trang này chưa tồn tại</h1>
        <p className="mt-2 text-sm leading-6 text-ink-secondary">
          Màn hình bạn tìm chưa nằm trong phạm vi bản dựng hiện tại.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Về trang nền tảng
        </Link>
      </div>
    </main>
  );
}
