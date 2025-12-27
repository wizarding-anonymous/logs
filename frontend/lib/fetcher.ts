export class ApiError extends Error {
  status: number;
  body: string;
  constructor(message: string, status: number, body: string) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

export async function apiFetch<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}${url}`, {
    credentials: 'include',
    ...init,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new ApiError(`API ${res.status} ${res.statusText}`, res.status, body);
  }
  if (res.status === 204) return null as any;
  return res.json();
}

