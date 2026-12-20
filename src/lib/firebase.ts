import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  getAuth,
  getRedirectResult,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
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

export async function createEmailAccount(
  displayName: string,
  email: string,
  password: string,
): Promise<void> {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  try {
    await updateProfile(credential.user, { displayName: displayName.trim().slice(0, 80) });
    await sendEmailVerification(credential.user);
  } finally {
    await signOut(auth);
  }
}

export async function signInWithEmailPassword(email: string, password: string): Promise<void> {
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  if (credential.user.emailVerified) return;

  try {
    await sendEmailVerification(credential.user);
  } finally {
    await signOut(auth);
  }
  throw new Error('redpower/email-not-verified');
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
