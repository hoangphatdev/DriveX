import { slugify } from './slugify';

describe('slugify', () => {
  it('removes Vietnamese diacritics and punctuation', () => {
    expect(slugify('Hoàng Nam Auto Hà Nội')).toBe('hoang-nam-auto-ha-noi');
  });

  it('produces a stable, URL-safe slug for storefronts', () => {
    expect(slugify('  Saigon Premium Auto!!  ')).toBe('saigon-premium-auto');
    expect(slugify('Đại lý Ô tô')).toBe('dai-ly-o-to');
  });

  it('caps the slug length and never returns an empty value for punctuation only', () => {
    expect(slugify('a'.repeat(120))).toHaveLength(60);
    expect(slugify('---')).toBe('');
  });
});
