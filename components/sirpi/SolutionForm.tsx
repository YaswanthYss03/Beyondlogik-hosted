'use client';
/**
 * On a problem's page: send in a solution you built for it (signed in). The team reviews it; the best are staged on
 * the contest page and on this page with your credit (lib/server/sirpi-solutions.ts, terms: /studio/terms#solutions).
 */
import { useState } from 'react';
import { sirpiApi, useSirpi } from './useSirpi';

export default function SolutionForm({ problemId }: { problemId: string }) {
  const s = useSirpi();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', summary: '', url: '', credit: '', agree: false });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: k === 'agree' ? (e.target as HTMLInputElement).checked : e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.agree) { s.toast('Please confirm the box about the terms.', true); return; }
    s.requireLogin('send your solution', async () => {
      setBusy(true);
      try {
        await sirpiApi(`/problems/${encodeURIComponent(problemId)}/solutions`, { title: f.title, summary: f.summary, url: f.url, credit: f.credit });
        setDone(true);
      } catch (err) {
        const m = (err as Error).message;
        s.toast(m.charAt(0).toUpperCase() + m.slice(1), true);
      } finally { setBusy(false); }
    });
  };

  if (done) return (
    <div className="sp-sol sp-sol--done" role="status">
      <h3>Thanks, we have your solution.</h3>
      <p>We’ll look at it closely. If it solves the problem well, we’ll stage it on the contest page and here, with your name, and we may email you about it.</p>
      {s.ui}
    </div>
  );
  return (
    <div className="sp-sol">
      {!open ? (
        <div className="sp-sol__cta">
          <div><h3>Built a fix for this?</h3><p>Anyone can pick a problem and solve it. Send us what you built: the best solutions are staged on the contest page with your name.</p></div>
          <button type="button" className="sp-btn sp-sol__open" onClick={() => setOpen(true)}>Send your solution</button>
        </div>
      ) : (
        <form className="sp-sol__form" onSubmit={submit}>
          <h3>Send your solution</h3>
          <label><span className="sp-mono">Name of your solution</span>
            <input value={f.title} onChange={set('title')} maxLength={80} required placeholder="e.g. QueueCalm: a ticket kiosk that ends the push" /></label>
          <label><span className="sp-mono">How it solves the problem</span>
            <textarea value={f.summary} onChange={set('summary')} maxLength={800} rows={5} required placeholder="What it does, who it is for, and how it fixes the problem." />
            <small>{f.summary.length}/800</small></label>
          <label><span className="sp-mono">Link to see it</span>
            <input value={f.url} onChange={set('url')} maxLength={400} required inputMode="url" placeholder="A demo, app, repository or video: https://…" /></label>
          <label><span className="sp-mono">Credit as <i>(optional)</i></span>
            <input value={f.credit} onChange={set('credit')} maxLength={60} placeholder="Your name or your team’s, as it should appear" /></label>
          <label className="sp-sol__agree"><input type="checkbox" checked={f.agree} onChange={set('agree')} />
            <span>I built this (or have the right to share it), and I agree to the <a href="/studio/terms#solutions" target="_blank" rel="noopener">contest terms</a>.</span></label>
          <div className="sp-sol__actions">
            <button type="button" className="sp-linkbtn" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="sp-btn sp-sol__send" disabled={busy}>{busy ? 'Sending…' : s.me ? 'Send for review' : 'Sign in & send'}</button>
          </div>
        </form>
      )}
      {s.ui}
    </div>
  );
}
