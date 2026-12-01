/**
 * Which pages have a Markdown version for AI agents, and where it lives (/products → /products.md, / → /index.md).
 * No dependencies: used by proxy.ts (Accept: text/markdown, Link headers), lib/seo.ts (<link rel="alternate">)
 * and lib/server/agent.ts (which builds the Markdown).
 */
export const mdPath = (path: string) => (path === '/' || path === '' ? '/index.md' : `${path.replace(/\/+$/, '')}.md`);

const PAGES = /^\/(products|services|about-us|contact-us|insights|studio|studio\/problems|terms|privacy-policy|cookie-policy|accessibility|studio\/terms|design-page|development-page)?$/;
export const hasMarkdown = (path: string) => {
  const p = path.replace(/\/+$/, '') || '/';
  return PAGES.test(p) || /^\/insights\/[\w-]+$/.test(p) || /^\/studio\/problems\/[a-f0-9]{24}$/.test(p);
};
