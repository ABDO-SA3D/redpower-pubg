import { initializeApp } from 'firebase/app';
import type { Auth, GoogleAuthProvider, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ADMIN_EMAILS,
  BOOTSTRAPPED_ADMIN_EMAIL,
  isAdminAppUser,
  type AppUser,
} from './auth';

export { ADMIN_EMAILS, BOOTSTRAPPED_ADMIN_EMAIL };

const app = initializeApp(firebaseConfig);

// Pin Firestore to the user's primary `(default)` database in `red-power-pubg`
// so platform syncs of firebase-applet-config.json never divert reads/writes to an empty named DB.
export const ACTIVE_FIRESTORE_DATABASE_ID =
  (import.meta.env?.VITE_FIRESTORE_DATABASE_ID as string | undefined)?.trim() || '(default)';

export const db = getFirestore(app, ACTIVE_FIRESTORE_DATABASE_ID);

// Firebase Auth is loaded lazily on demand so anonymous visitors never
// download firebase/auth, iframe.js, or apis.google.com on initial page load.
let cachedAuth: Auth | null = null;
let cachedGoogleProvider: GoogleAuthProvider | null = null;

async function loadFirebaseAuth() {
  const mod = await import('firebase/auth');
  if (!cachedAuth) {
    cachedAuth = mod.getAuth(app);
  }
  if (!cachedGoogleProvider) {
    cachedGoogleProvider = new mod.GoogleAuthProvider();
    cachedGoogleProvider.setCustomParameters({ prompt: 'select_account' });
  }
  return { mod, auth: cachedAuth, googleProvider: cachedGoogleProvider };
}

export function isAdminUser(user: User | AppUser | null): boolean {
  if (!user) return false;
  if ('role' in user) {
    return isAdminAppUser(user);
  }
  if (!user.email || !user.emailVerified) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
}

export function firebaseUserToAppUser(user: User): AppUser {
  const email = user.email ?? null;
  const admin = Boolean(email && user.emailVerified && ADMIN_EMAILS.includes(email.toLowerCase()));
  const provider = user.providerData.some((info) => info.providerId === 'google.com')
    ? 'google'
    : 'firebase';
  return {
    uid: user.uid,
    displayName: user.displayName ?? (email ? email.split('@')[0] : null),
    email,
    emailVerified: user.emailVerified,
    role: admin ? 'admin' : 'customer',
    provider,
  };
}

export async function subscribeAuthState(
  callback: (user: User | null) => void,
): Promise<() => void> {
  const { mod, auth } = await loadFirebaseAuth();
  return mod.onAuthStateChanged(auth, callback);
}

const FB_AUTH_HINT_STORAGE_KEY = 'red_power_fb_auth_hint_v1';

function markFirebaseAuthHint(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FB_AUTH_HINT_STORAGE_KEY, '1');
  } catch {
    // Ignore storage access errors
  }
}

export async function signInWithGooglePopup(): Promise<User | null> {
  const { mod, auth, googleProvider } = await loadFirebaseAuth();
  try {
    const result = await mod.signInWithPopup(auth, googleProvider);
    markFirebaseAuthHint();
    return result.user;
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked') {
      markFirebaseAuthHint();
      await mod.signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

export async function createEmailAccount(
  displayName: string,
  email: string,
  password: string,
): Promise<void> {
  const { mod, auth } = await loadFirebaseAuth();
  const credential = await mod.createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await mod.updateProfile(credential.user, { displayName: displayName.trim().slice(0, 80) });
    await mod.sendEmailVerification(credential.user);
  } finally {
    await mod.signOut(auth);
  }
}

export async function signInWithEmailPassword(email: string, password: string): Promise<void> {
  const { mod, auth } = await loadFirebaseAuth();
  const credential = await mod.signInWithEmailAndPassword(auth, email.trim(), password);
  if (credential.user.emailVerified) {
    markFirebaseAuthHint();
    return;
  }

  try {
    await mod.sendEmailVerification(credential.user);
  } finally {
    await mod.signOut(auth);
  }
  throw new Error('redpower/email-not-verified');
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  try {
    const { mod, auth } = await loadFirebaseAuth();
    const result = await mod.getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export function formatFirebaseAuthErrorAr(error: unknown): string | null {
  const authError = error as { code?: string; message?: string };
  const code = authError?.code ?? authError?.message ?? '';
  if (code === 'redpower/email-not-verified') {
    return 'فعّل بريدك من رسالة التحقق أولاً. أرسلنا لك رابط التفعيل ويمكنك تسجيل الدخول بعد تأكيده.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'هذا النطاق';
    return `أضف النطاق (${host}) إلى Firebase Authentication ضمن Authorized domains ثم أعد المحاولة.`;
  }
  if (code === 'auth/email-already-in-use') {
    return 'هذا البريد مسجل بالفعل. جرّب تسجيل الدخول بدلاً من إنشاء حساب جديد.';
  }
  if (code === 'auth/invalid-email') {
    return 'صيغة البريد الإلكتروني غير صحيحة.';
  }
  if (code === 'auth/weak-password') {
    return 'كلمة المرور ضعيفة؛ استخدم 6 أحرف على الأقل.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'طريقة تسجيل الدخول هذه غير مفعّلة في Firebase Authentication.';
  }
  if (code === 'auth/too-many-requests') {
    return 'محاولات كثيرة؛ انتظر قليلاً ثم حاول مرة أخرى.';
  }
  if (code === 'auth/network-request-failed') {
    return 'تعذر الاتصال بخدمة تسجيل الدخول — تحقق من الإنترنت وحاول مرة أخرى.';
  }
  if (code === 'auth/popup-blocked') {
    return 'المتصفح حظر نافذة Google — اسمح بالنوافذ المنبثقة وحاول مرة أخرى.';
  }
  return 'تعذر تسجيل الدخول حالياً. تحقق من بياناتك وإعدادات Firebase ثم حاول مرة أخرى.';
}

export async function signOutAccount(): Promise<void> {
  const { mod, auth } = await loadFirebaseAuth();
  await mod.signOut(auth);
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  const currentUser = cachedAuth?.currentUser ?? null;
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ? `${currentUser.uid.slice(0, 6)}…` : null,
      emailVerified: currentUser?.emailVerified ?? false,
      isAnonymous: currentUser?.isAnonymous ?? false,
    },
    operationType,
    path,
  };
}

export async function getCurrentFirebaseIdToken(): Promise<string | null> {
  try {
    const user = cachedAuth?.currentUser ?? null;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  if (import.meta.env.DEV) {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo = logFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}
