import { sessionAccessToken } from '@/lib/auth/session';
import { API_ROOT } from '@/lib/config';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export function formatApiError(error: unknown) {
  return error instanceof Error ? error.message : 'Đã có lỗi. Hãy thử lại.';
}

async function send(path: string, init: RequestInit, token: string | null) {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    return await fetch(API_ROOT + path, { ...init, headers });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError('Không kết nối được tới Soạn Đề Thi. Kiểm tra mạng rồi thử lại.', 0);
  }
}

async function request<T>(path: string, init: RequestInit, auth: boolean): Promise<T> {
  const token = auth ? await sessionAccessToken() : null;
  let response = await send(path, init, token);
  if (response.status === 401 && token && !init.signal?.aborted) {
    const fresh = await sessionAccessToken(token);
    if (fresh && fresh !== token) response = await send(path, init, fresh);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(
      typeof data?.error === 'string' ? data.error : 'Máy chủ chưa xử lý được yêu cầu. Hãy thử lại.',
      response.status,
      data?.code,
    );
  }
  return data as T;
}

type Options = { auth?: boolean; signal?: AbortSignal };
export function requestJson<T>(method: string, path: string, body?: unknown, { auth = true, signal }: Options = {}) {
  return request<T>(path, {
    method,
    signal,
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
  }, auth);
}

export function postForm<T>(path: string, body: FormData, { auth = true, signal }: Options = {}) {
  return request<T>(path, { method: 'POST', body, signal }, auth);
}
