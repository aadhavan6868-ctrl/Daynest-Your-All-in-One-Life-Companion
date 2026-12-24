import { initializeApp } from 'firebase/app';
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
  type User,
} from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Keep users signed in across reloads on both phone and laptop when storage is available
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback silently to Firebase default persistence if localStorage is restricted
});

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const PUBLISHED_WEB_APP_URL = 'https://daynest-your-all-in-one-life-companion.ai.studio';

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
    providerInfo: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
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

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on nonexistent test doc still proves Firestore connectivity
    return true;
  }
}

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return typeof cap?.isNativePlatform === 'function' && cap.isNativePlatform();
}

export function isEmbeddedWebView(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isNativeCapacitorApp()) return true;
  const ua = navigator.userAgent || '';
  const isAndroidWebView = /; wv\)/i.test(ua);
  const isIosInAppWebView = /(iPhone|iPod|iPad).*AppleWebKit(?!.*Safari)/i.test(ua);
  return isAndroidWebView || isIosInAppWebView;
}

export function isInIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain') {
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return `Google Sign-In is not authorized for "${hostname}" yet. Open Daynest in Chrome/Safari using the web link, or add "${hostname}" under Firebase Authentication → Authorized domains.`;
    }
    return `This domain ("${hostname || 'unknown'}") is not authorized for Google Sign-In. Add it in Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in pop-up. Please allow pop-ups for this site and try again.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'The sign-in window was closed before finishing. Tap Sign in to try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'A sign-in window is already open. Please finish or close it and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Could not reach Google because of a network error. Check your internet connection and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is currently disabled in Firebase Authentication settings.';
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/operation-not-supported-in-this-environment') {
    return 'This browser blocks required storage for sign-in. Enable cookies or open Daynest in Chrome/Safari.';
  }
  if (code === 'auth/disallowed-useragent') {
    return 'Google blocks sign-in inside embedded app browsers. Please open Daynest in Chrome or Safari to sign in.';
  }
  if (code) {
    return `Google Sign-In failed (${code}). Please try again or open Daynest in Chrome/Safari.`;
  }
  return error instanceof Error
    ? `Google Sign-In failed: ${error.message}`
    : 'Google Sign-In failed. Please try again.';
}

export function subscribeToAuth(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function completeRedirectSignIn(): Promise<User | null> {
  const result = await getRedirectResult(auth);
  return result?.user ?? null;
}

export async function signInWithGoogle(): Promise<{ user: User | null; redirected: boolean }> {
  if (isEmbeddedWebView()) {
    const err = new Error('Google blocks sign-in inside embedded app WebViews.') as Error & { code?: string };
    err.code = 'auth/disallowed-useragent';
    throw err;
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { user: result.user, redirected: false };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';

    // Outside iframes (e.g. mobile Chrome/Safari or installed PWA), fall back to redirect when popups are blocked
    const canFallbackToRedirect =
      !isInIframe() &&
      (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment');

    if (canFallbackToRedirect) {
      await signInWithRedirect(auth, googleProvider);
      return { user: null, redirected: true };
    }
    throw err;
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export type { User };

