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
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 sm:gap-2.5 group"
        >
          <img
            src="/escudo.png"
            alt="Escudo Zócalo FC"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain drop-shadow-[0_0_8px_rgba(227,199,138,0.25)] group-hover:scale-105 transition-transform"
          />
          <div className="leading-tight">
            <span className="font-display text-lg sm:text-xl font-bold tracking-wide text-[#E3C78A] uppercase whitespace-nowrap">
              Zócalo FC
            </span>
            <span className="hidden sm:block text-[10px] font-medium uppercase tracking-widest text-teal-400">
              Temporada 2026
            </span>
          </div>
        </Link>

        <nav className="flex min-w-0 items-center gap-0.5 sm:gap-2 overflow-x-auto">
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
                aria-label={item.label}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1.5 text-xs sm:text-sm font-medium transition-all whitespace-nowrap ${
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
