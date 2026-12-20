import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { AppUser } from './auth';

const app = initializeApp(firebaseConfig);

// CRITICAL: Pass the provisioned named database ID explicitly
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'saadabdo380@gmail.com';
export const ADMIN_EMAILS: readonly string[] = [BOOTSTRAPPED_ADMIN_EMAIL];

export function isAdminUser(user: User | AppUser | null): boolean {
  if (!user) return false;
  if ('role' in user && user.role === 'admin') return true;
  if (!user.email || !user.emailVerified) return false;
  return ADMIN_EMAILS.includes(user.email.toLowerCase());
}

export function firebaseUserToAppUser(user: User): AppUser {
  const email = user.email ?? null;
  const admin = Boolean(email && user.emailVerified && ADMIN_EMAILS.includes(email.toLowerCase()));
  return {
    uid: user.uid,
    displayName: user.displayName ?? (email ? email.split('@')[0] : null),
    email,
    emailVerified: user.emailVerified,
    role: admin ? 'admin' : 'customer',
    provider: 'google',
  };
}

export async function signInWithGooglePopup(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    throw error;
  }
}

export async function consumeGoogleRedirectResult(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch {
    return null;
  }
}

export function formatFirebaseAuthErrorAr(error: unknown): string | null {
  const code = (error as { code?: string })?.code ?? '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'هذا النطاق';
    return `تسجيل الدخول بـ Google يتطلب إضافة النطاق (${host}) في Firebase Authorized Domains — يمكنك الآن تسجيل الدخول أو إنشاء حساب بالبريد الإلكتروني وكلمة المرور مباشرة.`;
  }
  if (code === 'auth/operation-not-allowed') {
    return 'مزود تسجيل الدخول بـ Google غير مفعّل في إعدادات Firebase — استخدم البريد الإلكتروني وكلمة المرور.';
  }
  if (code === 'auth/network-request-failed') {
    return 'تعذر الاتصال بخوادم Google — تأكد من اتصالك بالإنترنت وحاول مرة أخرى.';
  }
  if (code === 'auth/popup-blocked') {
    return 'المتصفح حظر النافذة المنبثقة — اسمح بالنوافذ المنبثقة أو استخدم البريد الإلكتروني وكلمة المرور.';
  }
  return 'تعذر تسجيل الدخول بحساب Google حالياً — يمكنك التسجيل بالبريد الإلكتروني وكلمة المرور فوراً.';
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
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
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ? `${auth.currentUser.uid.slice(0, 6)}…` : null,
      emailVerified: auth.currentUser?.emailVerified ?? false,
      isAnonymous: auth.currentUser?.isAnonymous ?? false,
    },
    operationType,
    path,
  };
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): FirestoreErrorInfo {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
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
