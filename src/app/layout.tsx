import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Montserrat } from 'next/font/google';
import './globals.css';
import { AppProviders } from '@/components/providers/AppProviders';
import { AppShell } from '@/components/layout/AppShell';
import { PrivacyNoticeModal } from '@/components/privacy/PrivacyNoticeModal';
import { GlobalTagPopupHost } from '@/components/ui/GlobalTagPopupHost';
import ModalStacker from '@/components/ModalStacker';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'WWME Diocese of Parañaque',
  description:
    'Worldwide Marriage Encounter — Diocese of Parañaque Portal for community life, AO2019 Weekend Program, Love Circles, financial stewardship, secretariat, and safe environment.',
  manifest: '/manifest.webmanifest',
  applicationName: 'WWME DOP',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'WWME DOP',
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  themeColor: '#CB333B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={montserrat.variable} suppressHydrationWarning>
      <body className="min-h-svh overflow-x-clip bg-[#FAF9F6] text-[#53565A] antialiased">
        <AppProviders>
          <Suspense fallback={<div className="min-h-svh bg-[#FAF9F6]" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
          <PrivacyNoticeModal />
          <GlobalTagPopupHost />
          <ModalStacker />
        </AppProviders>
      </body>
    </html>
  );
}
