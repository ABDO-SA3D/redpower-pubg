import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, 'session.secret');

export const SESSION_COOKIE_NAME = 'rp_session';
const SESSION_MAX_AGE_SEC = 14 * 24 * 60 * 60; // 14 days

export interface SessionUser {
  uid: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  role: 'admin' | 'customer';
  provider: 'local' | 'admin';
}

interface StoredAccount {
  uid: string;
  displayName: string;
  email: string;
  role: 'admin' | 'customer';
  salt: string;
  passwordHash: string;
  createdAtIso: string;
}

export interface PublicAccountSummary {
  uid: string;
  displayName: string;
  email: string;
  role: 'admin' | 'customer';
  createdAtIso: string;
}

export interface StoredStoreSettings {
  whatsappNumber: string;
  instapayAccount: string;
  instapayRecipient: string;
  ewalletNumber: string;
  ewalletRecipient: string;
}

export interface StoredCoupon {
  code: string;
  titleAr: string;
  discountEgp: number;
  minOrderEgp: number;
  descriptionAr: string;
  active: boolean;
  unlockCondition: 'all' | 'first_order' | 'vip_1000' | 'orders_count' | 'spend_amount';
  unlockTargetValue?: number;
}

export interface StoredReview {
  id: string;
  authorUid: string;
  nameAr: string;
  cityAr: string;
  packAr: string;
  deliveryMinutes: number;
  commentAr: string;
  rating: number;
  verifiedDateAr: string;
  createdAtIso: string;
  source: 'cloud';
}

export interface StoredOrder {
  orderNumber: string;
  ownerUid?: string;
  customerName?: string;
  customerPhone?: string;
  createdAtIso: string;
  updatedAtIso?: string;
  gameId?: 'pubg-global' | 'pubg-kr';
  gameTitleAr: string;
  playerId: string;
  playerName: string;
  packageId?: string;
  totalUc: number;
  totalEgp: number;
  itemsSummaryAr: string;
  paymentMethod: 'instapay' | 'ewallet';
  walletProvider: string;
  senderAccount: string;
  transferRef: string;
  receiptName: string;
  receiptPreviewUrl?: string;
  status: 'pending_review' | 'processing' | 'completed' | 'rejected';
  adminNote?: string;
  source?: 'cloud' | 'local';
}

interface PersistedDatabase {
  accounts: StoredAccount[];
  settings: StoredStoreSettings;
  orders: StoredOrder[];
  coupons: StoredCoupon[];
  reviews: StoredReview[];
}

const DEFAULT_SETTINGS: StoredStoreSettings = {
  whatsappNumber: '',
  instapayAccount: 'redpower15@instapay',
  instapayRecipient: 'Red Power Egypt Store',
  ewalletNumber: '01002349665',
  ewalletRecipient: 'Red Power للمدفوعات',
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let cachedSecret: string | null = null;
function getSessionSecret(): string {
  if (cachedSecret) return cachedSecret;
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    cachedSecret = process.env.SESSION_SECRET.trim();
    return cachedSecret;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) {
      cachedSecret = existing;
      return cachedSecret;
    }
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  cachedSecret = generated;
  return cachedSecret;
}

function loadDatabase(): PersistedDatabase {
  ensureDataDir();
  if (!fs.existsSync(STORE_FILE)) {
    return {
      accounts: [],
      settings: { ...DEFAULT_SETTINGS },
      orders: [],
      coupons: [],
      reviews: [],
    };
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
    return {
      accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    };
  } catch {
    return {
      accounts: [],
      settings: { ...DEFAULT_SETTINGS },
      orders: [],
      coupons: [],
      reviews: [],
    };
  }
}

function saveDatabase(db: PersistedDatabase): void {
  ensureDataDir();
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  if (!data || !sig) return null;
  const expected = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest('base64url');
  if (!constantTimeStringEqual(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as {
      uid?: string;
      displayName?: string;
      email?: string;
      role?: 'admin' | 'customer';
      provider?: 'local' | 'admin';
      exp?: number;
    };
    if (!parsed.uid || !parsed.email || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return {
      uid: parsed.uid,
      displayName: parsed.displayName || parsed.email,
      email: parsed.email,
      emailVerified: true,
      role: parsed.role === 'admin' ? 'admin' : 'customer',
      provider: parsed.role === 'admin' ? 'admin' : 'local',
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key) result[key] = decodeURIComponent(val);
  }
  return result;
}

export function getSessionFromCookieHeader(cookieHeader: string | undefined): SessionUser | null {
  const cookies = parseCookieHeader(cookieHeader);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return null;
  return verifyToken(rawToken);
}

export function createSessionCookieHeader(user: SessionUser, isSecure: boolean): string {
  const token = signToken({
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    provider: user.provider,
    exp: Date.now() + SESSION_MAX_AGE_SEC * 1000,
  });
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
  ];
  if (isSecure) attrs.push('Secure');
  return attrs.join('; ');
}

export function createClearSessionCookieHeader(isSecure: boolean): string {
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isSecure) attrs.push('Secure');
  return attrs.join('; ');
}

export const LEADER_ADMIN_EMAIL = 'saadabdo380@gmail.com';

export function isEmailAuthorizedAdmin(rawEmail: string): boolean {
  const email = rawEmail.trim().toLowerCase();
  if (!email) return false;
  if (email === LEADER_ADMIN_EMAIL) return true;
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (envEmail && email === envEmail) return true;
  const db = loadDatabase();
  return db.accounts.some((acc) => acc.role === 'admin' && acc.email.toLowerCase() === email);
}

export function getAdminCredentials(): { username: string; email: string; password: string } {
  const username = (process.env.ADMIN_USERNAME || 'redpower_admin').trim();
  const email = (process.env.ADMIN_EMAIL || 'admin@redpower.store').trim().toLowerCase();
  const password = (process.env.ADMIN_PASSWORD || 'RedPower@2026').trim();
  return { username, email, password };
}

export function authenticateAdmin(
  rawIdentifier: string,
  rawPassword: string,
): { ok: true; user: SessionUser } | { ok: false; errorAr: string } {
  const identifier = rawIdentifier.trim().toLowerCase();
  const password = rawPassword;
  if (!identifier || !password) {
    return { ok: false, errorAr: 'أدخل البريد الإلكتروني أو اسم المستخدم وكلمة المرور.' };
  }

  // 1. Check primary .env admin credentials (accepts username OR email)
  const expected = getAdminCredentials();
  const idMatch =
    constantTimeStringEqual(identifier, expected.username.toLowerCase()) ||
    constantTimeStringEqual(identifier, expected.email);
  const passMatch = constantTimeStringEqual(password, expected.password);
  if (idMatch && passMatch) {
    return {
      ok: true,
      user: {
        uid: 'admin-redpower',
        displayName: 'إدارة Red Power',
        email: expected.email,
        emailVerified: true,
        role: 'admin',
        provider: 'admin',
      },
    };
  }

  // 2. Check dashboard-created admin/staff accounts in store.json
  const db = loadDatabase();
  const staff = db.accounts.find(
    (acc) => acc.role === 'admin' && acc.email.toLowerCase() === identifier,
  );
  if (staff) {
    const candidateHash = hashPassword(password, staff.salt);
    if (constantTimeStringEqual(candidateHash, staff.passwordHash)) {
      return {
        ok: true,
        user: {
          uid: staff.uid,
          displayName: staff.displayName,
          email: staff.email,
          emailVerified: true,
          role: 'admin',
          provider: 'admin',
        },
      };
    }
  }

  return { ok: false, errorAr: 'بيانات الدخول غير صحيحة — تحقق من البريد وكلمة المرور.' };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function registerCustomerAccount(
  rawName: string,
  rawEmail: string,
  rawPassword: string,
): { ok: true; user: SessionUser } | { ok: false; errorAr: string } {
  const displayName = rawName.trim().replace(/\s+/g, ' ').slice(0, 80);
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  const password = rawPassword;

  if (displayName.length < 2) {
    return { ok: false, errorAr: 'اكتب اسمك الكامل (حرفين على الأقل).' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, errorAr: 'أدخل بريد إلكتروني صحيح.' };
  }
  if (password.length < 6 || password.length > 100) {
    return { ok: false, errorAr: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' };
  }

  const db = loadDatabase();
  if (db.accounts.some((acc) => acc.email === email)) {
    return {
      ok: false,
      errorAr: 'هذا البريد الإلكتروني مسجّل بالفعل — استخدم تبويب تسجيل الدخول.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const uid = `usr_${crypto.randomBytes(8).toString('hex')}`;

  db.accounts.push({
    uid,
    displayName,
    email,
    role: 'customer',
    salt,
    passwordHash,
    createdAtIso: new Date().toISOString(),
  });
  saveDatabase(db);

  return {
    ok: true,
    user: {
      uid,
      displayName,
      email,
      emailVerified: true,
      role: 'customer',
      provider: 'local',
    },
  };
}

export function listAllAccounts(): PublicAccountSummary[] {
  const db = loadDatabase();
  return db.accounts
    .map((acc) => ({
      uid: acc.uid,
      displayName: acc.displayName,
      email: acc.email,
      role: acc.role === 'admin' ? ('admin' as const) : ('customer' as const),
      createdAtIso: acc.createdAtIso,
    }))
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export function adminCreateAccount(
  rawName: string,
  rawEmail: string,
  rawPassword: string,
  rawRole: 'admin' | 'customer' = 'customer',
): { ok: true; account: PublicAccountSummary } | { ok: false; errorAr: string } {
  const displayName = rawName.trim().replace(/\s+/g, ' ').slice(0, 80);
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  const password = rawPassword;
  const role: 'admin' | 'customer' = rawRole === 'admin' ? 'admin' : 'customer';

  if (displayName.length < 2) {
    return { ok: false, errorAr: 'اكتب الاسم الكامل (حرفين على الأقل).' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, errorAr: 'أدخل بريد إلكتروني صحيح.' };
  }
  if (password.length < 6 || password.length > 100) {
    return { ok: false, errorAr: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' };
  }

  const db = loadDatabase();
  if (db.accounts.some((acc) => acc.email === email)) {
    return { ok: false, errorAr: 'هذا البريد الإلكتروني مسجّل بالفعل.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const uid = `${role === 'admin' ? 'adm' : 'usr'}_${crypto.randomBytes(8).toString('hex')}`;
  const createdAtIso = new Date().toISOString();

  db.accounts.push({
    uid,
    displayName,
    email,
    role,
    salt,
    passwordHash,
    createdAtIso,
  });
  saveDatabase(db);

  return {
    ok: true,
    account: { uid, displayName, email, role, createdAtIso },
  };
}

export function adminDeleteAccount(uid: string): PublicAccountSummary[] {
  const db = loadDatabase();
  db.accounts = db.accounts.filter((acc) => acc.uid !== uid);
  saveDatabase(db);
  return listAllAccounts();
}

export function adminUpdateAccountRole(
  uid: string,
  role: 'admin' | 'customer',
): PublicAccountSummary[] {
  const db = loadDatabase();
  db.accounts = db.accounts.map((acc) => (acc.uid === uid ? { ...acc, role } : acc));
  saveDatabase(db);
  return listAllAccounts();
}

export function loginCustomerAccount(
  rawEmail: string,
  rawPassword: string,
): { ok: true; user: SessionUser } | { ok: false; errorAr: string } {
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  const password = rawPassword;

  if (!email || !password) {
    return { ok: false, errorAr: 'أدخل البريد الإلكتروني وكلمة المرور.' };
  }

  const db = loadDatabase();
  const account = db.accounts.find((acc) => acc.email === email);
  if (!account) {
    return { ok: false, errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
  }

  const candidateHash = hashPassword(password, account.salt);
  if (!constantTimeStringEqual(candidateHash, account.passwordHash)) {
    return { ok: false, errorAr: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' };
  }

  return {
    ok: true,
    user: {
      uid: account.uid,
      displayName: account.displayName,
      email: account.email,
      emailVerified: true,
      role: account.role === 'admin' ? 'admin' : 'customer',
      provider: account.role === 'admin' ? 'admin' : 'local',
    },
  };
}

// ---------- Store Settings ----------

export function getStoreSettings(): StoredStoreSettings {
  return loadDatabase().settings;
}

export function saveStoreSettings(next: StoredStoreSettings): StoredStoreSettings {
  const db = loadDatabase();
  db.settings = {
    whatsappNumber: String(next.whatsappNumber ?? '').replace(/\D/g, '').slice(0, 20),
    instapayAccount:
      String(next.instapayAccount ?? '').trim().slice(0, 80) || DEFAULT_SETTINGS.instapayAccount,
    instapayRecipient:
      String(next.instapayRecipient ?? '').trim().slice(0, 80) || DEFAULT_SETTINGS.instapayRecipient,
    ewalletNumber:
      String(next.ewalletNumber ?? '').replace(/[^0-9+ ]/g, '').trim().slice(0, 24) ||
      DEFAULT_SETTINGS.ewalletNumber,
    ewalletRecipient:
      String(next.ewalletRecipient ?? '').trim().slice(0, 80) || DEFAULT_SETTINGS.ewalletRecipient,
  };
  saveDatabase(db);
  return db.settings;
}

// ---------- Orders ----------

export function getOrdersForSession(session: SessionUser | null): StoredOrder[] {
  if (!session) return [];
  const db = loadDatabase();
  if (session.role === 'admin') {
    return db.orders.slice().sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }
  return db.orders
    .filter((o) => o.ownerUid === session.uid)
    .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
}

export function createStoredOrder(order: StoredOrder): StoredOrder {
  const db = loadDatabase();
  const nowIso = new Date().toISOString();
  const safeOrder: StoredOrder = {
    ...order,
    status: 'pending_review',
    adminNote: '',
    createdAtIso: order.createdAtIso || nowIso,
    updatedAtIso: nowIso,
    source: 'cloud',
  };
  db.orders = [safeOrder, ...db.orders.filter((o) => o.orderNumber !== safeOrder.orderNumber)].slice(0, 500);
  saveDatabase(db);
  return safeOrder;
}

export function updateStoredOrderStatus(
  orderNumber: string,
  status: StoredOrder['status'],
  adminNote: string,
): StoredOrder | null {
  const db = loadDatabase();
  const idx = db.orders.findIndex((o) => o.orderNumber === orderNumber);
  if (idx === -1) return null;
  const updated: StoredOrder = {
    ...db.orders[idx],
    status,
    adminNote: adminNote.trim().slice(0, 240),
    updatedAtIso: new Date().toISOString(),
  };
  db.orders[idx] = updated;
  saveDatabase(db);
  return updated;
}

export function lookupPublicStoredOrder(orderNumber: string) {
  const normalized = orderNumber.trim().toUpperCase();
  const db = loadDatabase();
  const found = db.orders.find((o) => o.orderNumber === normalized);
  if (!found) return null;
  return {
    orderNumber: found.orderNumber,
    gameTitleAr: found.gameTitleAr,
    playerName: found.playerName,
    itemsSummaryAr: found.itemsSummaryAr,
    totalUc: found.totalUc,
    totalEgp: found.totalEgp,
    status: found.status,
    adminNote: found.adminNote ?? '',
    updatedAtIso: found.updatedAtIso || found.createdAtIso,
  };
}

// ---------- Coupons ----------

export function getStoredCoupons(): StoredCoupon[] {
  return loadDatabase().coupons;
}

export function upsertStoredCoupon(coupon: StoredCoupon): StoredCoupon[] {
  const db = loadDatabase();
  const code = coupon.code.trim().toUpperCase().slice(0, 20);
  const clean: StoredCoupon = {
    code,
    titleAr: coupon.titleAr.trim().slice(0, 80),
    discountEgp: Math.max(1, Math.min(5000, Math.round(Number(coupon.discountEgp) || 1))),
    minOrderEgp: Math.max(0, Math.min(100000, Math.round(Number(coupon.minOrderEgp) || 0))),
    descriptionAr: coupon.descriptionAr.trim().slice(0, 200),
    active: Boolean(coupon.active),
    unlockCondition:
      coupon.unlockCondition === 'first_order' ||
      coupon.unlockCondition === 'vip_1000' ||
      coupon.unlockCondition === 'orders_count' ||
      coupon.unlockCondition === 'spend_amount'
        ? coupon.unlockCondition
        : 'all',
    ...(typeof coupon.unlockTargetValue === 'number' &&
    Number.isFinite(coupon.unlockTargetValue) &&
    coupon.unlockTargetValue >= 1
      ? { unlockTargetValue: Math.min(1000000, Math.round(coupon.unlockTargetValue)) }
      : {}),
  };
  const exists = db.coupons.some((c) => c.code === code);
  db.coupons = exists
    ? db.coupons.map((c) => (c.code === code ? clean : c))
    : [clean, ...db.coupons];
  saveDatabase(db);
  return db.coupons;
}

export function deleteStoredCoupon(code: string): StoredCoupon[] {
  const db = loadDatabase();
  const normalized = code.trim().toUpperCase();
  db.coupons = db.coupons.filter((c) => c.code !== normalized);
  saveDatabase(db);
  return db.coupons;
}

// ---------- Reviews ----------

export function getStoredReviews(): StoredReview[] {
  return loadDatabase().reviews;
}

export function addStoredReview(input: {
  authorUid: string;
  nameAr: string;
  cityAr: string;
  packAr: string;
  deliveryMinutes: number;
  commentAr: string;
  rating: number;
}): StoredReview {
  const db = loadDatabase();
  const now = new Date();
  const rev: StoredReview = {
    id: `rev_${crypto.randomBytes(6).toString('hex')}`,
    authorUid: input.authorUid,
    nameAr: input.nameAr.trim().slice(0, 60),
    cityAr: input.cityAr.trim().slice(0, 40) || 'مصر',
    packAr: input.packAr.trim().slice(0, 40) || '660 UC',
    deliveryMinutes: Math.max(1, Math.min(60, Math.round(Number(input.deliveryMinutes) || 10))),
    commentAr: input.commentAr.trim().slice(0, 280),
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    verifiedDateAr: now.toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    createdAtIso: now.toISOString(),
    source: 'cloud',
  };
  db.reviews = [rev, ...db.reviews].slice(0, 100);
  saveDatabase(db);
  return rev;
}

export function deleteStoredReview(reviewId: string): StoredReview[] {
  const db = loadDatabase();
  db.reviews = db.reviews.filter((r) => r.id !== reviewId);
  saveDatabase(db);
  return db.reviews;
}
