/**
 * Verifies Firebase Authentication ID tokens (Google sign-in) on the server. Only the Firebase project id is needed:
 * the token's signature is checked against Google's public keys, so no service-account key is required here.
 * Env: FIREBASE_PROJECT_ID (falls back to NEXT_PUBLIC_FIREBASE_PROJECT_ID).
 */
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const APP = 'bl-site';

export async function verifyGoogleIdToken(idToken: string) {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw Object.assign(new Error('sign-in is not configured (FIREBASE_PROJECT_ID)'), { status: 503 });
  const app = getApps().find((a) => a.name === APP) || initializeApp({ projectId }, APP);
  const t = await getAuth(app).verifyIdToken(idToken);
  if (!t.email || t.email_verified === false) throw Object.assign(new Error('this Google account has no verified email'), { status: 403 });
  return { uid: t.uid, email: t.email, name: (t.name as string) || t.email.split('@')[0], picture: (t.picture as string) || null };
}
