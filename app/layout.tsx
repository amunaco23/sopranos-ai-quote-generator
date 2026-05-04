import type { Metadata } from 'next';
import { Fira_Mono } from 'next/font/google';
import './globals.css';

const firaMono = Fira_Mono({
  weight: ['400', '500', '700'],
  subsets: ['latin'],
  variable: '--font-fira-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Sopranos Quote Generator',
  description: 'Type a message. Get a Sopranos quote.',
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={firaMono.variable}>
      <head>
        <meta name="theme-color" content="#111111" />
      </head>
      <body className={firaMono.className}>{children}</body>
    </html>
  );
}
