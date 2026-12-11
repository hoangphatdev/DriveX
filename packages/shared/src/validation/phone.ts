/**
 * Vietnamese phone validation shared by API and web.
 * Mirrors `CHECK (phone ~ '^(\+84|0)[0-9]{9,10}$')` from the locked schema.
 */
export const VIETNAM_PHONE_PATTERN = /^(\+84|0)[0-9]{9,10}$/;

export function isValidVietnamesePhone(value: string): boolean {
  return VIETNAM_PHONE_PATTERN.test(value.trim());
}
