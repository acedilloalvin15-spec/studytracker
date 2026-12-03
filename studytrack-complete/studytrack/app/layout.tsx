import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { OfflineBanner } from '@/components/pwa/offline-banner'
import { RegisterSW } from '@/components/pwa/register-sw'
import { SplashScreen } from '@/components/splash-screen'
import './globals.css'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'http://localhost:3000'),
  ),
  title: {
    default: 'Focus Cadence — Never miss a deadline again',
    template: '%s · Focus Cadence',
  },
  description:
    'Focus Cadence is a free study planner for students. Track deadlines, organize your weekly class schedule, and get a smart review plan before every exam.',
  keywords: ['study planner', 'student planner', 'homework tracker', 'exam review', 'class schedule'],
  applicationName: 'Focus Cadence',
  appleWebApp: { capable: true, title: 'Focus Cadence', statusBarStyle: 'default' },
  openGraph: {
    title: 'Focus Cadence — Never miss a deadline again',
    description:
      'Track deadlines, plan your week, and review every subject before exams.',
    type: 'website',
  },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  // The on-screen keyboard shrinks the page instead of pushing it around (fixes the chat screen sliding).
  interactiveWidget: 'resizes-content',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8fc' },
    { media: '(prefers-color-scheme: dark)', color: '#141728' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        {/* Skip the splash instantly (before first paint) if it already played this session. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('focuscadence-splash-seen'))document.documentElement.setAttribute('data-splash','seen')}catch(e){}`,
          }}
        />
      </head>
      <body>
        <SplashScreen />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
          <Toaster richColors position="top-center" />
          <OfflineBanner />
          <RegisterSW />
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
