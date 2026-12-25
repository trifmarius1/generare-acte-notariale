import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { usePreferences } from '@/store/usePreferences';
import { DEFAULT_OFFICE_SETTINGS, getOfficeSettings } from '@/store/db';
import type { OfficeSettings } from '@/domain/types';
import {
  BookLawIcon,
  CalculatorIcon,
  CloseIcon,
  DashboardIcon,
  DocumentEditIcon,
  FolderArchiveIcon,
  MenuIcon,
  MoonIcon,
  PlusIcon,
  ScalesIcon,
  ShieldLockIcon,
  SunIcon,
} from './Icons';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: (props: { className?: string }) => ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Tablou de bord',
    shortLabel: 'Acasă',
    subtitle: 'Sumar birou & inițiere rapidă',
    icon: DashboardIcon,
  },
  {
    to: '/atelier',
    label: 'Atelier Acte',
    shortLabel: 'Atelier',
    subtitle: 'Redactare, scanare buletin & previzualizare A4',
    icon: DocumentEditIcon,
  },
  {
    to: '/legislatie',
    label: 'Monitor Legislativ',
    shortLabel: 'Legislație',
    subtitle: 'Ultimele modificări legale & ghid practic',
    icon: BookLawIcon,
  },
  {
    to: '/calculatoare',
    label: 'Calculatoare',
    shortLabel: 'Calcule',
    subtitle: 'Impozit, taxe cadastru, onorarii & liste de acte',
    icon: CalculatorIcon,
  },
  {
    to: '/arhiva',
    label: 'Dosare & Birou',
    shortLabel: 'Arhivă',
    subtitle: 'Dosare salvate, clienți & datele biroului',
    icon: FolderArchiveIcon,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme, toasts, dismissToast } = usePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [office, setOffice] = useState<OfficeSettings>(DEFAULT_OFFICE_SETTINGS);
  const location = useLocation();

  useEffect(() => {
    void getOfficeSettings().then(setOffice).catch(() => {});
  }, [location.pathname]);

  const activeNav =
    NAV_ITEMS.find((item) =>
      item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
    ) ?? NAV_ITEMS[0];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-all ${
      isActive
        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold shadow-[inset_0_0_0_1px_var(--accent-border)]'
        : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--text-ink)]">
      {/* Desktop Slim 240px Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        <div className="h-14 px-4 flex items-center border-b border-[var(--border-subtle)]">
          <Link to="/" className="flex items-center gap-2.5 min-w-0 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-indigo-700 text-white flex items-center justify-center shrink-0 shadow-sm shadow-indigo-500/25">
              <ScalesIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-display font-bold text-sm leading-tight text-[var(--text-ink)] truncate">
                Notariat Digital
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                Birou notarial · România
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigație principală">
          <p className="px-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Spațiu de lucru
          </p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-muted)] group-hover:text-[var(--text-ink)]'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2.5">
          <Link
            to="/arhiva?tab=birou"
            className="block rounded-xl bg-[var(--bg-subtle)]/80 hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] px-3 py-2.5 transition-colors"
          >
            <p className="text-xs font-semibold text-[var(--text-ink)] truncate">
              {office.birouNotarial}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
              {office.numeNotar}
            </p>
          </Link>

          <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-emerald-500/8 border border-emerald-500/20 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <ShieldLockIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Salvat doar pe acest calculator</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-950/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col h-full shadow-2xl">
            <div className="h-14 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center">
                  <ScalesIcon className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-sm">Notariat Digital</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-muted)]"
                aria-label="Închide meniul"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={navLinkClass}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-emerald-500/8 border border-emerald-500/20 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldLockIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Datele rămân doar pe acest calculator</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Right Column: Sticky Translucent Top Bar + Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)] bg-white/80 dark:bg-[#09090B]/80 backdrop-blur-md">
          <div className="h-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)]"
                aria-label="Deschide meniul"
              >
                <MenuIcon className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm sm:text-[15px] text-[var(--text-ink)] truncate">
                    {activeNav.label}
                  </span>
                  <span className="hidden md:inline-block text-[var(--border-strong)]">/</span>
                  <span className="hidden md:inline-block text-xs text-[var(--text-muted)] truncate">
                    {activeNav.subtitle}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link to="/atelier" className="btn-primary py-1.5 px-3 text-xs sm:text-[13px]">
                <PlusIcon className="w-3.5 h-3.5" />
                <span>Act nou</span>
              </Link>
              <button
                type="button"
                onClick={toggleTheme}
                className="w-9 h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-ink)] flex items-center justify-center transition-colors cursor-pointer"
                aria-label={theme === 'dark' ? 'Comută la modul luminos' : 'Comută la modul întunecat'}
                title={theme === 'dark' ? 'Mod luminos' : 'Mod întunecat'}
              >
                {theme === 'dark' ? <SunIcon className="w-4 h-4" /> : <MoonIcon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 pb-20 lg:pb-10">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-white/85 dark:bg-[#09090B]/85 backdrop-blur-md grid grid-cols-5 px-1 py-1.5"
        aria-label="Navigație rapidă mobil"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Modern Toast Notifications */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`rounded-xl px-4 py-3 text-sm font-medium shadow-xl border backdrop-blur-md flex items-center justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-rose-950/95 text-rose-50 border-rose-800/80'
                  : t.tone === 'info'
                    ? 'bg-zinc-900/95 text-zinc-50 border-zinc-700/80'
                    : 'bg-zinc-950/95 text-zinc-50 border-emerald-500/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    t.tone === 'error'
                      ? 'bg-rose-400'
                      : t.tone === 'info'
                        ? 'bg-indigo-400'
                        : 'bg-emerald-400'
                  }`}
                />
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
                aria-label="Închide notificarea"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
