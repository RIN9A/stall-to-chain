import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'От ларька до торговой сети',
  description: 'Игра про магазин: закупки, продажи, автоматизация и рост бизнеса',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-amber-50 text-stone-800 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}