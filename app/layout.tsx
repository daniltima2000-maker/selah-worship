import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Selah Worship — пространство команды',
  description: 'Песни, аккорды, плейбэки и расписание worship-команды.',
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
