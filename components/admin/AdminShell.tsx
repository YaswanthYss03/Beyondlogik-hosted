'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { visibleModules } from '@/lib/admin-modules';
import { signOutSite } from '@/lib/firebase-client';
import { Toasts } from './ui';

export default function AdminShell({ user, modules, dbReady, children }: {
  user: { name: string; email: string; picture: string | null }; modules: string[]; dbReady: boolean; children: React.ReactNode;
}) {
  const path = usePathname() || '/admin';
  const [open, setOpen] = useState(false);
  const mods = visibleModules(modules);
  const isOn = (href: string) => (href === '/admin' ? path === '/admin' : href.split('/').length === 3 ? path === href : path.startsWith(href));
  return (
    <div className={`adm-shell${open ? ' nav-open' : ''}`}>
      <aside className="adm-side">
        <a href="/admin" className="adm-brand"><img src="/img/logo-wordmark-white.webp" alt="Beyondlogik" width={150} height={25} /><span>Admin</span></a>
        <nav aria-label="Admin">
          <a href="/admin" className={`adm-nav${isOn('/admin') ? ' is-on' : ''}`}>Dashboard</a>
          {mods.map((m) => (
            <div key={m.key} className="adm-nav-group">
              <p className="adm-nav-head">{m.label}</p>
              {m.links.map((l) => <a key={l.href} href={l.href} className={`adm-nav${isOn(l.href) ? ' is-on' : ''}`} aria-current={isOn(l.href) ? 'page' : undefined}>{l.label}</a>)}
            </div>
          ))}
        </nav>
        <a href="/" target="_blank" rel="noopener" className="adm-nav adm-site">View website</a>
      </aside>
      <div className="adm-main">
        <header className="adm-top">
          <button type="button" className="adm-burger" aria-label="Menu" onClick={() => setOpen((v) => !v)}><span /><span /><span /></button>
          <div className="adm-user">
            {user.picture && <img src={user.picture} alt="" width={32} height={32} referrerPolicy="no-referrer" />}
            <div><strong>{user.name}</strong><span>{user.email}</span></div>
            <button type="button" onClick={() => signOutSite().then(() => (location.href = '/admin'))}>Sign out</button>
          </div>
        </header>
        {!dbReady && <div className="adm-banner">The database is not connected (MONGODB_URI). Pages show the Markdown files, and nothing can be saved.</div>}
        <div className="adm-content">{children}</div>
      </div>
      <div className="adm-scrim" onClick={() => setOpen(false)} />
      <Toasts />
    </div>
  );
}
