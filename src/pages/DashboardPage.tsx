import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { DraftRecord, LegislationItem, OfficeSettings } from '@/domain/types';
import { DEFAULT_OFFICE_SETTINGS, getOfficeSettings, listClients, listDrafts } from '@/store/db';
import { getTemplateById, TEMPLATES } from '@/lib/templates';
import { loadLegislationFeed } from '@/data/legislatie';
import {
  BookLawIcon,
  CalculatorIcon,
  DocumentEditIcon,
  FolderArchiveIcon,
  PlusIcon,
  ShieldLockIcon,
} from '@/components/Icons';

const CATEGORY_BADGES: Record<string, string> = {
  'Tranzacții imobiliare': 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25',
  'Mandate și declarații': 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/25',
  'Succesiuni și familie': 'bg-violet-50 text-violet-700 border-violet-200/80 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/25',
};

function badgeForCategory(cat: string): string {
  return (
    CATEGORY_BADGES[cat] ??
    'bg-zinc-100 text-zinc-700 border-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700'
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [office, setOffice] = useState<OfficeSettings>(DEFAULT_OFFICE_SETTINGS);
  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [clientCount, setClientCount] = useState(0);
  const [legislation, setLegislation] = useState<LegislationItem[]>([]);

  useEffect(() => {
    void (async () => {
      const [s, d, c, leg] = await Promise.all([
        getOfficeSettings(),
        listDrafts(),
        listClients(),
        loadLegislationFeed(),
      ]);
      setOffice(s);
      setDrafts(d);
      setClientCount(c.length);
      setLegislation(leg.items);
    })();
  }, []);

  const todayLabel = new Date().toLocaleDateString('ro-RO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const highlights = legislation.slice(0, 3);

  return (
    <div className="space-y-8">
      {/* Crisp Compact Welcome Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-500/12 dark:text-emerald-300 dark:border-emerald-500/25">
              <ShieldLockIcon className="w-3 h-3" />
              <span>Confidențial · Date salvate pe acest calculator</span>
            </span>
            <span className="text-xs text-[var(--text-muted)] capitalize">{todayLabel}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-ink)] leading-tight">
            {office.birouNotarial}
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Notar public <strong className="font-semibold text-[var(--text-ink)]">{office.numeNotar}</strong> · {office.cameraNotarilor}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/calculatoare" className="btn-secondary">
            <CalculatorIcon className="w-4 h-4 text-[var(--text-muted)]" />
            <span>Calculatoare taxe</span>
          </Link>
          <Link to="/atelier" className="btn-primary">
            <PlusIcon className="w-4 h-4" />
            <span>Redactează act nou</span>
          </Link>
        </div>
      </section>

      {/* Bento KPI Metric Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/arhiva"
          className="legal-card p-5 hover:border-indigo-500/40 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Dosare salvate</p>
            <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400 flex items-center justify-center">
              <FolderArchiveIcon className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold tabular-nums mt-3 text-[var(--text-ink)]">
            {drafts.length}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Salvate pe acest calculator</p>
        </Link>

        <Link
          to="/arhiva?tab=clienti"
          className="legal-card p-5 hover:border-indigo-500/40 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Clienți în arhivă</p>
            <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400 flex items-center justify-center">
              <ShieldLockIcon className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold tabular-nums mt-3 text-[var(--text-ink)]">
            {clientCount}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Date clienți gata de refolosit</p>
        </Link>

        <Link
          to="/legislatie"
          className="legal-card p-5 hover:border-indigo-500/40 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Monitor Legislativ</p>
            <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center">
              <BookLawIcon className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold tabular-nums mt-3 text-[var(--text-ink)]">
            {legislation.length}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Noutăți și legi în vigoare</p>
        </Link>

        <Link
          to="/atelier"
          className="legal-card p-5 hover:border-indigo-500/40 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Modele autentice</p>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400 flex items-center justify-center">
              <DocumentEditIcon className="w-4 h-4" />
            </span>
          </div>
          <p className="font-display text-3xl font-bold tabular-nums mt-3 text-[var(--text-ink)]">
            {TEMPLATES.length}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Gata de tipărit (PDF / Word)</p>
        </Link>
      </section>

      {/* Quick Create Bento Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
              Inițiere rapidă act notarial
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Alegeți actul dorit — pagina A4 se completează automat pe măsură ce introduceți datele.
            </p>
          </div>
          <Link
            to="/atelier"
            className="text-xs sm:text-sm font-semibold text-[var(--accent-text)] hover:underline shrink-0"
          >
            Toate cele {TEMPLATES.length} modele →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPLATES.slice(0, 6).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => navigate(`/atelier?template=${tpl.id}`)}
              className="legal-card p-5 text-left hover:border-indigo-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all group cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeForCategory(
                      tpl.categorie,
                    )}`}
                  >
                    {tpl.categorie}
                  </span>
                  <span className="text-xs tabular-nums text-[var(--text-muted)]">
                    ~{tpl.timpEstimat}
                  </span>
                </div>
                <h3 className="font-display font-bold text-[15px] text-[var(--text-ink)] group-hover:text-[var(--accent)] transition-colors">
                  {tpl.titlu}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                  {tpl.descriere}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)]">
                <span className="text-[11px] font-medium text-[var(--text-muted)] truncate">
                  {tpl.temeiPrincipal}
                </span>
                <span className="text-xs font-semibold text-[var(--accent)] opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0">
                  Deschide →
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Two-Column Lower Bento: Recent Drafts + Legislative Radar */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Recent Local Drafts (3/5) */}
        <div className="lg:col-span-3 legal-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400 flex items-center justify-center">
                <FolderArchiveIcon className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-ink)]">
                  Dosare recente
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Salvate pe acest calculator, gata de reluat oricând
                </p>
              </div>
            </div>
            <Link
              to="/arhiva"
              className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
            >
              Vezi arhiva →
            </Link>
          </div>

          {drafts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/40 p-8 text-center space-y-2.5">
              <p className="text-sm font-semibold text-[var(--text-ink)]">
                Nu aveți încă proiecte salvate local
              </p>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Începeți un act în Atelier și apăsați „Salvează” pentru a-l păstra pe acest calculator.
              </p>
              <div className="pt-2">
                <Link to="/atelier" className="btn-primary text-xs">
                  <PlusIcon className="w-3.5 h-3.5" />
                  <span>Creează primul dosar</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {drafts.slice(0, 5).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => navigate(`/atelier?draft=${d.id}`)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/70 px-3 -mx-3 rounded-xl transition-colors cursor-pointer group"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-ink)] group-hover:text-[var(--accent)] truncate transition-colors">
                      {d.titlu}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                      {getTemplateById(d.templateId).titluScurt} ·{' '}
                      <span className="tabular-nums">Dosar {d.form.nrDosar}</span>
                    </p>
                  </div>
                  <span className="text-xs tabular-nums text-[var(--text-muted)] shrink-0">
                    {new Date(d.updatedAt).toLocaleDateString('ro-RO')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Legislative Highlights (2/5) */}
        <div className="lg:col-span-2 legal-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400 flex items-center justify-center">
                <BookLawIcon className="w-4 h-4" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-ink)]">
                  Monitor Legislativ
                </h2>
                <p className="text-xs text-[var(--text-muted)]">Repere esențiale în vigoare</p>
              </div>
            </div>
            <Link
              to="/legislatie"
              className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
            >
              Toate →
            </Link>
          </div>

          <div className="space-y-2.5">
            {highlights.map((item) => (
              <Link
                key={item.id}
                to="/legislatie"
                className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 hover:bg-[var(--bg-subtle)]/75 hover:border-indigo-500/40 p-3.5 transition-all"
              >
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {item.categorie}
                  </span>
                  <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                    {item.status} · {item.ultimaVerificare}
                  </span>
                </div>
                <p className="text-[13.5px] font-semibold text-[var(--text-ink)] leading-snug">
                  {item.titlu}
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2 leading-relaxed">
                  {item.rezumatPractica}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
