/**
 * Vietnamese-aware normalization used by the trigram `search_text` column
 * (`database-schema` §5.1). The same rules must be applied to user keywords.
 */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Builds the denormalized keyword payload: title + make + model + body + province. */
export function buildListingSearchText(parts: Array<string | null | undefined>): string {
  return normalizeSearch(parts.filter((part) => Boolean(part)).join(' '));
}
