import { describe, expect, it } from 'vitest';
import { formatOdo, formatVndCompact, formatVndExact } from './formatters';

describe('BR-12 money and ODO formatting', () => {
  it('formats exact VND with vi-VN grouping and currency symbol', () => {
    expect(formatVndExact(985_000_000)).toBe('985.000.000\u00a0₫');
  });

  it('formats compact card prices in triệu and tỷ', () => {
    expect(formatVndCompact(685_000_000)).toBe('685 triệu ₫');
    expect(formatVndCompact(1_150_000_000)).toBe('1,15 tỷ ₫');
  });

  it('formats ODO with vi-VN grouping', () => {
    expect(formatOdo(34_500)).toBe('34.500 km');
  });
});
