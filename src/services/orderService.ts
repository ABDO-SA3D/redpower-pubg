import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  db,
  handleFirestoreError,
  logFirestoreError,
  OperationType,
} from '../lib/firebase';
import { lookupServerOrderTracking } from './localApi';
import {
  DEFAULT_SITE_CONTENT,
  DEFAULT_STORE_SETTINGS,
  ORDER_NUMBER_PATTERN,
  PUBG_ID_PATTERN,
  restoreOriginalHeroIfSeoOverride,
  type CouponOffer,
  type CouponUnlockCondition,
  type CustomerReview,
  type OrderStatus,
  type PaymentMethodId,
  type PublicTrackingRecord,
  type SiteContentConfig,
  type StoreOrder,
  type StoreSettings,
} from '../utils/storeData';

const DEFAULT_FIRESTORE_TIMEOUT_MS = 6000;

function withTimeout<T>(promise: Promise<T>, timeoutMs = DEFAULT_FIRESTORE_TIMEOUT_MS): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('FIRESTORE_TIMEOUT')), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

const MAX_RECEIPT_DATA_URL_LEN = 210000;

/**
 * Compresses an uploaded receipt image into a compact JPEG data URL (< 210KB)
 * using adaptive dimension/quality passes so phone screenshots fit Firestore bounds.
 */
export function compressReceiptImage(file: File): Promise<string> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => resolve('');
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve('');
      img.onload = () => {
        const attempts: Array<{ maxDim: number; quality: number }> = [
          { maxDim: 800, quality: 0.7 },
          { maxDim: 640, quality: 0.6 },
          { maxDim: 560, quality: 0.48 },
          { maxDim: 480, quality: 0.36 },
          { maxDim: 400, quality: 0.28 },
        ];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve('');
          return;
        }
        for (const attempt of attempts) {
          let { width, height } = img;
          if (width > attempt.maxDim || height > attempt.maxDim) {
            const ratio = Math.min(attempt.maxDim / width, attempt.maxDim / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }
          canvas.width = width;
          canvas.height = height;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', attempt.quality);
          if (compressed.startsWith('data:image/jpeg') && compressed.length <= MAX_RECEIPT_DATA_URL_LEN) {
            resolve(compressed);
            return;
          }
        }
        resolve('');
      };
      img.src = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  });
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function mapDocToStoreOrder(data: Record<string, unknown>): StoreOrder {
  return {
    orderNumber: String(data.orderNumber ?? ''),
    ownerUid: String(data.ownerUid ?? ''),
    customerName: String(data.customerName ?? 'عميل Red Power'),
    customerPhone:
      typeof data.customerPhone === 'string' && data.customerPhone.trim().length > 0
        ? data.customerPhone.trim()
        : undefined,
    createdAtIso: timestampToIso(data.createdAt),
    updatedAtIso: timestampToIso(data.updatedAt),
    gameId: data.gameId === 'pubg-kr' ? 'pubg-kr' : 'pubg-global',
    gameTitleAr: String(data.gameTitleAr ?? 'ببجي العالمية'),
    playerId: String(data.playerId ?? ''),
    playerName: String(data.playerName ?? ''),
    packageId: String(data.packageId ?? 'uc-660'),
    totalUc: Number(data.totalUc ?? 0),
    totalEgp: Number(data.totalEgp ?? 0),
    itemsSummaryAr: String(data.itemsSummaryAr ?? ''),
    paymentMethod: data.paymentMethod === 'ewallet' ? 'ewallet' : 'instapay',
    walletProvider: String(data.walletProvider ?? 'InstaPay'),
    senderAccount: String(data.senderAccount ?? ''),
    transferRef: String(data.transferRef ?? ''),
    receiptName: String(data.receiptName ?? ''),
    receiptPreviewUrl:
      typeof data.receiptThumb === 'string' && data.receiptThumb.length > 0
        ? data.receiptThumb
        : undefined,
    status: (['pending_review', 'processing', 'completed', 'rejected'].includes(
      String(data.status),
    )
      ? data.status
      : 'pending_review') as OrderStatus,
    adminNote: String(data.adminNote ?? ''),
    source: 'cloud',
  };
}

export async function syncUserProfile(
  user: User,
  defaultPubgId?: string,
): Promise<string> {
  if (!user.emailVerified || !user.email) return '';
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeName = (user.displayName || user.email.split('@')[0] || 'عميل').trim().slice(0, 80) || 'عميل';
  const safePubgId = defaultPubgId?.trim();
  if (safePubgId && !PUBG_ID_PATTERN.test(safePubgId)) {
    throw new Error('رقم PUBG ID يجب أن يتكون من 8 إلى 12 رقماً.');
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: safeName,
        email: user.email.trim().toLowerCase().slice(0, 120),
        defaultPubgId: safePubgId ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return safePubgId ?? '';
    }

    const storedPubgId = snap.data()?.defaultPubgId;
    const linkedPubgId =
      typeof storedPubgId === 'string' && PUBG_ID_PATTERN.test(storedPubgId)
        ? storedPubgId
        : '';
    if (safePubgId !== undefined && safePubgId !== linkedPubgId) {
      await updateDoc(ref, {
        displayName: safeName,
        defaultPubgId: safePubgId,
        updatedAt: serverTimestamp(),
      });
    }
    return safePubgId ?? linkedPubgId;
  } catch (error) {
    logFirestoreError(error, OperationType.WRITE, userPath);
    throw error;
  }
}

export interface CreateCloudOrderInput {
  orderNumber: string;
  ownerUid: string;
  customerName: string;
  customerPhone?: string;
  gameId: 'pubg-global' | 'pubg-kr';
  gameTitleAr: string;
  playerId: string;
  playerName: string;
  packageId: string;
  itemsSummaryAr: string;
  totalUc: number;
  totalEgp: number;
  paymentMethod: PaymentMethodId;
  walletProvider: string;
  senderAccount: string;
  transferRef: string;
  receiptName: string;
  receiptThumb: string;
}

export interface CreateGuestOrderInput {
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  gameId: 'pubg-global' | 'pubg-kr';
  gameTitleAr: string;
  playerId: string;
  playerName: string;
  packageId: string;
  itemsSummaryAr: string;
  totalUc: number;
  totalEgp: number;
  paymentMethod: PaymentMethodId;
  walletProvider: string;
  senderAccount: string;
  transferRef: string;
  receiptName: string;
  receiptThumb: string;
}

/**
 * Atomically writes both `/orders/{orderNumber}` (private proof) and
 * `/orderTracking/{orderNumber}` (PII-free public lookup mirror) in one batch.
 */
export async function createOrderInFirestore(input: CreateCloudOrderInput): Promise<void> {
  if (!ORDER_NUMBER_PATTERN.test(input.orderNumber)) {
    throw new Error('رقم الطلب غير صالح.');
  }

  const orderPath = `orders/${input.orderNumber}`;
  const trackingPath = `orderTracking/${input.orderNumber}`;
  const batch = writeBatch(db);
  const nowTs = serverTimestamp();

  const safeCustomerName = input.customerName.trim().slice(0, 80) || 'عميل Red Power';
  const safeCustomerPhone = (input.customerPhone ?? '')
    .replace(/[^0-9+ ]/g, '')
    .trim()
    .slice(0, 24);
  const safeSender = input.senderAccount.trim().slice(0, 80);
  const safeRef = input.transferRef.trim().slice(0, 80);
  const safeReceiptName = input.receiptName.trim().slice(0, 140) || 'receipt.jpg';
  const safeThumb = input.receiptThumb.slice(0, MAX_RECEIPT_DATA_URL_LEN);

  batch.set(doc(db, 'orders', input.orderNumber), {
    orderNumber: input.orderNumber,
    ownerUid: input.ownerUid,
    customerName: safeCustomerName,
    ...(safeCustomerPhone ? { customerPhone: safeCustomerPhone } : {}),
    gameId: input.gameId,
    gameTitleAr: input.gameTitleAr.slice(0, 60),
    playerId: input.playerId,
    playerName: input.playerName.slice(0, 64),
    packageId: input.packageId.slice(0, 32),
    itemsSummaryAr: input.itemsSummaryAr.slice(0, 140),
    totalUc: Math.round(input.totalUc),
    totalEgp: Math.round(input.totalEgp),
    paymentMethod: input.paymentMethod,
    walletProvider: input.walletProvider.slice(0, 40),
    senderAccount: safeSender,
    transferRef: safeRef,
    receiptName: safeReceiptName,
    receiptThumb: safeThumb,
    status: 'pending_review',
    adminNote: '',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  batch.set(doc(db, 'orderTracking', input.orderNumber), {
    orderNumber: input.orderNumber,
    ownerUid: input.ownerUid,
    gameTitleAr: input.gameTitleAr.slice(0, 60),
    playerName: input.playerName.slice(0, 64),
    itemsSummaryAr: input.itemsSummaryAr.slice(0, 140),
    totalUc: Math.round(input.totalUc),
    totalEgp: Math.round(input.totalEgp),
    status: 'pending_review',
    adminNote: '',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${orderPath} + ${trackingPath}`);
  }
}

/**
 * Atomically writes a guest order (`isGuest: true`, `ownerUid: null`, `status: 'pending_review'`)
 * to `/orders/{orderNumber}` and `/orderTracking/{orderNumber}` so it appears in the admin dashboard.
 */
export async function createGuestOrderInFirestore(input: CreateGuestOrderInput): Promise<void> {
  if (!ORDER_NUMBER_PATTERN.test(input.orderNumber)) {
    throw new Error('رقم الطلب غير صالح.');
  }

  const orderPath = `orders/${input.orderNumber}`;
  const trackingPath = `orderTracking/${input.orderNumber}`;
  const batch = writeBatch(db);
  const nowTs = serverTimestamp();

  const safeCustomerName = input.customerName.trim().slice(0, 80) || 'ضيف Red Power';
  const safeCustomerPhone = (input.customerPhone ?? '')
    .replace(/[^0-9+ ]/g, '')
    .trim()
    .slice(0, 24);
  const safeSender = input.senderAccount.trim().slice(0, 80);
  const safeRef = input.transferRef.trim().slice(0, 80);
  const safeReceiptName = input.receiptName.trim().slice(0, 140) || 'receipt.jpg';
  const safeThumb = input.receiptThumb.slice(0, MAX_RECEIPT_DATA_URL_LEN);

  batch.set(doc(db, 'orders', input.orderNumber), {
    orderNumber: input.orderNumber,
    ownerUid: null,
    isGuest: true,
    customerName: safeCustomerName,
    ...(safeCustomerPhone ? { customerPhone: safeCustomerPhone } : {}),
    gameId: input.gameId,
    gameTitleAr: input.gameTitleAr.slice(0, 60),
    playerId: input.playerId,
    playerName: input.playerName.slice(0, 64),
    packageId: input.packageId.slice(0, 32),
    itemsSummaryAr: input.itemsSummaryAr.slice(0, 140),
    totalUc: Math.round(input.totalUc),
    totalEgp: Math.round(input.totalEgp),
    paymentMethod: input.paymentMethod,
    walletProvider: input.walletProvider.slice(0, 40),
    senderAccount: safeSender,
    transferRef: safeRef,
    receiptName: safeReceiptName,
    receiptThumb: safeThumb,
    status: 'pending_review',
    adminNote: '',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  batch.set(doc(db, 'orderTracking', input.orderNumber), {
    orderNumber: input.orderNumber,
    ownerUid: null,
    isGuest: true,
    gameTitleAr: input.gameTitleAr.slice(0, 60),
    playerName: input.playerName.slice(0, 64),
    itemsSummaryAr: input.itemsSummaryAr.slice(0, 140),
    totalUc: Math.round(input.totalUc),
    totalEgp: Math.round(input.totalEgp),
    status: 'pending_review',
    adminNote: '',
    createdAt: nowTs,
    updatedAt: nowTs,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${orderPath} + ${trackingPath}`);
  }
}

export function subscribeCustomerOrders(
  uid: string,
  onOrders: (orders: StoreOrder[]) => void,
  onError?: (messageAr: string) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), where('ownerUid', '==', uid), limit(40));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToStoreOrder(d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
      onOrders(list);
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      onOrders([]);
      onError?.('تعذر مزامنة طلباتك السحابية حالياً — جاري عرض الطلبات المحفوظة محلياً.');
    },
  );
}

export function subscribeAllAdminOrders(
  onOrders: (orders: StoreOrder[]) => void,
  onError?: (messageAr: string) => void,
): Unsubscribe {
  const path = 'orders';
  const q = query(collection(db, path), limit(80));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToStoreOrder(d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
      onOrders(list);
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, path);
      onOrders([]);
      onError?.('تعذر تحميل الطلبات السحابية — تأكد من تسجيل الدخول بحساب الأدمن المعتمد.');
    },
  );
}

export async function updateOrderStatusInFirestore(
  orderNumber: string,
  status: OrderStatus,
  adminNote: string,
): Promise<void> {
  const orderPath = `orders/${orderNumber}`;
  const orderRef = doc(db, 'orders', orderNumber);
  const trackingRef = doc(db, 'orderTracking', orderNumber);
  const batch = writeBatch(db);
  const nowTs = serverTimestamp();
  const safeNote = adminNote.trim().slice(0, 240);

  batch.update(orderRef, {
    status,
    adminNote: safeNote,
    updatedAt: nowTs,
  });

  try {
    const trackingSnap = await getDoc(trackingRef);
    if (trackingSnap.exists()) {
      batch.update(trackingRef, {
        status,
        adminNote: safeNote,
        updatedAt: nowTs,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, orderPath);
  }
}

/**
 * PII-free public status lookup strictly by exact orderNumber document ID.
 */
export async function lookupPublicOrderTracking(
  rawCode: string,
): Promise<PublicTrackingRecord | null> {
  const normalized = rawCode.trim().toUpperCase();
  if (!ORDER_NUMBER_PATTERN.test(normalized)) {
    return null;
  }
  const serverRecord = await lookupServerOrderTracking(normalized);
  if (serverRecord) {
    return serverRecord;
  }
  const path = `orderTracking/${normalized}`;
  try {
    const snap = await withTimeout(getDoc(doc(db, 'orderTracking', normalized)));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      orderNumber: String(data.orderNumber ?? normalized),
      gameTitleAr: String(data.gameTitleAr ?? 'ببجي العالمية'),
      playerName: String(data.playerName ?? ''),
      itemsSummaryAr: String(data.itemsSummaryAr ?? ''),
      totalUc: Number(data.totalUc ?? 0),
      totalEgp: Number(data.totalEgp ?? 0),
      status: (['pending_review', 'processing', 'completed', 'rejected'].includes(
        String(data.status),
      )
        ? data.status
        : 'pending_review') as OrderStatus,
      adminNote: String(data.adminNote ?? ''),
      updatedAtIso: timestampToIso(data.updatedAt),
    };
  } catch (error) {
    logFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function orderNumberExistsInTracking(orderNumber: string): Promise<boolean> {
  const normalized = orderNumber.trim().toUpperCase();
  if (!ORDER_NUMBER_PATTERN.test(normalized)) return false;
  try {
    const snap = await withTimeout(getDoc(doc(db, 'orderTracking', normalized)));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------- Cloud Coupons (/coupons/{code}) ----------

function mapDocToCoupon(data: Record<string, unknown>, fallbackCode: string): CouponOffer {
  const rawCond = String(data.unlockCondition ?? 'all');
  const unlockCondition: CouponUnlockCondition =
    rawCond === 'first_order' ||
    rawCond === 'vip_1000' ||
    rawCond === 'orders_count' ||
    rawCond === 'spend_amount'
      ? rawCond
      : 'all';
  const targetVal =
    typeof data.unlockTargetValue === 'number' && Number.isFinite(data.unlockTargetValue)
      ? Math.round(data.unlockTargetValue)
      : undefined;
  return {
    code: String(data.code ?? fallbackCode).toUpperCase(),
    titleAr: String(data.titleAr ?? ''),
    discountEgp: Number(data.discountEgp ?? 0),
    minOrderEgp: Number(data.minOrderEgp ?? 0),
    descriptionAr: String(data.descriptionAr ?? ''),
    active: Boolean(data.active),
    unlockCondition,
    ...(targetVal ? { unlockTargetValue: targetVal } : {}),
  };
}

export function subscribeCloudCoupons(
  onCoupons: (coupons: CouponOffer[]) => void,
  onError?: () => void,
): Unsubscribe {
  const q = query(collection(db, 'coupons'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToCoupon(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => a.code.localeCompare(b.code));
      onCoupons(list);
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, 'coupons');
      onError?.();
    },
  );
}

export async function upsertCouponInFirestore(
  coupon: CouponOffer,
  isNew: boolean,
): Promise<void> {
  const code = coupon.code.trim().toUpperCase();
  const ref = doc(db, 'coupons', code);
  const nowTs = serverTimestamp();
  const hasTarget =
    typeof coupon.unlockTargetValue === 'number' &&
    Number.isFinite(coupon.unlockTargetValue) &&
    coupon.unlockTargetValue >= 1;
  const targetVal = hasTarget
    ? Math.min(1000000, Math.round(coupon.unlockTargetValue!))
    : undefined;
  const baseFields = {
    code,
    titleAr: coupon.titleAr.trim().slice(0, 80),
    discountEgp: Math.max(1, Math.min(5000, Math.round(coupon.discountEgp))),
    minOrderEgp: Math.max(0, Math.min(100000, Math.round(coupon.minOrderEgp))),
    descriptionAr: coupon.descriptionAr.trim().slice(0, 200),
    active: Boolean(coupon.active),
    unlockCondition: coupon.unlockCondition,
  };
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...baseFields,
        ...(targetVal !== undefined ? { unlockTargetValue: targetVal } : {}),
        createdAt: nowTs,
        updatedAt: nowTs,
      });
    } else {
      await updateDoc(ref, {
        ...baseFields,
        ...(targetVal !== undefined
          ? { unlockTargetValue: targetVal }
          : { unlockTargetValue: deleteField() }),
        updatedAt: nowTs,
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, `coupons/${code}`);
  }
}

export async function deleteCouponInFirestore(code: string): Promise<void> {
  const normalized = code.trim().toUpperCase();
  try {
    await deleteDoc(doc(db, 'coupons', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${normalized}`);
  }
}

// ---------- Cloud Reviews (/reviews/{reviewId}) ----------

function formatReviewDateAr(value: unknown): string {
  if (value instanceof Timestamp) {
    try {
      return value.toDate().toLocaleDateString('ar-EG', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'مؤخراً';
    }
  }
  return 'مؤخراً';
}

export function subscribeCloudReviews(
  onReviews: (reviews: CustomerReview[]) => void,
  onError?: () => void,
): Unsubscribe {
  const q = query(collection(db, 'reviews'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
            nameAr: String(data.nameAr ?? 'عميل Red Power'),
            cityAr: String(data.cityAr ?? 'مصر'),
            packAr: String(data.packAr ?? 'شدات UC'),
            deliveryMinutes: Math.max(1, Math.min(60, Number(data.deliveryMinutes ?? 10))),
            commentAr: String(data.commentAr ?? ''),
            rating: Math.max(1, Math.min(5, Math.round(Number(data.rating ?? 5)))),
            verifiedDateAr: formatReviewDateAr(data.createdAt),
            createdSort: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0,
            source: 'cloud' as const,
          };
        })
        .sort((a, b) => b.createdSort - a.createdSort)
        .map(({ createdSort: _cs, ...rest }) => rest);
      onReviews(list);
    },
    (error) => {
      logFirestoreError(error, OperationType.LIST, 'reviews');
      onError?.();
    },
  );
}

export interface CreateReviewInput {
  authorUid: string;
  nameAr: string;
  cityAr: string;
  packAr: string;
  deliveryMinutes: number;
  commentAr: string;
  rating: number;
}

export async function createReviewInFirestore(input: CreateReviewInput): Promise<void> {
  try {
    await addDoc(collection(db, 'reviews'), {
      authorUid: input.authorUid,
      nameAr: input.nameAr.trim().slice(0, 60),
      cityAr: input.cityAr.trim().slice(0, 40),
      packAr: input.packAr.trim().slice(0, 40),
      deliveryMinutes: Math.max(1, Math.min(60, Math.round(input.deliveryMinutes))),
      commentAr: input.commentAr.trim().slice(0, 280),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'reviews');
  }
}

export async function deleteReviewInFirestore(reviewId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
  }
}

// ---------- Cloud Store Settings (/settings/store) ----------

export function subscribeStoreSettings(
  onSettings: (settings: StoreSettings) => void,
  onError?: () => void,
): Unsubscribe {
  const ref = doc(db, 'settings', 'store');
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onSettings({ ...DEFAULT_STORE_SETTINGS });
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      onSettings({
        whatsappNumber: String(data.whatsappNumber ?? ''),
        instapayAccount:
          String(data.instapayAccount ?? '').trim() || DEFAULT_STORE_SETTINGS.instapayAccount,
        instapayRecipient:
          String(data.instapayRecipient ?? '').trim() || DEFAULT_STORE_SETTINGS.instapayRecipient,
        ewalletNumber:
          String(data.ewalletNumber ?? '').trim() || DEFAULT_STORE_SETTINGS.ewalletNumber,
        ewalletRecipient:
          String(data.ewalletRecipient ?? '').trim() || DEFAULT_STORE_SETTINGS.ewalletRecipient,
      });
    },
    (error) => {
      logFirestoreError(error, OperationType.GET, 'settings/store');
      onError?.();
    },
  );
}

export async function saveStoreSettingsInFirestore(settings: StoreSettings): Promise<void> {
  const ref = doc(db, 'settings', 'store');
  try {
    await setDoc(ref, {
      whatsappNumber: settings.whatsappNumber.replace(/\D/g, '').slice(0, 20),
      instapayAccount: settings.instapayAccount.trim().slice(0, 80),
      instapayRecipient: settings.instapayRecipient.trim().slice(0, 80),
      ewalletNumber: settings.ewalletNumber.replace(/[^0-9+ ]/g, '').trim().slice(0, 24),
      ewalletRecipient: settings.ewalletRecipient.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/store');
  }
}

// ---------- Cloud Site Content (/settings/siteContent) ----------

export function subscribeSiteContent(
  onContent: (content: SiteContentConfig) => void,
  onError?: () => void,
  options?: { autoCleanSeoHero?: boolean },
): Unsubscribe {
  const ref = doc(db, 'settings', 'siteContent');
  let cleanedOnce = false;
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onContent({ ...DEFAULT_SITE_CONTENT });
        return;
      }
      const data = snapshot.data() as Record<string, unknown>;
      const rawConfig = data.config;
      if (rawConfig && typeof rawConfig === 'object') {
        const merged: SiteContentConfig = {
          ...DEFAULT_SITE_CONTENT,
          ...(rawConfig as Partial<SiteContentConfig>),
          siteImages: {
            ...DEFAULT_SITE_CONTENT.siteImages,
            ...((rawConfig as Partial<SiteContentConfig>).siteImages ?? {}),
          },
          packageOverrides: {
            ...DEFAULT_SITE_CONTENT.packageOverrides,
            ...((rawConfig as Partial<SiteContentConfig>).packageOverrides ?? {}),
          },
          customPackages: Array.isArray((rawConfig as Partial<SiteContentConfig>).customPackages)
            ? (rawConfig as SiteContentConfig).customPackages
            : DEFAULT_SITE_CONTENT.customPackages,
        };
        const { config: normalized, restored } = restoreOriginalHeroIfSeoOverride(merged);
        if (restored && options?.autoCleanSeoHero && !cleanedOnce) {
          cleanedOnce = true;
          void saveSiteContentInFirestore(normalized).catch(() => {});
        }
        onContent(normalized);
      }
    },
    (error) => {
      logFirestoreError(error, OperationType.GET, 'settings/siteContent');
      onError?.();
    },
  );
}

export async function saveSiteContentInFirestore(content: SiteContentConfig): Promise<void> {
  const ref = doc(db, 'settings', 'siteContent');
  try {
    await setDoc(ref, {
      config: content,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/siteContent');
  }
}

// ---------- Lazy One-Shot Public Fetchers (Zero Persistent Listen/channel Hangs) ----------

export async function fetchCloudCouponsOnce(
  timeoutMs = DEFAULT_FIRESTORE_TIMEOUT_MS,
): Promise<CouponOffer[] | null> {
  try {
    const q = query(collection(db, 'coupons'), limit(50));
    const snapshot = await withTimeout(getDocs(q), timeoutMs);
    return snapshot.docs
      .map((d) => mapDocToCoupon(d.data() as Record<string, unknown>, d.id))
      .sort((a, b) => a.code.localeCompare(b.code));
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, 'coupons');
    return null;
  }
}

export async function fetchCloudReviewsOnce(
  timeoutMs = DEFAULT_FIRESTORE_TIMEOUT_MS,
): Promise<CustomerReview[]> {
  try {
    const q = query(collection(db, 'reviews'), limit(50));
    const snapshot = await withTimeout(getDocs(q), timeoutMs);
    return snapshot.docs
      .map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : undefined,
          nameAr: String(data.nameAr ?? 'عميل Red Power'),
          cityAr: String(data.cityAr ?? 'مصر'),
          packAr: String(data.packAr ?? 'شدات UC'),
          deliveryMinutes: Math.max(1, Math.min(60, Number(data.deliveryMinutes ?? 10))),
          commentAr: String(data.commentAr ?? ''),
          rating: Math.max(1, Math.min(5, Math.round(Number(data.rating ?? 5)))),
          verifiedDateAr: formatReviewDateAr(data.createdAt),
          createdSort: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : 0,
          source: 'cloud' as const,
        };
      })
      .sort((a, b) => b.createdSort - a.createdSort)
      .map(({ createdSort: _cs, ...rest }) => rest);
  } catch (error) {
    logFirestoreError(error, OperationType.LIST, 'reviews');
    return [];
  }
}

export async function fetchStoreSettingsOnce(
  timeoutMs = DEFAULT_FIRESTORE_TIMEOUT_MS,
): Promise<StoreSettings | null> {
  try {
    const snapshot = await withTimeout(getDoc(doc(db, 'settings', 'store')), timeoutMs);
    if (!snapshot.exists()) return null;
    const data = snapshot.data() as Record<string, unknown>;
    return {
      whatsappNumber: String(data.whatsappNumber ?? ''),
      instapayAccount:
        String(data.instapayAccount ?? '').trim() || DEFAULT_STORE_SETTINGS.instapayAccount,
      instapayRecipient:
        String(data.instapayRecipient ?? '').trim() || DEFAULT_STORE_SETTINGS.instapayRecipient,
      ewalletNumber:
        String(data.ewalletNumber ?? '').trim() || DEFAULT_STORE_SETTINGS.ewalletNumber,
      ewalletRecipient:
        String(data.ewalletRecipient ?? '').trim() || DEFAULT_STORE_SETTINGS.ewalletRecipient,
    };
  } catch (error) {
    logFirestoreError(error, OperationType.GET, 'settings/store');
    return null;
  }
}

export async function fetchSiteContentOnce(
  timeoutMs = DEFAULT_FIRESTORE_TIMEOUT_MS,
): Promise<SiteContentConfig | null> {
  try {
    const snapshot = await withTimeout(getDoc(doc(db, 'settings', 'siteContent')), timeoutMs);
    if (!snapshot.exists()) return null;
    const data = snapshot.data() as Record<string, unknown>;
    const rawConfig = data.config;
    if (!rawConfig || typeof rawConfig !== 'object') return null;
    const merged: SiteContentConfig = {
      ...DEFAULT_SITE_CONTENT,
      ...(rawConfig as Partial<SiteContentConfig>),
      siteImages: {
        ...DEFAULT_SITE_CONTENT.siteImages,
        ...((rawConfig as Partial<SiteContentConfig>).siteImages ?? {}),
      },
      packageOverrides: {
        ...DEFAULT_SITE_CONTENT.packageOverrides,
        ...((rawConfig as Partial<SiteContentConfig>).packageOverrides ?? {}),
      },
      customPackages: Array.isArray((rawConfig as Partial<SiteContentConfig>).customPackages)
        ? (rawConfig as SiteContentConfig).customPackages
        : DEFAULT_SITE_CONTENT.customPackages,
    };
    return restoreOriginalHeroIfSeoOverride(merged).config;
  } catch (error) {
    logFirestoreError(error, OperationType.GET, 'settings/siteContent');
    return null;
  }
}
