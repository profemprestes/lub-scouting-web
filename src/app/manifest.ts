import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Rumbo Basket · Scouting LUB 26/27',
    short_name: 'Rumbo Basket',
    description:
      'Scouting colectivo, comparador pre-partido, análisis individual y simulación Monte Carlo de la Liga Uruguaya de Básquetbol 2026/2027.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F2F4F7',
    theme_color: '#0E3A8A',
    lang: 'es',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
