import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { usePreferences } from '@/store/usePreferences';
import {
  BookLawIcon,
  CalculatorIcon,
  CloseIcon,
  DashboardIcon,
  DocumentEditIcon,
  FolderArchiveIcon,
  MenuIcon,
  MoonIcon,
  ScalesIcon,
  ShieldLockIcon,
  SunIcon,
} from './Icons';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: (props: { className?: string }) => ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Tablou de bord', shortLabel: 'Acasă', icon: DashboardIcon },
  { to: '/atelier', label: 'Atelier Acte', shortLabel: 'Atelier', icon: DocumentEditIcon },
  { to: '/legislatie', label: 'Monitor Legislativ', shortLabel: 'Legislație', icon: BookLawIcon },
  { to: '/calculatoare', label: 'Calculatoare & Verificări', shortLabel: 'Calcule', icon: CalculatorIcon },
  { to: '/arhiva', label: 'Dosare, Clienți & Birou', shortLabel: 'Arhivă', icon: FolderArchiveIcon },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme, toasts, dismissToast } = usePreferences();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#0F2537] text-white shadow-xs dark:bg-[#D4AF6A] dark:text-[#0B1219]'
        : 'text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-ink)]'
    }`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        <div className="px-5 pt-6 pb-5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0F2537] text-[#E2C285] flex items-center justify-center shrink-0 shadow-xs">
              <ScalesIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-serif font-bold text-base leading-tight tracking-tight text-[var(--text-ink)] truncate">
                Notariat Digital
              </p>
              <p className="text-xs text-[var(--text-muted)] truncate">
                Notari Publici · România
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Navigație principală">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="rounded-xl bg-[var(--gold-soft)] border border-[var(--border-subtle)] p-3 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-[#7A5921] dark:text-[#E3C386] mb-1">
              <ShieldLockIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Confidențialitate GDPR</span>
            </div>
            <p className="text-[var(--text-muted)]">
              100% local în browser — datele clienților și actele nu părăsesc biroul.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="btn-secondary w-full justify-between"
            aria-label="Comută tema luminos/întunecat"
          >
            <span className="flex items-center gap-2 text-xs">
              {theme === 'dark' ? <SunIcon className="w-4 h-4 text-[#D4AF6A]" /> : <MoonIcon className="w-4 h-4" />}
              {theme === 'dark' ? 'Mod luminos' : 'Mod întunecat'}
            </span>
            <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
              {theme === 'dark' ? 'Activ' : 'Standard'}
            </span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 -ml-1 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-ink)]"
            aria-label="Deschide meniul"
          >
            <MenuIcon className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-lg bg-[#0F2537] text-[#E2C285] flex items-center justify-center shrink-0">
            <ScalesIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-serif font-bold text-sm leading-tight truncate">Notariat Digital</p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">100% local · GDPR</p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-ink)]"
          aria-label="Schimbă tema"
        >
          {theme === 'dark' ? <SunIcon className="w-4 h-4 text-[#D4AF6A]" /> : <MoonIcon className="w-4 h-4" />}
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[82vw] bg-[var(--bg-surface)] h-full shadow-2xl flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0F2537] text-[#E2C285] flex items-center justify-center">
                  <ScalesIcon className="w-4 h-4" />
                </div>
                <span className="font-serif font-bold text-sm">Notariat Digital</span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)]"
                aria-label="Închide meniul"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setDrawerOpen(false)}
                    className={navLinkClass}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="rounded-xl bg-[var(--gold-soft)] border border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)]">
              <strong className="text-[#7A5921] dark:text-[#E3C386] block mb-0.5">100% local în browser</strong>
              Datele clienților și proiectele de acte nu părăsesc biroul.
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 pb-20 lg:pb-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur grid grid-cols-5 px-1 py-1.5"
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
                `flex flex-col items-center justify-center gap-0.5 py-1 rounded-lg text-[10px] font-semibold ${
                  isActive ? 'text-[#0F2537] dark:text-[#D4AF6A]' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="no-print fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg border flex items-center justify-between gap-3 ${
                t.tone === 'error'
                  ? 'bg-red-950 text-red-50 border-red-800'
                  : t.tone === 'info'
                    ? 'bg-[#0F2537] text-white border-[#1F3D57]'
                    : 'bg-emerald-950 text-emerald-50 border-emerald-800'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="opacity-70 hover:opacity-100"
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
