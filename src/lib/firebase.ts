import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const OWNER_EMAIL = 'knightsacademy3@gmail.com';
export const ADMIN_EMAILS = ['erasafe6@gmail.com', 'knightsacademy3@gmail.com'] as const;
export const ADMIN_EMAIL = OWNER_EMAIL;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export { app };

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export function isRunningInIframe(): boolean {
  try {
    return typeof window !== 'undefined' && window.self !== window.top;
  } catch {
    return true;
  }
}

export interface ParsedAuthError {
  code: string;
  message: string;
  needsNewTabOrRedirect: boolean;
}

export function parseAuthError(err: unknown): ParsedAuthError {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');

  switch (code) {
    case 'auth/popup-blocked':
      return {
        code,
        message: 'حجب المتصفح النافذة المنبثقة لتسجيل الدخول بحساب Google.',
        needsNewTabOrRedirect: true,
      };
    case 'auth/popup-closed-by-user':
      return {
        code,
        message:
          'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية، أو منع المتصفح التواصل مع النافذة المنبثقة داخل هذا الإطار.',
        needsNewTabOrRedirect: true,
      };
    case 'auth/cancelled-popup-request':
      return {
        code,
        message: 'تم إلغاء الطلب السابق لفتح نافذة جديدة. يرجى المحاولة مرة واحدة والانتظار.',
        needsNewTabOrRedirect: false,
      };
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/internal-error':
      return {
        code,
        message:
          'بيئة العرض المدمجة الحالية تقيد النوافذ المنبثقة أو ملفات الجلسة. يمكنك فتح المنصة في تبويب مستقل لإتمام التسجيل فوراً.',
        needsNewTabOrRedirect: true,
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message: 'النطاق الحالي غير مضاف في قائمة النطاقات المصرح بها لمصادقة Firebase.',
        needsNewTabOrRedirect: false,
      };
    case 'auth/network-request-failed':
      return {
        code,
        message: 'تعذر الاتصال بخوادم Google للمصادقة. تحقق من اتصال الإنترنت ثم أعد المحاولة.',
        needsNewTabOrRedirect: false,
      };
    case 'auth/user-disabled':
      return {
        code,
        message: 'تم تعطيل هذا الحساب. يرجى التواصل مع إدارة منصة Safe Era.',
        needsNewTabOrRedirect: false,
      };
    default:
      return {
        code,
        message: rawMessage || 'تعذر إتمام تسجيل الدخول. يرجى المحاولة مرة أخرى.',
        needsNewTabOrRedirect: isRunningInIframe(),
      };
  }
}

export async function signInWithGoogle() {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Fallback to default SDK persistence if localStorage is restricted
  }
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithGoogleRedirect() {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    // Ignore storage persistence fallback error
  }
  return signInWithRedirect(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export function isUserAdmin(user: User | null): boolean {
  const email = user?.email?.trim().toLowerCase();
  return Boolean(
    user &&
      email &&
      (ADMIN_EMAILS as readonly string[]).includes(email) &&
      user.emailVerified,
  );
}

export const PLATFORM_OWNER_EMAILS = ['erasafe6@gmail.com', 'knightsacademy3@gmail.com'] as const;

export function isPlatformOwner(user: User | null): boolean {
  if (!user) return false;
  const email = user.email?.trim().toLowerCase();
  return Boolean(
    email &&
      (PLATFORM_OWNER_EMAILS as readonly string[]).includes(email) &&
      user.emailVerified,
  );
}

export { getRedirectResult, onAuthStateChanged, serverTimestamp, updateProfile };
export type { User };
