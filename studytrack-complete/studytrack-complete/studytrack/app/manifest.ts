import type { MetadataRoute } from 'next'

type ManifestWithRelated = Omit<
  MetadataRoute.Manifest,
  'related_applications' | 'prefer_related_applications'
> & {
  prefer_related_applications?: boolean
  related_applications?: Array<{
    platform: string
    id?: string
    url?: string
  }>
}

export default function manifest(): MetadataRoute.Manifest {
  const config: ManifestWithRelated = {
    id: '/',
    name: 'Focus Cadence',
    short_name: 'Focus Cadence',
    description: 'Track deadlines, plan your week, and review every subject before exams.',
    lang: 'en',
    categories: ['education', 'productivity'],
    start_url: '/dashboard',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#4f46e5',
    // Prefer the Android APK/TWA over Chrome's browser PWA install prompt.
    prefer_related_applications: true,
    related_applications: [
      {
        platform: 'play',
        id: 'app.vercel.studytracker_eight_theta.twa',
      },
    ],
    shortcuts: [
      { name: 'Deadlines', short_name: 'Tasks', url: '/tasks', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Schedule', short_name: 'Schedule', url: '/schedule', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'Reviewer maker', short_name: 'Reviewer', url: '/reviewers', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
    ],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }

  return config as MetadataRoute.Manifest
}
