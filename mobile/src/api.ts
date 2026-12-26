export type Request = <T>(path: `/api/${string}`, method?: string, payload?: unknown, signal?: AbortSignal) => Promise<T>;

export function createApi(base: string, getToken: () => Promise<string | null>, send = fetch): Request {
  const origin = new URL(base);
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) {
    throw new Error('The API must be configured with an HTTPS origin.');
  }
  return async <T>(path: `/api/${string}`, method = 'GET', payload?: unknown, signal?: AbortSignal) => {
    const url = new URL(path, origin);
    if (url.origin !== origin.origin || !url.pathname.startsWith('/api/')) throw new Error('Invalid API endpoint.');
    const token = await getToken();
    if (!token) throw new Error('Your session is unavailable. Reconnect or sign in again.');
    const controller = new AbortController();
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel);
    const timeout = setTimeout(cancel, 15_000);
    try {
      const response = await send(url.toString(), {
        method, signal: controller.signal, redirect: 'error',
        headers: { Authorization: `Bearer ${token}`, ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }) },
        body: payload === undefined ? undefined : JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { message?: unknown } | null;
        throw new Error(typeof body?.message === 'string' ? body.message : `Request failed (${response.status}).`);
      }
      return (response.status === 204 ? undefined : await response.json()) as T;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', cancel);
    }
  };
}
