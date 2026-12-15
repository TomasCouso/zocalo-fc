import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Plus_Jakarta_Sans, Barlow_Condensed } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
});

const barlow = Barlow_Condensed({
  variable: '--font-barlow',
  weight: ['500', '600', '700', '800'],
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Zócalo FC — Estadísticas y Gala de Premios',
  description:
    'Portal oficial del equipo: estadísticas anuales, plantel, historial de partidos y gala de premios en vivo.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${jakarta.variable} ${barlow.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#090D16] text-slate-100 selection:bg-emerald-500/30 selection:text-emerald-200">
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
