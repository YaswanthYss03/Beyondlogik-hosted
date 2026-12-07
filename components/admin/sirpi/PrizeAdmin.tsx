'use client';
/**
 * Admin · Sirpi prize and rules. Right under the prize form, a live preview of the contest band on the Sirpi page
 * (/sirpi/prize-preview in a frame: the same countdown, prize card and prize code), updated as you type or upload, before saving.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { cld } from '@/lib/markdown';
import { MediaLibrary } from '../insights/MarkdownEditor';
import { Modal, UploadButton, toast } from '../ui';
import { Seg } from './charts';

type Settings = { prizeType: 'cash' | 'goody'; cashAmount: number | null; goody: { name: string; image: string }; prize?: string; postLimit: number; voteLimit: number; shareBonus: number; promo?: boolean };
type Rules = { postLimit: number; voteLimit: number; shareBonus: number };
type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };
const VIEWPORT = { desktop: { w: 1440, h: 900 }, phone: { w: 390, h: 600 } };

function LivePreview({ prize }: { prize: Prize }) {
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  const box = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const [width, setWidth] = useState(0);
  const latest = useRef(prize);
  latest.current = prize;
  const send = useCallback(() => frame.current?.contentWindow?.postMessage({ type: 'sirpi-prize', prize: latest.current }, location.origin), []);
  useEffect(() => { send(); }, [prize, send]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === 'sirpi-preview-ready' && e.source === frame.current?.contentWindow) send(); };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [send]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const vp = VIEWPORT[device];
  const scale = device === 'desktop' ? Math.min(1, width / vp.w) : Math.min(1, width / vp.w, 0.86);
  return (
    <div className="adm-preview">
      <div className="adm-preview-head">
        <div><h3>Preview on the Sirpi page</h3><p className="adm-hint">Live, with your unsaved changes. Visitors see it after you save.</p></div>
        <Seg label="Device" value={device} onChange={setDevice} options={[{ value: 'desktop', label: 'Desktop' }, { value: 'phone', label: 'Phone' }]} />
      </div>
      <div ref={box} className="adm-preview-stage" style={{ height: width ? vp.h * scale + (device === 'phone' ? 24 : 0) : 300 }}>
        {width > 0 && (
          <div className={`adm-preview-device is-${device}`} style={{ width: vp.w * scale, height: vp.h * scale }}>
            <iframe ref={frame} key={device} src={`/sirpi/prize-preview${device === 'phone' ? '?device=phone' : ''}`} title="Preview of the prize on the Sirpi page"
              style={{ width: vp.w, height: vp.h, transform: `scale(${scale})` }} onLoad={send} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function PrizeAdmin() {
  const [s, setS] = useState<Settings | null>(null);
  const [type, setType] = useState<'cash' | 'goody'>('cash');
  const [amount, setAmount] = useState('');
  const [goodyName, setGoodyName] = useState('');
  const [goodyImage, setGoodyImage] = useState('');
  const [library, setLibrary] = useState(false);
  const [rules, setRules] = useState<Rules>({ postLimit: 20, voteLimit: 5, shareBonus: 1 });
  const [cal, setCal] = useState<{ postingClosesAt: string; closesAt: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api<{ settings: Settings; postingClosesAt: string; closesAt: string }>('/api/admin/sirpi').then(({ settings: r, postingClosesAt, closesAt }) => {
    setS(r); setRules({ postLimit: r.postLimit, voteLimit: r.voteLimit, shareBonus: r.shareBonus }); setCal({ postingClosesAt, closesAt }); setType(r.prizeType); setGoodyName(r.goody.name); setGoodyImage(r.goody.image);
    setAmount(r.cashAmount ? String(r.cashAmount) : (r.prize || '').replace(/[^\d]/g, ''));
  }).catch((e) => toast(e.message, 'error')), []);
  useEffect(() => { load(); }, [load]);
  if (!s) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;

  const rupees = amount ? '₹' + Number(amount).toLocaleString('en-IN') : '';
  const draft: Prize = type === 'cash' ? (amount ? { type: 'cash', label: rupees } : null) : goodyImage ? { type: 'goody', name: goodyName.trim() || 'A special goody', image: goodyImage } : null;
  const saved = s.prizeType === type && (type === 'cash' ? String(s.cashAmount || '') === amount : s.goody.name === goodyName && s.goody.image === goodyImage);
  const save = async (body: object, msg: string) => {
    setBusy(true);
    try { await api('/api/admin/sirpi/settings', { method: 'PUT', body }); toast(msg); await load(); }
    catch (e) { toast((e as Error).message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Prize &amp; rules</h1><p className="adm-sub">What this month’s winner gets, shown in the contest on the Sirpi page.</p></div>
        <div className="adm-row"><a className="adm-btn ghost" href="/sirpi#sp-contest" target="_blank" rel="noopener">View on site</a></div>
      </div>

      <section className="adm-card">
        <div className="adm-chart-head">
          <h2>Prize</h2>
          <Seg label="Prize type" value={type} onChange={setType} small={false} options={[{ value: 'cash', label: 'Cash' }, { value: 'goody', label: 'Goody' }]} />
        </div>
        {type === 'cash' ? (
          <div className="adm-row" style={{ alignItems: 'flex-end' }}>
            <label className="adm-field" style={{ flex: '0 1 260px' }}><span>Amount in rupees <small>(empty = “to be announced”)</small></span>
              <div className="adm-rupee"><span>₹</span><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="25000" /></div>
            </label>
            <p className="adm-hint" style={{ margin: '0 0 10px' }}>Shown as <b style={{ color: '#b45309' }}>{rupees || 'to be announced'}</b></p>
          </div>
        ) : (
          <div className="adm-goody">
            <div className="adm-goody-thumb" title="The checkerboard shows through where the image is transparent">
              {goodyImage ? <img src={cld(goodyImage, 300)} alt="The uploaded goody" /> : <span className="adm-muted">No image yet</span>}
            </div>
            <div className="adm-goody-form">
              <label className="adm-field"><span>Goody name</span><input value={goodyName} onChange={(e) => setGoodyName(e.target.value)} placeholder="e.g. boAt Rockerz 550 headphones" maxLength={60} /></label>
              <div className="adm-row">
                <UploadButton module="sirpi" accept="image/png,image/webp" className="adm-btn" label={goodyImage ? 'Replace image' : 'Upload image'} onDone={(u) => setGoodyImage(u[0].url)} />
                <button type="button" className="adm-btn ghost" onClick={() => setLibrary(true)}>Uploaded images</button>
                {goodyImage && <button type="button" className="adm-btn ghost" onClick={() => setGoodyImage('')}>Remove</button>}
              </div>
              <p className="adm-hint">Use a PNG with a <b>transparent background</b> (the product only, no box around it), at least 800 px wide. In the thumbnail, the checkerboard should show all around the product.</p>
            </div>
          </div>
        )}

        <LivePreview prize={draft} />

        <div className="adm-row adm-save-row">
          <span className={`adm-pill ${saved ? 'is-published' : 'is-draft'}`}>{saved ? 'Saved' : 'Unsaved changes'}</span>
          <span className="adm-sp" />
          <button type="button" className="adm-btn" disabled={busy || saved || (type === 'goody' && !goodyImage)}
            onClick={() => save(type === 'cash' ? { prizeType: 'cash', cashAmount: amount ? Number(amount) : null } : { prizeType: 'goody', goody: { name: goodyName, image: goodyImage } }, 'Prize saved: it is live on the Sirpi page')}>
            {busy ? 'Saving…' : 'Save prize'}
          </button>
        </div>
      </section>
      {library && <Modal title="Uploaded goody images" wide onClose={() => setLibrary(false)}><MediaLibrary module="sirpi" onPick={(u) => { setGoodyImage(u); setLibrary(false); }} /></Modal>}

      <section className="adm-card">
        <h2>Home page popup</h2>
        <label className="adm-switch" style={{ marginTop: 12 }}>
          <input type="checkbox" checked={s.promo !== false} disabled={busy} onChange={(e) => save({ promo: e.target.checked }, e.target.checked ? 'Popup on' : 'Popup off')} />
          <span>Show the Sirpi popup on the home page<small>Once a month per visitor, after they have looked around. See it now: <a href="/?sirpi-popup" target="_blank" rel="noopener">preview</a>.</small></span>
        </label>
      </section>

      <section className="adm-card">
        <h2>Rules</h2>
        <p className="adm-sub">Per person, per month. The contest page and the <a href="/sirpi/terms" target="_blank" rel="noopener">terms</a> show these numbers.</p>
        <div className="adm-row" style={{ alignItems: 'flex-end' }}>
          <label className="adm-field" style={{ width: 200 }}><span>Problems they can post</span><input type="number" min={1} max={50} value={rules.postLimit} onChange={(e) => setRules({ ...rules, postLimit: +e.target.value })} /></label>
          <label className="adm-field" style={{ width: 200 }}><span>Votes they can cast</span><input type="number" min={1} max={50} value={rules.voteLimit} onChange={(e) => setRules({ ...rules, voteLimit: +e.target.value })} /></label>
          <label className="adm-field" style={{ width: 220 }}><span>Extra votes for sharing <small>(0 = off)</small></span><input type="number" min={0} max={5} value={rules.shareBonus} onChange={(e) => setRules({ ...rules, shareBonus: +e.target.value })} /></label>
          <button type="button" className="adm-btn" disabled={busy || (rules.postLimit === s.postLimit && rules.voteLimit === s.voteLimit && rules.shareBonus === s.shareBonus)} onClick={() => save(rules, 'Rules saved')}>Save rules</button>
        </div>
        <p className="adm-hint">Each vote goes to a different problem, never their own; a vote taken back can go to another problem. The extra vote unlocks once a friend opens the person’s share link (their own visits don’t count).</p>
        {cal && (
          <dl className="adm-facts" style={{ marginTop: 14 }}>
            <div><dt>Posting closes</dt><dd style={{ fontSize: 15 }}>{new Date(cal.postingClosesAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</dd></div>
            <div><dt>Voting ends, winner announced</dt><dd style={{ fontSize: 15 }}>{new Date(cal.closesAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</dd></div>
          </dl>
        )}
        <p className="adm-hint">Every month: posting closes at 12:00 noon on the last day (IST); at midnight the problem with the most votes becomes the winner by itself. You can change the winner in Problems.</p>
      </section>
    </div>
  );
}
