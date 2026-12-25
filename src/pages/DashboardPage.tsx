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
  ShieldLockIcon,
} from '@/components/Icons';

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
      {/* Executive Hero Header */}
      <section className="legal-card p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-[#A67C37]/8 rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold bg-[var(--gold-soft)] text-[#7A5921] dark:text-[#E3C386] border border-[var(--border-subtle)]">
              <ShieldLockIcon className="w-3.5 h-3.5" />
              <span>100% local în browser · Datele clienților nu părăsesc biroul</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-ink)]">
              {office.birouNotarial}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-muted)]">
              Notar public <strong className="text-[var(--text-ink)]">{office.numeNotar}</strong> · {office.cameraNotarilor} ·{' '}
              <span className="capitalize">{todayLabel}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/atelier" className="btn-primary">
              <DocumentEditIcon className="w-4 h-4" />
              <span>Redactează act nou</span>
            </Link>
            <Link to="/calculatoare" className="btn-secondary">
              <CalculatorIcon className="w-4 h-4" />
              <span>Calculatoare taxe</span>
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/arhiva" className="legal-card p-5 hover:border-[var(--gold)] transition-colors">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Dosare salvate</p>
          <p className="font-serif text-3xl font-bold mt-1.5 text-[var(--text-ink)]">{drafts.length}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">În arhiva locală IndexedDB</p>
        </Link>

        <Link to="/arhiva?tab=clienti" className="legal-card p-5 hover:border-[var(--gold)] transition-colors">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Clienți în arhivă</p>
          <p className="font-serif text-3xl font-bold mt-1.5 text-[var(--text-ink)]">{clientCount}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Profiluri PF/PJ reutilizabile</p>
        </Link>

        <Link to="/legislatie" className="legal-card p-5 hover:border-[var(--gold)] transition-colors">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Monitor Legislativ</p>
          <p className="font-serif text-3xl font-bold mt-1.5 text-[var(--text-ink)]">{legislation.length}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Acte normative &amp; norme active</p>
        </Link>

        <Link to="/atelier" className="legal-card p-5 hover:border-[var(--gold)] transition-colors">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Modele autentice</p>
          <p className="font-serif text-3xl font-bold mt-1.5 text-[var(--text-ink)]">{TEMPLATES.length}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">Previzualizare A4 + PDF/DOCX</p>
        </Link>
      </section>

      {/* Quick Create Shortcuts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-[var(--text-ink)]">Inițiere rapidă act notarial</h2>
            <p className="text-sm text-[var(--text-muted)]">Alegeți modelul pentru a deschide Atelierul de redactare cu previzualizare A4 în timp real.</p>
          </div>
          <Link to="/atelier" className="text-sm font-semibold text-[#0F2537] dark:text-[#D4AF6A] hover:underline shrink-0">
            Toate modelele →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TEMPLATES.slice(0, 6).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => navigate(`/atelier?template=${tpl.id}`)}
              className="legal-card p-5 text-left hover:border-[var(--gold)] hover:shadow-md transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  {tpl.categorie}
                </span>
                <span className="text-xs text-[var(--text-muted)]">~{tpl.timpEstimat}</span>
              </div>
              <h3 className="font-serif font-bold text-base text-[var(--text-ink)] group-hover:text-[#0F2537] dark:group-hover:text-[#D4AF6A]">
                {tpl.titlu}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2 leading-relaxed">
                {tpl.descriere}
              </p>
              <p className="text-[11px] font-medium text-[#8C6625] dark:text-[#D4AF6A] mt-3">
                {tpl.temeiPrincipal}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Two-Column Lower Section: Recent Drafts + Legislative Highlights */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Local Drafts */}
        <div className="legal-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FolderArchiveIcon className="w-5 h-5 text-[var(--gold)]" />
              <h2 className="font-serif text-lg font-bold">Dosare recente</h2>
            </div>
            <Link to="/arhiva" className="text-xs font-semibold text-[#0F2537] dark:text-[#D4AF6A] hover:underline">
              Deschide arhiva
            </Link>
          </div>

          {drafts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] p-6 text-center space-y-2">
              <p className="text-sm font-semibold text-[var(--text-ink)]">Nu aveți încă proiecte salvate local</p>
              <p className="text-xs text-[var(--text-muted)]">
                Începeți un act în Atelier și apăsați „Salvează în Dosare” pentru a-l relua oricând offline.
              </p>
              <div className="pt-2">
                <Link to="/atelier" className="btn-primary text-xs">
                  Creează primul dosar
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
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-subtle)]/60 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-ink)] truncate">{d.titlu}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {getTemplateById(d.templateId).titluScurt} · Dosar {d.form.nrDosar}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--text-muted)] shrink-0">
                    {new Date(d.updatedAt).toLocaleDateString('ro-RO')}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Legislative Highlights */}
        <div className="legal-card p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookLawIcon className="w-5 h-5 text-[var(--gold)]" />
              <h2 className="font-serif text-lg font-bold">Repere legislative recente</h2>
            </div>
            <Link to="/legislatie" className="text-xs font-semibold text-[#0F2537] dark:text-[#D4AF6A] hover:underline">
              Tot Monitorul →
            </Link>
          </div>

          <div className="space-y-3">
            {highlights.map((item) => (
              <Link
                key={item.id}
                to="/legislatie"
                className="block rounded-xl border border-[var(--border-subtle)] p-4 hover:border-[var(--gold)] transition-colors"
              >
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--gold-soft)] text-[#7A5921] dark:text-[#E3C386]">
                    {item.categorie}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{item.status} · {item.ultimaVerificare}</span>
                </div>
                <p className="text-sm font-bold text-[var(--text-ink)] leading-snug">{item.titlu}</p>
                <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">{item.rezumatPractica}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
