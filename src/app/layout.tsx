import type { Metadata } from 'next'
import './globals.css'
import { ThemeProvider } from 'next-themes'
import { Geist_Mono, Newsreader, Plus_Jakarta_Sans } from 'next/font/google'
import { PortalProvider } from '@/components/portal-context'

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
})

const fontMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'Eupnea Accelerator | Founder Delivery Platform',
    template: '%s | Eupnea Accelerator',
  },
  description:
    'Participant delivery platform for the December 2026 Cohort (9-Week Extended Holiday Track · UK Market Expansion) — Orientation, Weekly Progress, Bookings, Calendar, Partners, and Advisory Support.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${newsreader.variable} ${fontMono.variable} antialiased`}
    >
      <body className="min-h-screen font-sans bg-background text-foreground selection:bg-primary/25">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          storageKey="eupnea-atelier-theme-v3"
          enableSystem={false}
        >
          <PortalProvider>{children}</PortalProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
