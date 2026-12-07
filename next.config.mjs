/** @type {import('next').NextConfig} */

// The site runs as a Node server (npm run build && npm start): Insights come from MongoDB and the admin panel
// (/admin) needs server routes, so it is no longer exported as static files.
const nextConfig = {
  reactStrictMode: false, // the scroll/interaction runtime is imperative; avoid double-mount in dev
  devIndicators: false, // no "N" badge over the replica's bottom-left corner in dev (errors are still shown)
  images: { unoptimized: true },
  poweredByHeader: false,
  // app/global-not-found.tsx: our own 404 for unknown addresses (the site has several root layouts)
  experimental: { globalNotFound: true },
  // Old addresses → current pages (Cases became Products; the Blog became Insights; About became About us).
  async redirects() {
    return [
      // one address for the whole site: beyondlogik.com/... → www.beyondlogik.com/... (two hosts would split search ranking)
      { source: '/:path*', has: [{ type: 'host', value: 'beyondlogik.com' }], destination: 'https://www.beyondlogik.com/:path*', permanent: true },
      // old addresses (the previous site): permanent, so search engines move their standing to the new pages
      { source: '/cases', destination: '/products', permanent: true },
      { source: '/branding-page', destination: '/services', permanent: true },
      { source: '/about', destination: '/about-us', permanent: true },
      // Sirpi moved from /studio to /sirpi: old links, shares and emails keep working (?ref=, ?t= and #… carry over)
      { source: '/studio.md', destination: '/sirpi.md', permanent: true },
      { source: '/studio/:path*', destination: '/sirpi/:path*', permanent: true },
      { source: '/blog', destination: '/insights', permanent: true },
      { source: '/blog/topic/:topic', destination: '/insights?topic=:topic', permanent: true },
      { source: '/blog/:slug', destination: '/insights/:slug', permanent: true },
    ];
  },
  async headers() {
    // Files in public/ are sent with max-age=0 by default, so repeat visits fetched everything again. Fonts never change;
    // the rest keeps its file name when replaced, so a month, not "forever". Not in development, where files are edited.
    const keep = (source, seconds) => ({ source, headers: [{ key: 'Cache-Control', value: `public, max-age=${seconds}, stale-while-revalidate=86400` }] });
    const MONTH = 2592000;
    const caching = process.env.NODE_ENV !== 'production' ? [] : [
      ...['/outcrowd', '/img', '/brand', '/video', '/svg', '/placeholder', '/sirpi/frames'].map((dir) => keep(`${dir}/:path*`, MONTH)),
      keep('/outcrowd/fonts/:path*', 31536000),
      keep('/fonts/:path*', 31536000),
    ];
    return [
      ...caching,
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
      // the admin's live prize preview: framed by /admin only
      { source: '/sirpi/prize-preview', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'X-Frame-Options', value: 'SAMEORIGIN' }] },
    ];
  },
};
export default nextConfig;
