import type { ReactElement, ReactNode } from 'react';

interface ContentPageLayoutProps {
  eyebrow: string;
  title: string;
  intro: string;
  updatedAt?: string;
  children: ReactNode;
}

/**
 * Shared shell for static content pages (about, FAQ, legal...). The global
 * header and footer come from AppLayout, so this only renders the page hero
 * and the readable content column.
 */
export function ContentPageLayout({
  eyebrow,
  title,
  intro,
  updatedAt,
  children,
}: ContentPageLayoutProps): ReactElement {
  return (
    <div className="bg-canvas">
      <section className="border-b border-line bg-surface">
        <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 md:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-600 dark:text-primary-300">
            {eyebrow}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-ink-secondary sm:text-base">{intro}</p>
          {updatedAt && <p className="mt-4 text-xs text-ink-muted">Cập nhật lần cuối: {updatedAt}</p>}
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:py-14">{children}</main>
    </div>
  );
}

interface ContentSectionProps {
  title: string;
  children: ReactNode;
}

export function ContentSection({ title, children }: ContentSectionProps): ReactElement {
  return (
    <section className="mt-8 first:mt-0">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-ink-secondary">{children}</div>
    </section>
  );
}
