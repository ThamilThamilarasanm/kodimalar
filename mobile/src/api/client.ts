// The only file that knows the server address and its paths. See section 2.1 of the plan.
import type { Catalog, Status } from './types';

const TIMEOUT_MS = 15_000;

export type ApiErrorKind = 'network' | 'server' | 'invalid';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;

  constructor(kind: ApiErrorKind, message: string) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
  }
}

function settings() {
  // Expo replaces these names when it builds, so they must be written out in full.
  const url = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_API_KEY;
  if (!url || !key) {
    throw new Error('EXPO_PUBLIC_API_URL and EXPO_PUBLIC_API_KEY are not set. See .env.example');
  }
  return { url, key };
}

async function getJson(path: string): Promise<unknown> {
  const { url, key } = settings();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let response: Response;
    let text: string;
    try {
      response = await fetch(`${url}${path}`, {
        headers: { apikey: key },
        signal: controller.signal,
      });
      text = await response.text();
    } catch (error) {
      throw new ApiError('network', String(error));
    }
    if (!response.ok) throw new ApiError('server', `Status ${response.status}`);
    try {
      return JSON.parse(text);
    } catch {
      throw new ApiError('invalid', 'The response is not JSON');
    }
  } finally {
    clearTimeout(timer);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export async function getStatus(): Promise<Status> {
  const body = await getJson('/rest/v1/rpc/get_status');
  if (!isRecord(body) || typeof body.revision !== 'string') {
    throw new ApiError('invalid', 'Unexpected status format');
  }
  return body as Status;
}

export async function getCatalog(): Promise<Catalog> {
  const body = await getJson('/rest/v1/rpc/get_catalog');
  if (
    !isRecord(body) ||
    body.schema !== 1 ||
    typeof body.revision !== 'string' ||
    !Array.isArray(body.categories) ||
    !Array.isArray(body.products) ||
    !isRecord(body.business)
  ) {
    throw new ApiError('invalid', 'Unexpected catalog format');
  }
  return body as Catalog;
}
