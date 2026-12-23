import type { AppUser } from '../lib/auth';
import type {
  CouponOffer,
  CustomerReview,
  OrderStatus,
  PublicTrackingRecord,
  StoreOrder,
  StoreSettings,
} from '../utils/storeData';

const STATIC_ONLY_HOST_PATTERNS: readonly RegExp[] = [
  /^(?:www\.)?redpowe\.app$/i,
  /\.github\.io$/i,
  /\.web\.app$/i,
  /\.firebaseapp\.com$/i,
  /\.pages\.dev$/i,
];

export interface LocalApiDetectionInput {
  hostname?: string;
  apiBaseUrl?: string;
  staticHostFlag?: string;
}

/**
 * Pure helper determining whether the optional Express `/api/*` backend is reachable.
 * Prevents 404 console/network errors when the app is deployed as a static bundle
 * (e.g. GitHub Pages / Firebase Hosting / Cloudflare Pages) without a separate API host.
 */
export function shouldUseLocalApi(input: LocalApiDetectionInput): boolean {
  const base = (input.apiBaseUrl ?? '').trim();
  if (base.length > 0) return true;
  if ((input.staticHostFlag ?? '').trim().toLowerCase() === 'true') return false;
  const host = (input.hostname ?? '').trim().toLowerCase();
  if (!host) return false;
  return !STATIC_ONLY_HOST_PATTERNS.some((pattern) => pattern.test(host));
}

function getApiBaseUrl(): string {
  const raw = (import.meta.env?.VITE_API_BASE_URL as string | undefined) ?? '';
  return raw.trim().replace(/\/+$/, '');
}

let runtimeApiUnavailable = false;

export function isLocalBackendAvailable(): boolean {
  if (runtimeApiUnavailable) return false;
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  return shouldUseLocalApi({
    hostname,
    apiBaseUrl: getApiBaseUrl(),
    staticHostFlag: import.meta.env?.VITE_STATIC_HOST as string | undefined,
  });
}

function resolveApiUrl(path: string): string {
  const base = getApiBaseUrl();
  return base ? `${base}${path}` : path;
}

function createTimeoutSignal(timeoutMs = 5000): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(timeoutMs);
  }
  return undefined;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const res = await fetch(resolveApiUrl(url), {
    credentials: getApiBaseUrl() ? 'include' : 'same-origin',
    signal: init?.signal ?? createTimeoutSignal(5000),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');

  // If a static host returns 404 or SPA HTML for a GET /api/* call, trip the circuit breaker
  // so no further noisy 404 requests fire during this session.
  if (method === 'GET' && (res.status === 404 || !isJson)) {
    runtimeApiUnavailable = true;
    throw new Error('API_UNAVAILABLE');
  }

  const data = (isJson ? await res.json().catch(() => ({})) : {}) as T & {
    ok?: boolean;
    errorAr?: string;
  };
  if (!res.ok) {
    throw new Error(data.errorAr || 'حدث خطأ أثناء الاتصال بالخادم — حاول مرة أخرى.');
  }
  return data;
}

export async function fetchLocalSession(): Promise<{ user: AppUser | null; isAdmin: boolean }> {
  if (!isLocalBackendAvailable()) return { user: null, isAdmin: false };
  try {
    const data = await apiJson<{ user: AppUser | null; isAdmin: boolean }>('/api/auth/me');
    return { user: data.user ?? null, isAdmin: Boolean(data.isAdmin) };
  } catch {
    return { user: null, isAdmin: false };
  }
}

export async function registerLocalAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user: AppUser; isAdmin: boolean }> {
  if (!isLocalBackendAvailable()) {
    throw new Error('إنشاء الحساب على الاستضافة الثابتة يتم عبر Google أو Firebase.');
  }
  const data = await apiJson<{ ok: boolean; user: AppUser; isAdmin: boolean }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return { user: data.user, isAdmin: Boolean(data.isAdmin) };
}

export async function loginLocalAccount(input: {
  email: string;
  password: string;
}): Promise<{ user: AppUser; isAdmin: boolean }> {
  if (!isLocalBackendAvailable()) {
    throw new Error('تسجيل الدخول على الاستضافة الثابتة يتم عبر حساب Google.');
  }
  const data = await apiJson<{ ok: boolean; user: AppUser; isAdmin: boolean }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return { user: data.user, isAdmin: Boolean(data.isAdmin) };
}

export async function loginAdminWithPassword(input: {
  username: string;
  password: string;
}): Promise<{ user: AppUser; isAdmin: boolean }> {
  if (!isLocalBackendAvailable()) {
    throw new Error('تسجيل دخول الأدمن على الاستضافة الثابتة يتم عبر حساب Google المعتمد.');
  }
  const data = await apiJson<{ ok: boolean; user: AppUser; isAdmin: boolean }>(
    '/api/auth/admin/login',
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return { user: data.user, isAdmin: Boolean(data.isAdmin) };
}

export async function logoutLocalSession(): Promise<void> {
  if (!isLocalBackendAvailable()) return;
  try {
    await apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  } catch {
    // Ignore when static host has no local session cookie
  }
}

export async function syncFirebaseSession(
  idToken: string,
): Promise<{ user: AppUser | null; isAdmin: boolean }> {
  if (!isLocalBackendAvailable()) return { user: null, isAdmin: false };
  try {
    const data = await apiJson<{ ok: boolean; user: AppUser; isAdmin: boolean }>(
      '/api/auth/firebase-sync',
      {
        method: 'POST',
        body: JSON.stringify({ idToken }),
      },
    );
    return { user: data.user ?? null, isAdmin: Boolean(data.isAdmin) };
  } catch {
    return { user: null, isAdmin: false };
  }
}

export async function fetchServerStoreSettings(): Promise<StoreSettings | null> {
  if (!isLocalBackendAvailable()) return null;
  try {
    const data = await apiJson<{ ok: boolean; settings: StoreSettings }>('/api/store/settings');
    return data.settings ?? null;
  } catch {
    return null;
  }
}

export async function saveServerStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
  if (!isLocalBackendAvailable()) return settings;
  const data = await apiJson<{ ok: boolean; settings: StoreSettings }>('/api/store/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return data.settings;
}

export async function fetchServerOrders(): Promise<StoreOrder[]> {
  if (!isLocalBackendAvailable()) return [];
  try {
    const data = await apiJson<{ ok: boolean; orders: StoreOrder[] }>('/api/orders');
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function createServerOrder(order: StoreOrder): Promise<StoreOrder> {
  if (!isLocalBackendAvailable()) return order;
  const data = await apiJson<{ ok: boolean; order: StoreOrder }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
  return data.order;
}

export async function updateServerOrderStatus(
  orderNumber: string,
  status: OrderStatus,
  adminNote: string,
): Promise<StoreOrder | null> {
  if (!isLocalBackendAvailable()) return null;
  const data = await apiJson<{ ok: boolean; order: StoreOrder }>(
    `/api/orders/${encodeURIComponent(orderNumber)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, adminNote }),
    },
  );
  return data.order;
}

export async function lookupServerOrderTracking(
  orderNumber: string,
): Promise<PublicTrackingRecord | null> {
  if (!isLocalBackendAvailable()) return null;
  try {
    const res = await fetch(
      resolveApiUrl(`/api/orders/track/${encodeURIComponent(orderNumber.trim().toUpperCase())}`),
      {
        headers: { Accept: 'application/json' },
        signal: createTimeoutSignal(5000),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { record?: PublicTrackingRecord } | null;
    return data?.record ?? null;
  } catch {
    return null;
  }
}

export async function fetchServerCoupons(): Promise<CouponOffer[]> {
  if (!isLocalBackendAvailable()) return [];
  try {
    const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>('/api/coupons');
    return Array.isArray(data.coupons) ? data.coupons : [];
  } catch {
    return [];
  }
}

export async function saveServerCoupon(coupon: CouponOffer): Promise<CouponOffer[]> {
  if (!isLocalBackendAvailable()) return [];
  const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>('/api/coupons', {
    method: 'PUT',
    body: JSON.stringify(coupon),
  });
  return data.coupons;
}

export async function deleteServerCoupon(code: string): Promise<CouponOffer[]> {
  if (!isLocalBackendAvailable()) return [];
  const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>(
    `/api/coupons/${encodeURIComponent(code)}`,
    { method: 'DELETE' },
  );
  return data.coupons;
}

export async function fetchServerReviews(): Promise<CustomerReview[]> {
  if (!isLocalBackendAvailable()) return [];
  try {
    const data = await apiJson<{ ok: boolean; reviews: CustomerReview[] }>('/api/reviews');
    return Array.isArray(data.reviews) ? data.reviews : [];
  } catch {
    return [];
  }
}

export async function createServerReview(input: {
  nameAr: string;
  cityAr: string;
  packAr: string;
  deliveryMinutes: number;
  commentAr: string;
  rating: number;
}): Promise<CustomerReview> {
  if (!isLocalBackendAvailable()) {
    throw new Error('إضافة التقييمات على الاستضافة الثابتة تتم عبر حساب Google المرتبط بـ Firebase.');
  }
  const data = await apiJson<{ ok: boolean; review: CustomerReview }>('/api/reviews', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.review;
}

export interface ManagedAccountRecord {
  uid: string;
  displayName: string;
  email: string;
  role: 'admin' | 'customer';
  createdAtIso: string;
}

export async function fetchManagedAccounts(): Promise<ManagedAccountRecord[]> {
  if (!isLocalBackendAvailable()) return [];
  try {
    const data = await apiJson<{ ok: boolean; accounts: ManagedAccountRecord[] }>('/api/admin/accounts');
    return Array.isArray(data.accounts) ? data.accounts : [];
  } catch {
    return [];
  }
}

export async function createManagedAccount(input: {
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'customer';
}): Promise<ManagedAccountRecord[]> {
  if (!isLocalBackendAvailable()) {
    throw new Error('إدارة الحسابات المحلية غير متاحة على GitHub Pages — يتم استخدام حسابات Firebase.');
  }
  const data = await apiJson<{ ok: boolean; accounts: ManagedAccountRecord[] }>('/api/admin/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.accounts;
}

export async function deleteManagedAccount(uid: string): Promise<ManagedAccountRecord[]> {
  if (!isLocalBackendAvailable()) {
    throw new Error('إدارة الحسابات المحلية غير متاحة على GitHub Pages — يتم استخدام حسابات Firebase.');
  }
  const data = await apiJson<{ ok: boolean; accounts: ManagedAccountRecord[] }>(
    `/api/admin/accounts/${encodeURIComponent(uid)}`,
    { method: 'DELETE' },
  );
  return data.accounts;
}

export async function updateManagedAccountRole(
  uid: string,
  role: 'admin' | 'customer',
): Promise<ManagedAccountRecord[]> {
  if (!isLocalBackendAvailable()) {
    throw new Error('إدارة الحسابات المحلية غير متاحة على GitHub Pages — يتم استخدام حسابات Firebase.');
  }
  const data = await apiJson<{ ok: boolean; accounts: ManagedAccountRecord[] }>(
    `/api/admin/accounts/${encodeURIComponent(uid)}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  );
  return data.accounts;
}

export async function deleteServerReview(reviewId: string): Promise<CustomerReview[]> {
  if (!isLocalBackendAvailable()) return [];
  const data = await apiJson<{ ok: boolean; reviews: CustomerReview[] }>(
    `/api/reviews/${encodeURIComponent(reviewId)}`,
    { method: 'DELETE' },
  );
  return data.reviews;
}
