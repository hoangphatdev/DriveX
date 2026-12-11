/** `BR-12`: compact VND on cards, exact `vi-VN` VND in detail/tables, `vi-VN` ODO. */

const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('vi-VN');

export function formatVndExact(value: number): string {
  return vndFormatter.format(value);
}

export function formatVndCompact(value: number): string {
  if (value >= 1_000_000_000) {
    const billions = value / 1_000_000_000;
    return `${numberFormatter.format(Number(billions.toFixed(2)))} tỷ ₫`;
  }

  if (value >= 1_000_000) {
    return `${numberFormatter.format(Math.round(value / 1_000_000))} triệu ₫`;
  }

  return formatVndExact(value);
}

export function formatOdo(value: number): string {
  return `${numberFormatter.format(value)} km`;
}

export function formatCount(value: number): string {
  return numberFormatter.format(value);
}

export function formatDateTime(value: string | Date): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}
