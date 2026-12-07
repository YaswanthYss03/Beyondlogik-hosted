// /sirpi/email — Sirpi email settings: from the link in any email (?t=<signed token>, no sign-in needed) or for the
// signed-in person. ?off=activity|news|all asks to confirm unsubscribing; ?keep=1 is the "keep emailing me?" answer.
// Opening a link changes nothing (mail scanners open links too); the buttons do. Not indexed, no analytics (the token).
import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import SirpiNav from '@/components/sirpi/SirpiNav';
import EmailPrefs from '@/components/sirpi/EmailPrefs';
import { sirpiFooter } from '@/lib/content';
import { getPrefs, uidFromToken } from '@/lib/server/mail/prefs';
import { getSession } from '@/lib/server/session';
import '../studio.css';
import '../problems/problems.css';
import './email.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Email settings · Sirpi', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string; off?: string; keep?: string }> }) {
  const sp = await searchParams;
  const uid = sp.t ? uidFromToken(sp.t) : (await getSession())?.uid || null;
  const prefs = uid ? await getPrefs(uid).catch(() => null) : null;
  const off = sp.off === 'activity' || sp.off === 'news' || sp.off === 'all' ? sp.off : null;
  return (
    <>
      <SirpiNav />
      <div className="bl-sirpi sp-pp">
        <main className="sp-pp__main sp-paper sp-mail">
          <a className="sp-pp__back sp-mono" href="/sirpi#sp-contest">← The Stupid Problem Prize</a>
          <header className="sp-pp__mast">
            <p className="sp-reg__dateline sp-mono"><span>Sirpi Open</span><span>Email settings</span><span>{prefs?.email || ''}</span></p>
            <h1>Your <em>emails.</em></h1>
          </header>
          {prefs ? (
            <EmailPrefs token={sp.t || ''} initial={prefs} off={off} keep={sp.keep === '1'} />
          ) : (
            <p className="sp-mail__none">{sp.t ? 'This link is not valid. Open the latest email from Sirpi, or sign in on the contest page and use “Email settings”.' : 'Sign in on the contest page to change your email settings, or use the link at the bottom of any Sirpi email.'}</p>
          )}
        </main>
        <div className="sp-site-footer"><Footer base="/" {...sirpiFooter} /></div>
      </div>
    </>
  );
}
