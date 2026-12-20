import type { AppUser } from '../lib/auth';
import type {
  CouponOffer,
  CustomerReview,
  OrderStatus,
  PublicTrackingRecord,
  StoreOrder,
  StoreSettings,
} from '../utils/storeData';

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; errorAr?: string };
  if (!res.ok) {
    throw new Error(data.errorAr || 'حدث خطأ أثناء الاتصال بالخادم — حاول مرة أخرى.');
  }
  return data;
}

export async function fetchLocalSession(): Promise<{ user: AppUser | null; isAdmin: boolean }> {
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
  await apiJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
}

export async function syncFirebaseSession(
  idToken: string,
): Promise<{ user: AppUser | null; isAdmin: boolean }> {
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
  try {
    const data = await apiJson<{ ok: boolean; settings: StoreSettings }>('/api/store/settings');
    return data.settings ?? null;
  } catch {
    return null;
  }
}

export async function saveServerStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
  const data = await apiJson<{ ok: boolean; settings: StoreSettings }>('/api/store/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return data.settings;
}

export async function fetchServerOrders(): Promise<StoreOrder[]> {
  try {
    const data = await apiJson<{ ok: boolean; orders: StoreOrder[] }>('/api/orders');
    return Array.isArray(data.orders) ? data.orders : [];
  } catch {
    return [];
  }
}

export async function createServerOrder(order: StoreOrder): Promise<StoreOrder> {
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
): Promise<StoreOrder> {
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
  try {
    const res = await fetch(`/api/orders/track/${encodeURIComponent(orderNumber.trim().toUpperCase())}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { record?: PublicTrackingRecord } | null;
    return data?.record ?? null;
  } catch {
    return null;
  }
}

export async function fetchServerCoupons(): Promise<CouponOffer[]> {
  try {
    const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>('/api/coupons');
    return Array.isArray(data.coupons) ? data.coupons : [];
  } catch {
    return [];
  }
}

export async function saveServerCoupon(coupon: CouponOffer): Promise<CouponOffer[]> {
  const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>('/api/coupons', {
    method: 'PUT',
    body: JSON.stringify(coupon),
  });
  return data.coupons;
}

export async function deleteServerCoupon(code: string): Promise<CouponOffer[]> {
  const data = await apiJson<{ ok: boolean; coupons: CouponOffer[] }>(
    `/api/coupons/${encodeURIComponent(code)}`,
    { method: 'DELETE' },
  );
  return data.coupons;
}

export async function fetchServerReviews(): Promise<CustomerReview[]> {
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
  const data = await apiJson<{ ok: boolean; accounts: ManagedAccountRecord[] }>('/api/admin/accounts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.accounts;
}

export async function deleteManagedAccount(uid: string): Promise<ManagedAccountRecord[]> {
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
  const data = await apiJson<{ ok: boolean; reviews: CustomerReview[] }>(
    `/api/reviews/${encodeURIComponent(reviewId)}`,
    { method: 'DELETE' },
  );
  return data.reviews;
}
