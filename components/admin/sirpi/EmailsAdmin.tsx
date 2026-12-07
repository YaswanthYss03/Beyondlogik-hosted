'use client';
/**
 * Admin · Sirpi emails: whether sending and the scheduler are set up, the master switch, each email type (switch,
 * preview, a test to yourself), the people's choices and the last 100 emails. Setup: EMAIL-SETUP.md.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { Confirm, Modal, timeAgo, toast } from '../ui';
import { nf } from './charts';

type Kind = { kind: string; label: string; when: string; category: 'activity' | 'news' | 'service'; on: boolean };
type Row = { id: string; kind: string; label: string; to: string; subject: string; status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped'; reason: string; at: string };
type Status = {
  config: { mode: 'send' | 'log' | 'unset'; host: string; port: number; from: string; dailyCap: number; cronReady: boolean; webhookReady: boolean };
  enabled: boolean; launchedAt: string | null; lastTick: string | null; lastResult: { sent: number; failed: number; skipped: number; queued: number; error?: string } | null;
  sentDay: number; queued: number; people: { total: number; optedIn: number; activityOff: number; stopped: number }; kinds: Kind[]; log: Row[];
};
const CATEGORY = { activity: 'Their activity', news: 'Opted-in only', service: 'Everyone new' };
const PILL = { sent: 'is-published', queued: 'is-scheduled', sending: 'is-scheduled', failed: 'is-failed', skipped: 'is-draft' };

export default function EmailsAdmin() {
  const [s, setS] = useState<Status | null>(null);
  const [busy, setBusy] = useState('');
  const [confirmOn, setConfirmOn] = useState(false);
  const [preview, setPreview] = useState<{ label: string; subject: string; html: string } | null>(null);
  const load = useCallback(() => api<Status>('/api/admin/sirpi/mail').then(setS).catch((e) => toast(e.message, 'error')), []);
  useEffect(() => { load(); }, [load]);
  if (!s) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;

  const act = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(''); } };
  const put = (body: object, msg: string) => act('put', async () => { setS(await api<Status>('/api/admin/sirpi/mail', { method: 'PUT', body })); toast(msg); });
  const c = s.config;
  const stale = s.enabled && (!s.lastTick || Date.now() - Date.parse(s.lastTick) > 20 * 60_000);

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Emails</h1><p className="adm-sub">What Sirpi sends to participants, and to whom.</p></div>
        <div className="adm-row">
          <button type="button" className="adm-btn ghost" disabled={!s.enabled || busy === 'run'} onClick={() => act('run', async () => {
            const r = await api<{ result: { sent?: number; paused?: string; busy?: boolean; failed?: number } }>('/api/admin/sirpi/mail', { body: { action: 'run' } });
            toast(r.result.paused ? r.result.paused : r.result.busy ? 'The scheduler is already running' : `Done: ${r.result.sent} sent, ${r.result.failed} failed`);
            await load();
          })}>{busy === 'run' ? 'Running…' : 'Run scheduler now'}</button>
        </div>
      </div>

      <section className="adm-card">
        <div className="adm-chart-head">
          <h2>{s.enabled ? 'Emails are on' : 'Emails are off'}</h2>
          <button type="button" className={`adm-btn${s.enabled ? ' ghost' : ''}`} disabled={busy === 'put' || (!s.enabled && c.mode === 'unset')}
            onClick={() => (s.enabled ? put({ enabled: false }, 'Emails are off') : setConfirmOn(true))}>
            {s.enabled ? 'Switch off' : 'Switch on'}
          </button>
        </div>
        <dl className="adm-facts" style={{ marginTop: 12 }}>
          <div><dt>Sending</dt><dd style={{ fontSize: 14, overflowWrap: 'anywhere' }}>{c.mode === 'send' ? <>Ready · {c.host}:{c.port}</> : c.mode === 'log' ? 'Log only (nothing is sent)' : 'Not set up (SMTP_USER, SMTP_PASS)'}</dd></div>
          <div><dt>From</dt><dd style={{ fontSize: 14, overflowWrap: 'anywhere' }}>{c.from}</dd></div>
          <div><dt>Scheduler</dt><dd style={{ fontSize: 15 }}>{!c.cronReady ? 'CRON_SECRET is not set' : s.lastTick ? `Last ran ${timeAgo(s.lastTick)}` : 'Not run yet'}</dd></div>
          <div><dt>Bounce webhook</dt><dd style={{ fontSize: 15 }}>{c.webhookReady ? 'Secret set' : 'MAIL_WEBHOOK_SECRET is not set'}</dd></div>
          <div><dt>Sent in 24 hours</dt><dd>{nf(s.sentDay)} <small className="adm-muted">of {nf(Math.floor(c.dailyCap * 0.9))}</small></dd></div>
          <div><dt>Waiting</dt><dd>{nf(s.queued)}</dd></div>
        </dl>
        {stale && <p className="adm-hint is-error">The scheduler has not run in the last 20 minutes: set up the cron job (EMAIL-SETUP.md), or emails wait.</p>}
        {s.lastResult?.error && <p className="adm-hint is-error">Last run failed: {s.lastResult.error}</p>}
        <p className="adm-hint">
          {nf(s.people.total)} people · {nf(s.people.optedIn)} said yes to reminders · {nf(s.people.activityOff)} turned off activity emails · {nf(s.people.stopped)} stopped after bounces or spam reports.
          {' '}At most one email a day and three a week each, between 8:00 and 21:00 their time (winners are told at once).
        </p>
      </section>

      <div className="adm-table-wrap" style={{ marginBottom: 16 }}>
        <table className="adm-table">
          <thead><tr><th>Email</th><th>When</th><th>Goes to</th><th>On</th><th aria-label="Actions" /></tr></thead>
          <tbody>
            {s.kinds.map((k) => (
              <tr key={k.kind}>
                <td><b>{k.label}</b></td>
                <td className="adm-muted">{k.when}</td>
                <td>{CATEGORY[k.category]}</td>
                <td><input type="checkbox" aria-label={`Send ${k.label}`} checked={k.on} disabled={busy === 'put'} onChange={(e) => put({ kind: k.kind, on: e.target.checked }, `${k.label} ${e.target.checked ? 'on' : 'off'}`)} /></td>
                <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                  <button type="button" className="adm-btn ghost" onClick={() => act('preview', async () => { const m = await api<{ subject: string; html: string }>('/api/admin/sirpi/mail', { body: { action: 'preview', kind: k.kind } }); setPreview({ label: k.label, ...m }); })}>Preview</button>{' '}
                  <button type="button" className="adm-btn ghost" disabled={c.mode === 'unset' || busy === k.kind} onClick={() => act(k.kind, async () => { const r = await api<{ to: string }>('/api/admin/sirpi/mail', { body: { action: 'test', kind: k.kind } }); toast(c.mode === 'log' ? 'Written to the server log' : `Test sent to ${r.to}`); })}>{busy === k.kind ? 'Sending…' : 'Send me a test'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="adm-card">
        <h2>Last emails</h2>
        {s.log.length ? (
          <div className="adm-table-wrap" style={{ marginTop: 12 }}>
            <table className="adm-table">
              <thead><tr><th>When</th><th>Email</th><th>To</th><th>Subject</th><th>Status</th></tr></thead>
              <tbody>
                {s.log.map((r) => (
                  <tr key={r.id}>
                    <td style={{ whiteSpace: 'nowrap' }} title={new Date(r.at).toLocaleString('en-IN')}>{timeAgo(r.at)}</td>
                    <td>{r.label}</td>
                    <td className="adm-muted">{r.to || '—'}</td>
                    <td>{r.subject || '—'}</td>
                    <td><span className={`adm-pill ${PILL[r.status]}`}>{r.status}</span>{r.reason && <small className="adm-muted" style={{ display: 'block' }}>{r.reason}</small>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="adm-muted">Nothing yet.</p>}
      </section>

      {confirmOn && (
        <Confirm title="Switch emails on?" action="Switch on" danger={false} onClose={() => setConfirmOn(false)}
          text={<>From now on Sirpi emails participants: votes on their problems, winners, and reminders to those who said yes ({nf(s.people.optedIn)} so far). Nothing that already happened is emailed. Send yourself a test first.</>}
          onConfirm={() => put({ enabled: true }, 'Emails are on')} />
      )}
      {preview && (
        <Modal title={`${preview.label}: ${preview.subject}`} wide onClose={() => setPreview(null)}>
          <iframe title={`Preview of ${preview.label}`} srcDoc={preview.html} sandbox="" style={{ width: '100%', height: '62vh', border: 0, background: '#f4f3f0' }} />
        </Modal>
      )}
    </div>
  );
}
