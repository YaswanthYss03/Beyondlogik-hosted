'use client';
/** Small building blocks of the admin UI: toasts, modal dialogs, confirm, upload button, relative time. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { uploadImage, type Uploaded } from '@/lib/admin-upload';

// ── toasts ──
type Toast = { id: number; msg: string; kind: 'ok' | 'error' };
let push: (t: Omit<Toast, 'id'>) => void = () => {};
export const toast = (msg: string, kind: Toast['kind'] = 'ok') => push({ msg, kind });
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    push = (t) => {
      const id = Date.now() + Math.random();
      setList((l) => [...l, { ...t, id }]);
      window.setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.kind === 'error' ? 6000 : 3000);
    };
  }, []);
  return <div className="adm-toasts" role="status" aria-live="polite">{list.map((t) => <div key={t.id} className={`adm-toast is-${t.kind}`}>{t.msg}</div>)}</div>;
}

// ── modal ──
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    box.current?.querySelector<HTMLElement>('input, textarea, select, button:not(.adm-x)')?.focus();
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="adm-modal-wrap" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`adm-modal${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} ref={box}>
        <div className="adm-modal-head"><h2>{title}</h2><button type="button" className="adm-x" onClick={onClose} aria-label="Close">×</button></div>
        <div className="adm-modal-body">{children}</div>
        {footer && <div className="adm-modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Confirm({ title, text, action = 'Delete', danger = true, onConfirm, onClose }: { title: string; text: ReactNode; action?: string; danger?: boolean; onConfirm: () => void | Promise<void>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button>
      <button type="button" className={`adm-btn${danger ? ' danger' : ''}`} disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } }}>{busy ? 'Working…' : action}</button>
    </>}>
      <p>{text}</p>
    </Modal>
  );
}

// ── image upload button ──
export function UploadButton({ onDone, label = 'Upload image', multiple = false, className = 'adm-btn ghost', module = 'insights', accept = 'image/*' }: { onDone: (u: Uploaded[]) => void; label?: string; multiple?: boolean; className?: string; module?: string; accept?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pct, setPct] = useState<number | null>(null);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    const out: Uploaded[] = [];
    try {
      for (const [i, f] of [...files].entries()) {
        setPct(0);
        out.push(await uploadImage(f, module, (p) => setPct(Math.round(((i + p) / files.length) * 100))));
      }
      onDone(out);
    } catch (e) { toast((e as Error).message, 'error'); }
    finally { setPct(null); if (input.current) input.current.value = ''; }
  };
  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()} disabled={pct !== null}>{pct !== null ? `Uploading ${pct}%` : label}</button>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => pick(e.target.files)} />
    </>
  );
}

export const timeAgo = (iso: string) => {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 0) return 'in ' + timeAgoAbs(-s);
  if (s < 45) return 'just now';
  return timeAgoAbs(s) + ' ago';
};
const timeAgoAbs = (s: number) => {
  const u: [number, string][] = [[60, 'min'], [3600, 'h'], [86400, 'd'], [2629800, 'mo'], [31557600, 'y']];
  let x = u[0];
  for (const k of u) if (s >= k[0]) x = k;
  return `${Math.max(1, Math.floor(s / x[0]))} ${x[1]}`;
};
