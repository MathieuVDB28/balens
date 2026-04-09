import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Balens — Smart Budget',
    short_name: 'Balens',
    description: 'Smart budget management for modern living',
    start_url: '/en/dashboard',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0D0F14',
    theme_color: '#0D0F14',
    categories: ['finance', 'productivity'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
    screenshots: [],
    shortcuts: [
      {
        name: 'Add transaction',
        url: '/en/transactions',
        description: 'Quickly add a new transaction',
      },
      {
        name: 'Dashboard',
        url: '/en/dashboard',
        description: 'View your financial overview',
      },
    ],
  }
}
