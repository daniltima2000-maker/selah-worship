import type { Metadata } from 'next';
import './globals.css';
import "./refined-interface.css";

export const metadata: Metadata = {
  title: 'Selah Worship — пространство команды',
  description: 'Песни, аккорды, плейбэки и расписание worship-команды.',
  manifest: '/site.webmanifest',
  icons: {
    icon: [{ url: '/favicon.png', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Selah Worship',
    description: 'Песни, аккорды, плейбэки и расписание worship-команды.',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Selah Worship' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Selah Worship',
    description: 'Песни, аккорды, плейбэки и расписание worship-команды.',
    images: ['/og.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
