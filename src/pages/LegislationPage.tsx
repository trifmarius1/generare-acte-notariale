import { useEffect, useMemo, useState } from 'react';
import type { LegislationCategory, LegislationItem, LegislationStatus } from '@/domain/types';
import { loadLegislationFeed } from '@/data/legislatie';
import { BookLawIcon, ExternalLinkIcon } from '@/components/Icons';

const CATEGORIES: ('Toate' | LegislationCategory)[] = [
  'Toate',
  'Codul Fiscal',
  'Codul Civil',
  'Legea 36/1995 & UNNPR',
  'Cadastru & ANCPI',
  'ONPCSB & AML',
  'Tarife & Onorarii',
];

const STATUSES: ('Toate' | LegislationStatus)[] = [
  'Toate',
  'Actualizat recent',
  'Atenție practică',
  'În vigoare',
];

export default function LegislationPage() {
  const [items, setItems] = useState<LegislationItem[]>([]);
  const [source, setSource] = useState<'live-json' | 'fallback'>('live-json');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'Toate' | LegislationCategory>('Toate');
  const [status, setStatus] = useState<'Toate' | LegislationStatus>('Toate');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void loadLegislationFeed().then((res) => {
      setItems(res.items);
      setSource(res.source);
    });
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'Toate' && item.categorie !== category) return false;
      if (status !== 'Toate' && item.status !== status) return false;
      if (!q) return true;
      return (
        item.titlu.toLowerCase().includes(q) ||
        item.actNormativ.toLowerCase().includes(q) ||
        item.rezumatPractica.toLowerCase().includes(q) ||
        item.impactZilnic.some((line) => line.toLowerCase().includes(q))
      );
    });
  }, [items, query, category, status]);

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8C6625] dark:text-[#D4AF6A] mb-1">
            <BookLawIcon className="w-4 h-4" />
            <span>Monitor Legislativ Notarial</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[var(--text-ink)]">
            Legislație actualizată &amp; practică zilnică
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-2xl">
            Sinteză structurată a actelor normative esențiale pentru notarii publici din România, cu impact practic, checklist-uri de verificare și trimiteri directe către sursele oficiale.
          </p>
        </div>
        <div className="text-xs text-[var(--text-muted)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 self-start sm:self-auto">
          Sursă date: <strong className="text-[var(--text-ink)]">{source === 'live-json' ? 'public/data/legislatie.json' : 'Arhivă offline integrată'}</strong>
        </div>
      </header>

      {/* Search & Filters */}
      <section className="legal-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label htmlFor="leg-search" className="legal-label">
              Caută după lege, articol, instituție sau termen (ex: „D208”, „ONPCSB”, „RNNEOS”, „1%”)
            </label>
            <input
              id="leg-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Caută în monitorul legislativ..."
              className="legal-input"
            />
          </div>
          <div>
            <label htmlFor="leg-status" className="legal-label">
              Stare / Prioritate
            </label>
            <select
              id="leg-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as 'Toate' | LegislationStatus)}
              className="legal-input"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#0F2537] text-white dark:bg-[#D4AF6A] dark:text-[#0B1219]'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Results */}
      <section className="space-y-4">
        <p className="text-xs font-semibold text-[var(--text-muted)]">
          Afișate {filtered.length} din {items.length} fișe legislative
        </p>

        {filtered.length === 0 ? (
          <div className="legal-card p-10 text-center space-y-2">
            <p className="font-serif text-lg font-bold">Niciun rezultat pentru filtrele selectate</p>
            <p className="text-sm text-[var(--text-muted)]">Încercați un alt termen de căutare sau resetați categoria.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('Toate');
                setStatus('Toate');
              }}
              className="btn-secondary mt-2"
            >
              Resetează filtrele
            </button>
          </div>
        ) : (
          filtered.map((item) => (
            <article key={item.id} className="legal-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--gold-soft)] text-[#7A5921] dark:text-[#E3C386]">
                    {item.categorie}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                      item.status === 'Actualizat recent'
                        ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200'
                        : item.status === 'Atenție practică'
                          ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <span className="text-xs text-[var(--text-muted)]">
                  În vigoare din {item.dataVigoare} · Verificat: {item.ultimaVerificare}
                </span>
              </div>

              <div>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[var(--text-ink)]">
                  {item.titlu}
                </h2>
                <p className="text-xs font-semibold text-[#8C6625] dark:text-[#D4AF6A] mt-0.5">
                  {item.actNormativ}
                </p>
              </div>

              <div className="rounded-xl bg-[var(--bg-subtle)]/70 p-4 border border-[var(--border-subtle)]">
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Ce se aplică în practica zilnică
                </p>
                <p className="text-sm text-[var(--text-ink)] leading-relaxed">{item.rezumatPractica}</p>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
                  Checklist de verificare la birou
                </p>
                <ul className="space-y-2">
                  {item.impactZilnic.map((step, idx) => {
                    const key = `${item.id}-${idx}`;
                    const checked = Boolean(checkedSteps[key]);
                    return (
                      <li key={key}>
                        <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStep(key)}
                            className="mt-1 rounded border-[var(--border-strong)] accent-[#0F2537]"
                          />
                          <span className={checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-ink)]'}>
                            {step}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
                {item.surse.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-1.5"
                  >
                    <span>{src.label}</span>
                    <ExternalLinkIcon className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            </article>
          ))
        )}
      </section>

      <footer className="rounded-xl border border-dashed border-[var(--border-strong)] p-4 text-xs text-[var(--text-muted)]">
        <strong className="text-[var(--text-ink)]">Actualizare facilă:</strong> Fișele legislative sunt alimentate din{' '}
        <code className="px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">public/data/legislatie.json</code>. Puteți adăuga oricând modificări din Monitorul Oficial sau circulare UNNPR editând acel fișier JSON fără a recompila logica aplicației.
      </footer>
    </div>
  );
}
