'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Trophy, Users, Calendar, Vote, Tv, Shield } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Inicio', icon: Trophy },
  { href: '/plantel', label: 'Plantel', icon: Users },
  { href: '/partidos', label: 'Partidos', icon: Calendar },
  { href: '/votar', label: 'Votar', icon: Vote },
  { href: '/proyectar', label: 'Gala', icon: Tv },
  { href: '/admin', label: 'Admin', icon: Shield },
];

export function Navbar() {
  const pathname = usePathname();

  // En /proyectar o /votar ocultamos o minimizamos la barra si se desea,
  // pero mantenerla accesible (excepto en /proyectar fullscreen) es útil.
  if (pathname === '/proyectar') {
    return null;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#090D16]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 group-hover:bg-emerald-500/25 transition-colors">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-xl font-bold tracking-wide text-white uppercase">
              Zócalo FC
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-emerald-400">
              Temporada 2026
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
