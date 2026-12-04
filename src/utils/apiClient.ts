let inMemoryStaffToken: string | null = null;
let inMemoryCustomerToken: string | null = null;

export function setStaffAuthToken(token: string | null) {
  inMemoryStaffToken = token;
}

export function getStaffAuthToken(): string | null {
  return inMemoryStaffToken;
}

export function setCustomerAuthToken(token: string | null) {
  inMemoryCustomerToken = token;
}

export function getCustomerAuthToken(): string | null {
  return inMemoryCustomerToken;
}

export async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryStaffToken) {
    headers.Authorization = `Bearer ${inMemoryStaffToken}`;
  }
  if (inMemoryCustomerToken) {
    headers['X-Customer-Authorization'] = `Bearer ${inMemoryCustomerToken}`;
  }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function customerApiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryCustomerToken) {
    headers['X-Customer-Authorization'] = `Bearer ${inMemoryCustomerToken}`;
  }
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
