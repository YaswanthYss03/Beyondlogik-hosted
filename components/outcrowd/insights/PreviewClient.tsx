'use client';
import { useEffect, useMemo, useState } from 'react';
import { renderArticle } from '@/lib/markdown';
import ArticleView, { type ArticleData } from './ArticleView';

type Msg = { type: 'bl-preview'; post: ArticleData; body: string; toc: boolean };

export default function PreviewClient() {
  const [msg, setMsg] = useState<Msg | null>(null);
  useEffect(() => {
    const on = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === 'bl-preview') setMsg(e.data as Msg); };
    window.addEventListener('message', on);
    window.parent?.postMessage({ type: 'bl-preview-ready' }, location.origin);
    return () => window.removeEventListener('message', on);
  }, []);
  const r = useMemo(() => (msg ? renderArticle(msg.body) : null), [msg]);
  if (!msg || !r) return <p style={{ padding: '4rem', textAlign: 'center', color: '#737373' }}>Loading preview…</p>;
  return <ArticleView post={msg.post} html={r.html} headings={r.headings} showToc={msg.toc} />;
}
