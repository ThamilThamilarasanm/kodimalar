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
  CATALOG_CHANGED: 'Someone changed the catalog in the meantime. Nothing was published. Check the files again.',
  FIELD_EMPTY: 'A field is empty. Fill in every field and save again.',
  TEMPLATE_NEEDS_CODE: 'A WhatsApp message is missing {code}. Add it and save again.',
  UNKNOWN_PLACEHOLDER: 'A WhatsApp message has a word in { } that cannot be filled in. Correct it and save again.',
  PUBLISH_UNSURE:
    'The connection was lost, so it is not certain that this was published. Press Publish again; it cannot publish twice.',
  PHOTO_NOT_UPLOADED: 'A photo could not be uploaded. Nothing was published. Try again.',
  PHOTO_MISSING: 'A photo did not arrive. Nothing was published. Check the files again.',
  IMPORT_HAS_ERRORS: 'The catalog changed in the meantime. Nothing was published. Check the files again.',
  CONFIRMATION_NEEDED: 'Something new needs your confirmation. Nothing was published. Check the files again.',
  '23514': 'A value is not allowed, so nothing was saved. Check what you entered and try again.',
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
