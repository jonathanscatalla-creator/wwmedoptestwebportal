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
  title: 'WWME Philippines Web Portal — Diocese of Parañaque',
  description:
    'Integrated community life, AO2019 Weekend Program, Love Circles, financial stewardship, secretariat, and safe environment portal for Worldwide Marriage Encounter Philippines.',
  manifest: '/manifest.json',
  icons: {
    icon: '/logos/WWME_Vertical_Logo_RGB_English.png',
    apple: '/logos/WWME_Vertical_Logo_RGB_English.png',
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
          <Suspense fallback={<div className="min-h-screen bg-[#FAF9F6]" />}>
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
