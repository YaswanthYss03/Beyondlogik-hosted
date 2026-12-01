// /admin — the dashboard: one card per module the person can open (Insights for now) with its numbers.
import { adminModules, getSession } from '@/lib/server/session';
import { visibleModules } from '@/lib/admin-modules';
import { hasDb } from '@/lib/server/db';
import { adminListInsights, adminListComments } from '@/lib/server/insights';
import { contestStats, monthLabel, monthNow, publicPrize, sirpiSettings } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard' };

export default async function Dashboard() {
  const s = await getSession();
  const mods = visibleModules(await adminModules(s));
  let stats: { published: number; scheduled: number; drafts: number; views: number; reactions: number; comments: number; latest: { id: string; title: string; text: string; name: string }[] } | null = null;
  if (hasDb() && mods.some((m) => m.key === 'insights')) {
    const [rows, comments] = await Promise.all([adminListInsights(), adminListComments({})]);
    const now = Date.now();
    stats = {
      published: rows.filter((r) => r.status === 'published' && Date.parse(r.publishedAt) <= now).length,
      scheduled: rows.filter((r) => r.status === 'published' && Date.parse(r.publishedAt) > now).length,
      drafts: rows.filter((r) => r.status === 'draft').length,
      views: rows.reduce((n, r) => n + (r.stats.views || 0), 0),
      reactions: rows.reduce((n, r) => n + (r.stats.reactions || 0), 0),
      comments: comments.length,
      latest: comments.slice(0, 5).map((c) => ({ id: c.id, title: c.insightTitle, text: c.text, name: c.author.name })),
    };
  }
  let contest: { label: string; problems: number; votes: number; prize: string } | null = null;
  if (hasDb() && mods.some((m) => m.key === 'sirpi')) {
    const m = monthNow();
    const [st, set] = await Promise.all([contestStats(m), sirpiSettings()]);
    const pz = publicPrize(set);
    contest = { label: monthLabel(m), problems: st.problems, votes: st.votes, prize: !pz ? 'not set' : pz.type === 'cash' ? pz.label : pz.name };
  }
  return (
    <div className="adm-page">
      <div className="adm-page-head"><div><h1>Welcome, {s?.name.split(' ')[0]}</h1><p className="adm-sub">Everything you manage on beyondlogik.com.</p></div></div>
      <div className="adm-cards">
        {mods.map((m) => (
          <section key={m.key} className="adm-card">
            <div className="adm-card-head"><h2>{m.label}</h2><a className="adm-btn" href={m.cta?.href || m.links[1]?.href || m.links[0].href}>{m.cta?.label || m.links[1]?.label || 'Open'}</a></div>
            <p className="adm-sub">{m.description}</p>
            {m.key === 'insights' && stats && (
              <>
                <div className="adm-stats">
                  <div><b>{stats.published}</b><span>Published</span></div>
                  <div><b>{stats.scheduled}</b><span>Scheduled</span></div>
                  <div><b>{stats.drafts}</b><span>Drafts</span></div>
                  <div><b>{stats.views.toLocaleString()}</b><span>Views</span></div>
                  <div><b>{stats.reactions}</b><span>Reactions</span></div>
                  <div><b>{stats.comments}</b><span>Comments</span></div>
                </div>
                {stats.latest.length > 0 && (
                  <div className="adm-latest">
                    <h3>Latest comments</h3>
                    <ul>{stats.latest.map((c) => <li key={c.id}><b>{c.name}</b> on <i>{c.title}</i>: {c.text.length > 110 ? c.text.slice(0, 110) + '…' : c.text}</li>)}</ul>
                    <a href="/admin/insights/comments">All comments</a>
                  </div>
                )}
              </>
            )}
            {m.key === 'sirpi' && contest && (
              <div className="adm-stats">
                <div><b>{contest.problems}</b><span>Problems, {contest.label}</span></div>
                <div><b>{contest.votes}</b><span>Votes</span></div>
                <div><b style={{ fontSize: 16 }}>{contest.prize}</b><span>Prize</span></div>
              </div>
            )}
            <div className="adm-card-links">{m.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
