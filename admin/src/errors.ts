// Turns codes from the server into plain sentences. Every sentence says what to do next.

export class ApiError extends Error {
  readonly code: string;
  readonly detail: string | null;
  constructor(code: string, detail: string | null = null) {
    super(code);
    this.name = 'ApiError';
    this.code = code;
    this.detail = detail;
  }
}

const sentences: Record<string, string> = {
  NETWORK: 'No connection to the server. Check your internet and try again.',
  NOT_ALLOWED: 'This account may not use the admin page. Sign out and use an admin account.',
  PRODUCT_CHANGED: 'This product was just changed. Check it and try again.',
  PRODUCT_NOT_FOUND: 'This product no longer exists. Reload the page.',
  PRICE_ABOVE_MRP:
    'The price is higher than the MRP. Enter a lower price, or change the MRP by uploading a CSV.',
  CATALOG_CHANGED: 'Someone changed the catalog in the meantime. Check the file again.',
  // Sign-in codes from Supabase
  invalid_credentials: 'The email or password is not right. Check both and try again.',
  mfa_verification_failed: 'That code is not right. Wait for a new code in the app and enter it.',
  mfa_challenge_expired: 'That took too long. Enter the newest code from the app.',
  over_request_rate_limit: 'Too many attempts. Wait five minutes, then try again.',
  session_not_found: 'You were signed out. Sign in again.',
  PGRST301: 'You were signed out. Sign in again.',
  PGRST303: 'You were signed out. Sign in again.',
};

export function messageFor(error: unknown): string {
  const code = error instanceof Error && 'code' in error ? String(error.code) : '';
  if (Object.hasOwn(sentences, code)) return sentences[code];
  if (error instanceof Error && error.name === 'AuthRetryableFetchError') return sentences.NETWORK;
  return 'Something went wrong and the change may not be saved. Reload the page and check.';
}
