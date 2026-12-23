/**
 * The website for AI agents (server only): Markdown versions of the pages (served to agents that ask for text/markdown,
 * and at <page>.md; see proxy.ts and app/md), and the read-only tools of the MCP server (app/mcp) that in-browser
 * agents also get through WebMCP (components/WebMcp.tsx). Everything comes from the same data the pages show:
 * products (components/outcrowd/products/Main.tsx), the FAQ (lib/faq.ts), Insights (MongoDB, or the Markdown files),
 * the Sirpi contest (MongoDB) and contact details (lib/content.ts). No personal data is exposed.
 */
import { PRODUCTS, type Product } from '@/components/outcrowd/products/Main';
import { contact, sirpiContact, social } from '@/lib/content';
import { FAQ } from '@/lib/faq';
import { SERVICES } from '@/lib/services';
import { TOOLS } from '@/lib/agent-tools';
import { mdPath } from '@/lib/agent-paths';
import { abs } from '@/lib/seo';
import { hasDb } from './db';
import { getInsight, latestInsights, listInsights } from './insights';
import { closesAt, contestStats, isMonth, latestWinner, listProblems, monthLabel, monthNow, phaseOf, postingClosesAt, problemDetail, publicPrize, sirpiSettings } from './sirpi';

export const productSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const productLine = (p: Product) => `**${p.name}**: ${p.text} _(${p.tags.join(' · ')})_`;
const ist = (iso: string | Date) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST';
const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

const contactBlock = () => [
  '## Contact',
  `- Email: ${contact.email}`,
  `- Phone: ${contact.phone}`,
  `- Coimbatore office: ${contact.coimbatoreAddress.join(' ')}`,
  '- Madurai office: Madurai, Tamil Nadu, India',
  `- Contact form and demo bookings: ${abs('/contact-us')}`,
  `- Instagram: ${social.instagram} · LinkedIn: ${social.linkedin}`,
].join('\n');

/** turns an Insights article (our Markdown with extras, lib/markdown.ts) into plain Markdown with absolute links */
function plainArticle(body: string) {
  const absUrl = (u: string) => (u.startsWith('/') ? abs(u) : u);
  return body
    .replace(/^:::(note|tip|warning|important)\s*(.*)$/gim, (_, k: string, t: string) => `**${k[0].toUpperCase() + k.slice(1)}${t ? ': ' + t.trim() : ''}**`)
    .replace(/^:::gallery\s*$/gim, '')
    .replace(/^:::\s*$/gm, '')
    .replace(/^@\[(youtube|video)\]\((.+?)\)\s*$/gim, (_, k: string, u: string) => `[${k === 'youtube' ? 'YouTube video' : 'Video'}](${absUrl(u.trim())})`)
    .replace(/^@\[button\]\((.+?)\|(.+?)\)\s*$/gim, (_, t: string, u: string) => `[${t.trim()}](${absUrl(u.trim())})`)
    .replace(/(\]\([^)\s]+(?:\s+"[^"]*")?\))\{[^}\n]*\}/g, '$1') // image size / link options
    .replace(/\]\((\/[^)\s]*)/g, (_, u: string) => `](${abs(u)}`)
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// ── pages ──
async function homeMd() {
  const latest = await latestInsights(3).catch(() => []);
  return [
    '# Beyondlogik',
    '',
    '> Beyondlogik is an IT and AI company in Coimbatore and Madurai, India, building intelligent software for enterprises, campuses and growing teams, from the first idea to everyday use.',
    '',
    'Intelligent software that works where you work. We find a real problem, turn it into a product, and keep improving it until it fits the way people work.',
    '',
    '## In numbers',
    '- About 14 days from an idea to a working prototype, on average',
    '- 92% of planned development milestones delivered',
    '- 2× faster iteration cycles than where teams started',
    '- 85% of prototypes meet their validation criteria',
    '',
    '## How we work: from a spark to a daily habit',
    '1. **Spark**: it starts with a real problem and the people who live with it. We question the obvious, sketch the idea and test whether it deserves to exist.',
    '2. **Shape**: prototypes meet real users early. Each build is measured against clear criteria, and only what earns its place moves on.',
    '3. **Scale**: once it is live, the product keeps learning. Small, steady releases make it faster, sharper and easier to love.',
    '',
    `## Products (${PRODUCTS.length})`,
    ...PRODUCTS.map((p) => `- [${p.name}](${abs('/products#' + productSlug(p.name))}): ${p.text}`),
    '',
    `## Services`,
    `- [Digital design](${abs('/design-page')}), [development](${abs('/development-page')}) and industry–academia collaboration: ${abs('/services')}`,
    '',
    ...(latest.length ? ['## Latest Insights', ...latest.map((i) => `- [${i.title}](${abs('/insights/' + i.slug)}) (${day(i.date)}, ${i.topic}): ${i.subtitle}`), `- All insights: ${abs('/insights')}`, ''] : []),
    '## Questions worth asking',
    ...FAQ.flatMap((f) => [`### ${f.q}`, f.a, '']),
    `## Sirpi, our studio`,
    `Sirpi (சிற்பி, "the one who carves") is the Beyondlogik studio, and runs the monthly Stupid Problem Prize: ${abs('/sirpi')}`,
    '',
    contactBlock(),
  ].join('\n');
}

function productsMd() {
  return [
    '# Beyondlogik products',
    '',
    `> The Enterprise Intelligence System and ${PRODUCTS.length - 1} more products from one team: ordering, business software, AI, transport and inclusion.`,
    '',
    ...PRODUCTS.flatMap((p) => [`## ${p.name}`, `${p.lead.join('').trim()}.`, '', p.text, '', `Categories: ${p.tags.join(', ')}`, `Link: ${abs('/products#' + productSlug(p.name))}`, '']),
    `Book a demo of any product: ${abs('/contact-us')}`,
  ].join('\n');
}

function servicesMd() {
  return [
    '# Beyondlogik services',
    '',
    '> Digital design, development and industry–academia collaboration from Beyondlogik, the team behind the Enterprise Intelligence System.',
    '',
    ...SERVICES.flatMap((sv) => [
      `## ${sv.name}${sv.path !== '/services' ? ` (${abs(sv.path)})` : ''}`,
      sv.description,
      ...sv.groups.map((g) => `- ${sv.groups.length > 1 ? g.name + ': ' : ''}${g.items.join(', ')}`),
      '',
    ]),
    contactBlock(),
  ].join('\n');
}

function aboutMd() {
  return [
    '# About Beyondlogik',
    '',
    '> Driven by curiosity, built for real impact. Products, platforms and hands-on learning: the heart of our work since 2024.',
    '',
    '## From building for others to building our own',
    'Beyondlogik started in mid-2024 as a service company. We designed and built software for clients across several countries, and learned how real businesses run, what they need and what makes a product worth using every day.',
    '',
    'Every project taught us the same lesson: good technology starts with a real problem and the people who live with it, not with the technology itself.',
    '',
    'In 2025 we turned that experience into products of our own, starting with Craveo, a seamless pre-ordering app for college canteens. More products followed, one real problem at a time.',
    '',
    'In 2026 we began building the Enterprise Intelligence System and partnered with institutions on on-campus internships. Our next product is already taking shape, planned for 2027.',
    '',
    '## In numbers',
    '- 2024: founded, as a service company building software for clients across several nations',
    '- 10+ products: from the Enterprise Intelligence System to platforms for ordering, business, hiring, transport and inclusion, all built by one team',
    '- 2027: our next product, in the ideation stage today',
    '',
    '## Our mission',
    'We create technology that makes a meaningful difference, turning ambitious ideas into practical innovations that people use every day.',
    '',
    '## Our values',
    '- **Curious & bold**: we ask why, question the obvious and try what has not been tried yet.',
    '- **Learn by doing**: practical knowledge over theory: we build, test, learn and improve.',
    '- **Real problems first**: every product starts with real people and the problem they live with.',
    '- **Better together**: with clients, institutions and students, our best work is built in collaboration.',
    '',
    '## Offices',
    `- ${contact.coimbatoreAddress.join(' ')}`,
    '- Madurai, Tamil Nadu, India',
    '',
    contactBlock(),
  ].join('\n');
}

function contactMd() {
  return ['# Contact Beyondlogik', '', '> Want a demo, a pilot or just a good conversation? Fill in the form or send us an email.', '', contactBlock(), '',
    'The contact form asks for your name, email, what brings you here (a product demo, a pilot, a partnership, something else) and a message.'].join('\n');
}

async function insightsMd() {
  const { items } = await listInsights({ page: 50 }).catch(() => ({ items: [] as Awaited<ReturnType<typeof listInsights>>['items'] }));
  return ['# Beyondlogik Insights', '', '> Notes on AI, security, the web and the technology shaping how people learn, build and work.', '',
    ...items.map((i) => `- [${i.title}](${abs(mdPath('/insights/' + i.slug))}) · ${day(i.date)} · ${i.topic} · ${i.minutes} min: ${i.subtitle}`)].join('\n');
}

async function insightMd(slug: string) {
  const p = await getInsight(slug).catch(() => null);
  if (!p || p.seo?.noindex) return null;
  return [`# ${p.title}`, '', p.subtitle ? `> ${p.subtitle}` : '', '',
    `${p.author.name} · ${day(p.date)} · ${p.topic} · ${p.minutes} min read${p.tags.length ? ` · Tags: ${p.tags.join(', ')}` : ''}`, '',
    p.cover && !p.cover.includes('/brand/og-') ? `![${p.coverAlt || p.title}](${abs(p.cover)})` : '', '',
    plainArticle(p.body), '', '---', `Original: ${abs('/insights/' + p.slug)} · More insights: ${abs('/insights')}`].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');
}

async function sirpiMd() {
  const lines = ['# Sirpi, the Beyondlogik studio', '',
    '> Sirpi (சிற்பி, "the one who carves") is the Beyondlogik studio: Yali, our own LLM; Muse; Saalai, the highway companion; small tools; and the monthly Stupid Problem Prize.', ''];
  if (hasDb()) {
    const month = monthNow();
    const [s, stats, winner, top] = await Promise.all([sirpiSettings(), contestStats(month), latestWinner().catch(() => null), listProblems({ sort: 'top', q: '', limit: 5, offset: 0, month }).catch(() => null)]);
    const prize = publicPrize(s);
    lines.push('## The Stupid Problem Prize',
      'Every month people post the silliest everyday problem we all keep creating, everyone votes, and Beyondlogik builds a fix for the winner.', '',
      `- This month: ${monthLabel(month)} (${phaseOf(month) === 'posting' ? 'posting and voting open' : 'posting closed, voting open'})`,
      `- Prize: ${!prize ? 'to be announced' : prize.type === 'cash' ? prize.label + ' cash' : prize.name}`,
      `- Posting closes: ${ist(postingClosesAt(month))}; the winner is announced at ${ist(closesAt(month))}`,
      `- Each person: up to ${s.postLimit} problems and ${s.voteLimit} votes a month${s.shareBonus ? `, plus ${s.shareBonus} extra vote for sharing the contest with a friend` : ''}. Sign in with Google to take part.`,
      `- So far: ${count(stats.problems, 'problem')}, ${count(stats.votes, 'vote')}`,
      `- Rules and terms: ${abs('/sirpi/terms')}`, '');
    if (top?.items.length) lines.push('### Leading now', ...top.items.map((p, i) => `${i + 1}. [${p.text}](${abs('/sirpi/problems/' + p.id)}) (${count(p.votes, 'vote')})`), `- All problems: ${abs('/sirpi/problems')}`, '');
    if (winner) lines.push(`### Latest winner (${winner.monthLabel})`, `"${winner.text}" by ${winner.author}, ${count(winner.votes, 'vote')}${winner.prize ? `, won ${winner.prize.type === 'cash' ? winner.prize.label : winner.prize.name}` : ''}.`, '');
  }
  lines.push('## Sirpi online', `- Instagram: ${sirpiContact.social.instagram.split('?')[0]}`, `- YouTube: ${sirpiContact.social.youtube}`, `- Phone: ${sirpiContact.phone}`);
  return lines.join('\n');
}

async function problemsMd(month?: string) {
  if (!hasDb()) return null;
  const m = month && isMonth(month) && month <= monthNow() ? month : monthNow();
  const r = await listProblems({ sort: 'top', q: '', limit: 50, offset: 0, month: m });
  return [`# Sirpi Stupid Problem Prize: problems of ${monthLabel(m)}`, '', `> ${count(r.stats.problems, 'problem')}, ${count(r.stats.votes, 'vote')}. Ranked by votes.`, '',
    ...(r.items.length ? r.items.map((p, i) => `${i + 1}. [${p.text}](${abs('/sirpi/problems/' + p.id)}) · ${count(p.votes, 'vote')}${p.place ? ` · ${p.place}` : ''}`) : ['No problems yet this month.'])].join('\n');
}

async function problemMd(id: string) {
  if (!hasDb()) return null;
  const d = await problemDetail(id).catch(() => null);
  if (!d) return null;
  return [`# "${d.item.text}"`, '', `> A problem in the Sirpi Stupid Problem Prize, ${d.monthLabel}.`, '',
    `- Rank: ${d.rank} of ${d.total}${d.won ? ' (winner)' : ''}`, `- Votes: ${d.item.votes}`, d.item.place ? `- Place: ${d.item.place}` : '',
    `- Posted by ${d.item.author.name} on ${day(d.item.createdAt)}`, `- Voting: ${d.open ? 'open' : 'closed'}`, '', `Page: ${abs('/sirpi/problems/' + d.item.id)}`].filter(Boolean).join('\n');
}

/** the legal pages: their article, converted from the page's own HTML (one source of truth), kept for 10 minutes */
const htmlCache = new Map<string, { at: number; md: string }>();
async function fromHtml(path: string, origin: string) {
  const hit = htmlCache.get(path);
  if (hit && Date.now() - hit.at < 600_000) return hit.md;
  // ask this same server directly (no trip out through the internet); the public address if that fails
  const get = (o: string) => fetch(o + path, { headers: { accept: 'text/html' }, signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.text() : null)).catch(() => null);
  const html = (await get(`http://127.0.0.1:${process.env.PORT || 3100}`)) ?? (await get(origin));
  if (!html) return null;
  const title = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || '';
  const lead = html.match(/class="(?:bl-legal-lead|sp-pp__lede)"[^>]*>([\s\S]*?)<\/(?:div|p)>/)?.[1] || '';
  const body = html.match(/<article class="(?:bl-legal-body|sp-terms__body)"[^>]*>([\s\S]*?)<\/article>/)?.[1];
  if (!body) return null;
  const md = [`# ${htmlToMd(title)}`, '', lead ? `> ${htmlToMd(lead)}` : '', '', htmlToMd(body), '', '---', `Original: ${abs(path)}`].join('\n');
  htmlCache.set(path, { at: Date.now(), md });
  return md;
}
export function htmlToMd(html: string) {
  const dec = (s: string) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&#x2F;/g, '/');
  let s = html.replace(/<(script|style|nav|button)[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, h: string, t: string) => `[${t.replace(/<[^>]+>/g, '')}](${h.startsWith('/') ? abs(h) : h})`)
    .replace(/<(b|strong)>([\s\S]*?)<\/\1>/gi, '**$2**').replace(/<(i|em)>([\s\S]*?)<\/\1>/gi, '_$2_').replace(/<code>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '\n## $1\n').replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '\n### $1\n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n').replace(/<\/(ul|ol)>/gi, '\n')
    .replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_, row: string) => '| ' + [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => c[1].replace(/\n/g, ' ').trim()).join(' | ') + ' |\n')
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, '$1\n\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '');
  return dec(s).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** the Markdown version of a page, or null if there is none */
export async function pageMarkdown(path: string, origin: string, search = ''): Promise<string | null> {
  const p = path.replace(/\/+$/, '') || '/';
  switch (p) {
    case '/': return homeMd();
    case '/products': return productsMd();
    case '/services': return servicesMd();
    case '/about-us': return aboutMd();
    case '/contact-us': return contactMd();
    case '/insights': return insightsMd();
    case '/sirpi': return sirpiMd();
    case '/sirpi/problems': return problemsMd(new URLSearchParams(search).get('month') || undefined);
    case '/terms': case '/privacy-policy': case '/cookie-policy': case '/accessibility': case '/sirpi/terms': case '/design-page': case '/development-page':
      return p === '/design-page' || p === '/development-page' ? servicesMd() : fromHtml(p, origin);
  }
  let m = p.match(/^\/insights\/([\w-]+)$/);
  if (m) return insightMd(m[1]);
  m = p.match(/^\/sirpi\/problems\/([a-f0-9]{24})$/);
  if (m) return problemMd(m[1]);
  return null;
}
// ── llms.txt ──
export async function llmsTxt() {
  const insights = await listInsights({ page: 50 }).catch(() => ({ items: [] as Awaited<ReturnType<typeof listInsights>>['items'] }));
  const md = (path: string) => abs(mdPath(path));
  return [
    '# Beyondlogik',
    '',
    `> Beyondlogik is an IT and AI company in Coimbatore and Madurai, India, building intelligent software for enterprises, campuses and growing teams: the Beyondlogik Enterprise Intelligence System (EIS) and ${PRODUCTS.length - 1} more products, plus design and development services. Sirpi is its studio and runs a monthly contest, the Stupid Problem Prize.`,
    '',
    'Every page below has a Markdown version (the links), or ask any page with `Accept: text/markdown`. A read-only MCP server is at ' + abs('/mcp') + ' (server card: ' + abs('/mcp/server-card') + ').',
    '',
    '## Company',
    `- [Home](${md('/')}): what Beyondlogik does, how it works, FAQ`,
    `- [Products](${md('/products')}): ${PRODUCTS.map((p) => p.name).join(', ')}`,
    `- [Services](${md('/services')}): digital design, development, industry–academia collaboration`,
    `- [About us](${md('/about-us')}): story since 2024, mission, values, offices`,
    `- [Contact](${md('/contact-us')}): ${contact.email}, ${contact.phone}`,
    '',
    '## Insights',
    `- [All insights](${md('/insights')})`,
    ...insights.items.slice(0, 30).map((i) => `- [${i.title}](${md('/insights/' + i.slug)}): ${i.subtitle}`),
    '',
    '## Sirpi',
    `- [Sirpi and the Stupid Problem Prize](${md('/sirpi')}): this month's contest, prize and leaders`,
    `- [All problems this month](${md('/sirpi/problems')})`,
    `- [Contest terms](${md('/sirpi/terms')})`,
    '',
    '## Optional',
    `- [Terms & Conditions](${md('/terms')})`,
    `- [Privacy Policy](${md('/privacy-policy')})`,
    `- [Cookie Policy](${md('/cookie-policy')})`,
    `- [Accessibility Statement](${md('/accessibility')})`,
    `- [Sitemap](${abs('/sitemap.xml')})`,
  ].join('\n') + '\n';
}

// ── MCP / WebMCP tools (read-only; defined in lib/agent-tools.ts) ──
export { TOOLS };
export type ToolResult = { text: string; data?: unknown; isError?: boolean };
const err = (text: string): ToolResult => ({ text, isError: true });
const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown, lo: number, hi: number, def: number) => { const n = Number(v); return Number.isInteger(n) ? Math.min(hi, Math.max(lo, n)) : def; };

export async function callTool(name: string, args: Record<string, unknown>, origin: string): Promise<ToolResult> {
  switch (name) {
    case 'search_insights': {
      const q = str(args.query, 100);
      if (!q) return err('query is required');
      const { items } = await listInsights({ q, page: 1 });
      const hits = items.slice(0, int(args.limit, 1, 20, 5)).map((i) => ({ title: i.title, slug: i.slug, date: i.date.slice(0, 10), topic: i.topic, summary: i.subtitle, url: abs('/insights/' + i.slug) }));
      return { text: hits.length ? hits.map((h) => `- ${h.title} (${h.date}, ${h.topic}): ${h.summary} ${h.url} [slug: ${h.slug}]`).join('\n') : `No insights match "${q}".`, data: { results: hits } };
    }
    case 'get_insight': {
      const slug = str(args.slug, 120).replace(/^.*\/insights\//, '');
      if (!/^[\w-]+$/.test(slug)) return err('slug is required');
      const md = await insightMd(slug);
      return md ? { text: md } : err(`No insight "${slug}".`);
    }
    case 'list_products':
      return { text: PRODUCTS.map((p) => `- ${productLine(p)} ${abs('/products#' + productSlug(p.name))}`).join('\n'), data: { products: PRODUCTS.map((p) => ({ name: p.name, description: p.text, categories: p.tags, url: abs('/products#' + productSlug(p.name)) })) } };
    case 'get_contact_details':
      return { text: contactBlock().replace(/^## Contact\n/, ''), data: { email: contact.email, offices: [{ city: 'Coimbatore', address: contact.coimbatoreAddress.join(' '), phone: contact.phone.replace(/\s+/g, '') }, { city: 'Madurai', address: 'Madurai, Tamil Nadu, India', phone: contact.phone.replace(/\s+/g, '') }], contactForm: abs('/contact-us'), instagram: social.instagram, linkedin: social.linkedin } };
    case 'list_sirpi_problems': {
      if (!hasDb()) return err('The contest is not available right now.');
      const month = str(args.month, 7);
      const m = isMonth(month) && month <= monthNow() ? month : monthNow();
      const [r, s] = await Promise.all([listProblems({ sort: 'top', q: '', limit: int(args.limit, 1, 50, 10), offset: 0, month: m }), sirpiSettings()]);
      const prize = publicPrize(s);
      const items = r.items.map((p, i) => ({ rank: i + 1, problem: p.text, votes: p.votes, place: p.place || undefined, url: abs('/sirpi/problems/' + p.id) }));
      const head = `${monthLabel(m)}: ${count(r.stats.problems, 'problem')}, ${count(r.stats.votes, 'vote')}. ${m === monthNow() ? `Prize: ${!prize ? 'to be announced' : prize.type === 'cash' ? prize.label + ' cash' : prize.name}. Posting closes ${ist(postingClosesAt(m))}; winner at ${ist(closesAt(m))}. Take part: ${abs('/sirpi#sp-contest')}` : 'This month is closed.'}`;
      return { text: [head, ...items.map((p) => `${p.rank}. ${p.problem} (${count(p.votes, 'vote')}) ${p.url}`)].join('\n'), data: { month: m, problems: items } };
    }
    case 'get_page': {
      const path = str(args.path, 200);
      if (!path.startsWith('/')) return err('path must start with /');
      const [p, q] = path.split('?');
      const md = await pageMarkdown(p, origin, q || '');
      return md ? { text: md } : err(`No page at ${path}. Try "/", "/products", "/services", "/about-us", "/contact-us", "/insights" or "/sirpi".`);
    }
  }
  return err(`Unknown tool: ${name}`);
}
