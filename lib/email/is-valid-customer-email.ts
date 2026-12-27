const CUSTOMER_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Same loose check as reservation/order forms; empty is not valid. */
export function isValidCustomerEmail(value: string | null | undefined): value is string {
  if (!value) return false;
  const email = value.trim();
  if (!email) return false;
  return CUSTOMER_EMAIL_RE.test(email);
}

export function normalizeCustomerEmail(value: string): string {
  return value.trim();
}
