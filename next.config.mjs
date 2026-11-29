/** @type {import('next').NextConfig} */

// `npm run export` (STATIC_EXPORT=1) builds a plain static site into out/ for any web host. A static export has no
// server, so it drops the redirects and the /sirpi-api proxy below (Next would refuse to build with them), and writes
// every page as <route>/index.html (trailingSlash) so /about-us works on hosts that do not map /about-us → about-us.html.
const isExport = process.env.STATIC_EXPORT === '1';

const nextConfig = {
  reactStrictMode: false, // the scroll/interaction runtime is imperative; avoid double-mount in dev
  devIndicators: false, // no "N" badge over the replica's bottom-left corner in dev (errors are still shown)
  images: { unoptimized: true },
  ...(isExport
    ? { output: 'export', trailingSlash: true }
    : {
        // Old URLs → the current pages (Cases became Products; Insights became the Blog; About became About us).
        async redirects() {
          return [
            { source: '/cases', destination: '/products', permanent: false },
            { source: '/branding-page', destination: '/services', permanent: false },
            { source: '/about', destination: '/about-us', permanent: false },
            { source: '/insights', destination: '/blog', permanent: false },
            { source: '/insights/:slug', destination: '/blog/:slug', permanent: false },
          ];
        },
        // Sirpi contest backend (backend/sirpi): same-origin proxy so its login cookie is first-party.
        async rewrites() {
          const api = process.env.SIRPI_API_URL || 'http://127.0.0.1:8787';
          return [{ source: '/sirpi-api/:path*', destination: `${api}/api/:path*` }];
        },
      }),
};
export default nextConfig;
