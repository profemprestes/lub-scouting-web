import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { BottomNav, TopNavLinks } from '@/components/scouting/BottomNav';
import './globals.css';

export const metadata: Metadata = {
  title: 'LUB 26/27 · Centro de Scouting',
  description:
    'Scouting colectivo, matchup pre-partido y análisis individual de la Liga Uruguaya de Básquetbol 2026/2027.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0F3578',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-[var(--bg-page)] text-[var(--ink)]">
        <header className="no-print sticky top-0 z-30 border-b border-[var(--hair)] bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 group min-h-[40px]">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-extrabold tracking-tight text-white shadow-xs">
                LUB
              </span>
              <div className="leading-tight">
                <div className="text-sm font-extrabold tracking-tight text-[var(--ink)] group-hover:text-[var(--accent)]">
                  LUB 26/27 Scouting
                </div>
                <div className="text-[11px] font-medium text-[var(--mute)]">
                  Liga Uruguaya de Básquetbol
                </div>
              </div>
            </Link>

            <TopNavLinks />
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-3 pt-4 pb-24 sm:px-6 md:pb-8 print:max-w-none print:p-0">
          {children}
        </main>

        <BottomNav />
      </body>
    </html>
  );
}
