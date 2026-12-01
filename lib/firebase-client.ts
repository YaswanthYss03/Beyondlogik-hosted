'use client';
/**
 * Google sign-in in the browser, through Firebase Authentication. Firebase is loaded only when someone actually signs in.
 * The Google account is verified once by our server (/api/auth/session), which sets the site's own session cookie; the
 * Firebase session is then dropped, so there is one source of truth for "who is signed in".
 * Env (public): NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_APP_ID.
 */
export interface SiteUser { uid: string; name: string; email: string; picture: string | null }
export interface Me { user: SiteUser | null; admin: string[] }

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const signInConfigured = () => !!(config.apiKey && config.authDomain && config.projectId);

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(path, {
    method: init.method || (init.body === undefined ? 'GET' : 'POST'),
    credentials: 'same-origin',
    headers: init.body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  let j: Record<string, unknown> = {};
  try { j = await r.json(); } catch { /* empty */ }
  if (!r.ok) throw Object.assign(new Error((j.error as string) || `request failed (${r.status})`), { status: r.status });
  return j as T;
}

export const whoAmI = () => api<Me>('/api/auth/session');

export async function signInWithGoogle(): Promise<Me> {
  if (!signInConfigured()) throw new Error('Google sign-in is not set up yet');
  const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup, signOut }] = await Promise.all([import('firebase/app'), import('firebase/auth')]);
  const app = getApps().find((a) => a.name === 'bl') || initializeApp(config, 'bl');
  const auth = getAuth(app);
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  let cred;
  try { cred = await signInWithPopup(auth, provider); }
  catch (e) {
    const code = (e as { code?: string }).code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') throw Object.assign(new Error('Sign-in was cancelled'), { cancelled: true });
    if (code === 'auth/popup-blocked') throw new Error('Your browser blocked the sign-in window. Allow pop-ups for this site and try again.');
    throw new Error('Google sign-in failed. Please try again.');
  }
  const idToken = await cred.user.getIdToken();
  const me = await api<Me>('/api/auth/session', { body: { idToken } });
  signOut(auth).catch(() => {});
  return me;
}

export const signOutSite = () => api('/api/auth/session', { method: 'DELETE' });
