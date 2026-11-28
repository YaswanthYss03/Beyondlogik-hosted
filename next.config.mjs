/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // the scroll/interaction runtime is imperative; avoid double-mount in dev
  devIndicators: false, // no "N" badge over the replica's bottom-left corner in dev (errors are still shown)
  images: { unoptimized: true },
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
};
export default nextConfig;
