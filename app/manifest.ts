// /manifest.webmanifest — the site's name and icon when saved to a phone's home screen.
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Beyondlogik',
    short_name: 'Beyondlogik',
    description: 'Beyondlogik builds intelligent software for enterprises, campuses and growing teams.',
    start_url: '/',
    display: 'browser',
    background_color: '#080808',
    theme_color: '#080808',
    icons: [
      { src: '/brand/icon-96.png', sizes: '96x96', type: 'image/png' },
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  };
}
