import type { ReactElement, ReactNode } from 'react';

type Tone = 'available' | 'reserved' | 'sold' | 'neutral';

const TONES: Record<Tone, string> = {
  available: 'bg-status-available-bg text-status-available-fg border-status-available-line',
  reserved: 'bg-status-reserved-bg text-status-reserved-fg border-status-reserved-line',
  sold: 'bg-status-sold-bg text-status-sold-fg border-status-sold-line',
  neutral: 'bg-subtle text-ink-secondary border-line',
};

interface StatusBadgeProps {
  tone?: Tone;
  children: ReactNode;
}

export function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps): ReactElement {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
