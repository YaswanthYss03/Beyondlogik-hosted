'use client';
import { useState } from 'react';
import { signInConfigured, signInWithGoogle, signOutSite } from '@/lib/firebase-client';

export default function AdminSignIn({ email }: { email: string | null }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    setBusy(true); setErr(null);
    try {
      const me = await signInWithGoogle();
      if (!me.admin.length) setErr(`${me.user?.email} has no admin access. Ask an owner to add it.`);
      else location.reload();
    } catch (e) { if (!(e as { cancelled?: boolean }).cancelled) setErr((e as Error).message); }
    finally { setBusy(false); }
  };
  return (
    <main className="adm-signin">
      <div className="adm-signin-card">
        <img src="/img/logo-wordmark.webp" alt="Beyondlogik" width={180} height={30} />
        <h1>Admin</h1>
        <p>Sign in with the Google account that has access to the Beyondlogik admin.</p>
        {email && !err && <p className="adm-warn">{email} has no admin access. Sign in with another account.</p>}
        {err && <p className="adm-warn">{err}</p>}
        {signInConfigured() ? (
          <button type="button" className="adm-google" onClick={go} disabled={busy}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-3.9-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" /></svg>
            {busy ? 'Signing in…' : 'Sign in with Google'}
          </button>
        ) : <p className="adm-warn">Google sign-in is not configured: set the NEXT_PUBLIC_FIREBASE_* settings.</p>}
        {email && <button type="button" className="adm-link" onClick={() => signOutSite().then(() => location.reload())}>Sign out of {email}</button>}
      </div>
    </main>
  );
}
