import type {
  GameRecord,
} from './types';

export const ADMIN_API_BASE = '/api/admin';
export const ADMIN_TOKEN_KEY = 'nexus.admin.token';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getGamesFromResponse(payload: unknown): GameRecord[] | null {
  if (Array.isArray(payload)) return payload as GameRecord[];
  if (!isRecord(payload)) return null;

  const { data, games } = payload;
  if (Array.isArray(data)) return data as GameRecord[];
  if (Array.isArray(games)) return games as GameRecord[];

  if (isRecord(data) && Array.isArray(data.data)) {
    return data.data as GameRecord[];
  }

  return null;
}

export type RequestOutcome<T> =
  | { ok: true; value: T }
  | { ok: false; error: unknown };

export async function captureRequest<T>(request: Promise<T>): Promise<RequestOutcome<T>> {
  try {
    return { ok: true, value: await request };
  } catch (error) {
    return { ok: false, error };
  }
}

export async function adminRequest<T>(
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const requestTimeoutMs = 20000;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${ADMIN_API_BASE}${normalizedPath}`;
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');

  if (init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(requestTimeoutMs),
    });
  } catch (requestError) {
    if (requestError instanceof DOMException && requestError.name === 'TimeoutError') {
      throw new Error('The dashboard request took too long (20 seconds). The server may be waking up; please try again.');
    }
    throw new Error(`Could not reach the dashboard API proxy at ${url}. Check that the frontend server is running.`);
  }

  const responseText = await response.text();
  let body: unknown = {};
  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch {
      throw new Error(`Laravel returned a non-JSON response (HTTP ${response.status}). Check the Render logs.`);
    }
  }

  if (!response.ok) {
    const responseBody = isRecord(body) ? body : {};
    const message = [responseBody.message, responseBody.error]
      .find((value): value is string => typeof value === 'string');
    throw new Error(`[${response.status}] ${message || response.statusText || 'The API request failed.'}`);
  }
  return body as T;
}
