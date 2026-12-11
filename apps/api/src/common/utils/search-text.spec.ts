import { buildListingSearchText, normalizeSearch } from './search-text';

describe('search-text', () => {
  it('normalizes Vietnamese diacritics and đ/Đ for trigram search', () => {
    expect(normalizeSearch('  Đà Nẵng — Ô tô Đã Qua Sử Dụng  ')).toBe(
      'da nang — o to da qua su dung',
    );
  });

  it('joins non-empty parts into a normalized search payload', () => {
    expect(
      buildListingSearchText(['2021 Mazda CX-5', 'Mazda', 'CX-5', null, 'Hồ Chí Minh']),
    ).toBe('2021 mazda cx-5 mazda cx-5 ho chi minh');
  });
});
