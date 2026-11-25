import { authService } from './auth.service';

export class HttpError extends Error {
  readonly status: number;
  readonly body?: unknown;

  constructor(message: string, status: number, body?: unknown) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...authService.authHeaders(),
    ...(options.headers as Record<string, string> ?? {}),
  };

  const res = await fetch(url, { ...options, headers });

  if (res.status === 401) {
    authService.logout();
    window.location.href = '/login';
    throw new HttpError('No autenticado', 401);
  }

  if (res.status === 403) {
    throw new HttpError('Acceso denegado', 403);
  }

  if (res.status === 429) {
    throw new HttpError('Demasiados intentos. Intente más tarde.', 429);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new HttpError(
      body?.message ?? `Error ${res.status}`,
      res.status,
      body,
    );
  }

  return res.json() as Promise<T>;
}

export const httpClient = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body: unknown) =>
    request<T>(url, { method: 'POST', body: JSON.stringify(body) }),
};
