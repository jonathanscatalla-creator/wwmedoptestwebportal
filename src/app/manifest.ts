import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'WWME Diocese of Parañaque',
    short_name: 'WWME DOP',
    description: 'Worldwide Marriage Encounter — Diocese of Parañaque Portal',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#FAF9F6',
    theme_color: '#CB333B',
    categories: ['lifestyle', 'social'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512-maskable.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Daily 10/10 Dialogue',
        short_name: '10/10 Dialogue',
        description: 'Open your private Daily 10/10 Dialogue space.',
        url: '/dialogue',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
      {
        name: 'Register for a Weekend',
        short_name: 'Apply Now',
        description: 'Apply for an upcoming WWME Diocese of Parañaque Weekend.',
        url: '/apply',
        icons: [
          {
            src: '/icons/icon-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
        ],
      },
    ],
  };
}
