import { useEffect, useMemo, useState } from 'react';
import type { LegislationCategory, LegislationItem, LegislationStatus } from '@/domain/types';
import { loadLegislationFeed } from '@/data/legislatie';
import { BookLawIcon, ExternalLinkIcon } from '@/components/Icons';
import {
  foldText,
  loadFavorites,
  loadLegislationMeta,
  saveFavorites,
  summarizeLegislationCheck,
  type LegislationCheckSummary,
} from '@/lib/legislationMeta';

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
  const [checkSummary, setCheckSummary] = useState<LegislationCheckSummary | null>(null);
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  useEffect(() => {
    void loadLegislationFeed().then((res) => {
      setItems(res.items);
      setSource(res.source);
    });
    void loadLegislationMeta().then((meta) => setCheckSummary(summarizeLegislationCheck(meta)));
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const filtered = useMemo(() => {
    const terms = foldText(query).split(/\s+/).filter(Boolean);
    const list = items.filter((item) => {
      if (onlyFavorites && !favorites.includes(item.id)) return false;
      if (category !== 'Toate' && item.categorie !== category) return false;
      if (status !== 'Toate' && item.status !== status) return false;
      if (terms.length === 0) return true;
      const haystack = foldText(
        [item.titlu, item.actNormativ, item.rezumatPractica, item.categorie, ...item.impactZilnic].join(' '),
      );
      return terms.every((t) => haystack.includes(t));
    });
    // Fișele salvate apar primele, restul își păstrează ordinea.
    return [...list].sort(
      (a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)),
    );
  }, [items, query, category, status, onlyFavorites, favorites]);

  const savedCount = items.filter((i) => favorites.includes(i.id)).length;

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
            <BookLawIcon className="w-3.5 h-3.5" />
            <span>Monitor Legislativ Notarial</span>
          </div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-ink)]">
            Legislație actualizată &amp; practică zilnică
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-2xl">
            Sinteză structurată a actelor normative esențiale pentru notarii publici din România, cu impact practic, checklist-uri și trimiteri directe către sursele oficiale.
          </p>
        </div>
        <div className="text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl px-3.5 py-2 self-start sm:self-auto shadow-xs">
          Sursă date:{' '}
          <strong className="font-semibold text-[var(--text-ink)]">
            {source === 'live-json' ? 'Actualizată' : 'Mod offline'}
          </strong>
        </div>
      </header>

      {checkSummary && (
        <section
          className="legal-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3"
          aria-label="Ultima verificare automată a legislației"
        >
          <span
            className={checkSummary.unavailableSources > 0 ? 'mt-1 h-2.5 w-2.5 rounded-full shrink-0 bg-amber-500' : 'mt-1 h-2.5 w-2.5 rounded-full shrink-0 bg-emerald-500'}
            aria-hidden="true"
          />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-[var(--text-ink)]">
              Ultima verificare automată: {checkSummary.lastRunRo}
            </p>
            <p className="text-[var(--text-muted)]">
              Au fost consultate {checkSummary.totalSources} surse oficiale, dintre care{' '}
              {checkSummary.okSources} au răspuns. Verificarea se repetă automat în fiecare zi.
            </p>
            {checkSummary.unavailableSources > 0 && (
              <p className="text-[var(--text-secondary)]">
                La această verificare, {checkSummary.unavailablePortals.join(', ')} {checkSummary.unavailablePortals.length === 1 ? 'nu a răspuns temporar' : 'nu au răspuns temporar'} (
                {checkSummary.unavailableSources}{' '}
                {checkSummary.unavailableSources === 1 ? 'pagină' : 'pagini'}). Fișele rămân cele verificate
                anterior și vor fi reîmprospătate automat când sursa revine. Pentru siguranță, deschideți
                linkul oficial al fișei înainte de a folosi informația într-un act.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Search & Pill Filters */}
      <section className="legal-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2">
            <label htmlFor="leg-search" className="legal-label">
              Caută după lege, articol sau cuvânt-cheie (ex: „TVA”, „Nordis”, „succesiune”, „1%”)
            </label>
            <input
              id="leg-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Caută în monitorul legislativ..."
            autoComplete="off"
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

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            aria-pressed={onlyFavorites}
            className={
              onlyFavorites
                ? 'px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border bg-amber-500 text-white border-amber-500 shadow-xs'
                : 'px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-amber-400'
            }
          >
            ★ Salvate ({savedCount})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                category === cat
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-ink)] hover:bg-[var(--border-subtle)]/60'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Results */}
      <section className="space-y-4">
        <p className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
          Afișate {filtered.length} din {items.length} fișe legislative
        </p>

        {filtered.length === 0 ? (
          <div className="legal-card p-10 text-center space-y-2">
            <p className="font-display text-lg font-bold">Niciun rezultat pentru filtrele selectate</p>
            <p className="text-sm text-[var(--text-muted)]">
              Încercați un alt termen de căutare sau resetați categoria.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('Toate');
                setStatus('Toate');
                setOnlyFavorites(false);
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
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25">
                    {item.categorie}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      item.status === 'Actualizat recent'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25'
                        : item.status === 'Atenție practică'
                          ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
            <div className="flex items-center gap-2">
              <span className="text-xs tabular-nums text-[var(--text-muted)]">
                În vigoare din {item.dataVigoare} · Verificat: {item.ultimaVerificare}
              </span>
              <button
                type="button"
                onClick={() => toggleFavorite(item.id)}
                aria-pressed={favorites.includes(item.id)}
                aria-label={
                  favorites.includes(item.id)
                    ? 'Scoate „' + item.titlu + '” din fișele salvate'
                    : 'Salvează „' + item.titlu + '” pentru acces rapid'
                }
                title={favorites.includes(item.id) ? 'Scoate din salvate' : 'Salvează pentru acces rapid'}
                className={
                  favorites.includes(item.id)
                    ? 'h-8 w-8 rounded-lg border flex items-center justify-center text-base leading-none transition-colors cursor-pointer bg-amber-50 border-amber-300 text-amber-600 dark:bg-amber-500/15 dark:border-amber-500/40 dark:text-amber-300'
                    : 'h-8 w-8 rounded-lg border flex items-center justify-center text-base leading-none transition-colors cursor-pointer bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-amber-600 hover:border-amber-300'
                }
              >
                {favorites.includes(item.id) ? '★' : '☆'}
              </button>
            </div>
              </div>

              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-ink)]">
                  {item.titlu}
                </h2>
                <p className="text-xs font-semibold text-[var(--accent-text)] mt-0.5">
                  {item.actNormativ}
                </p>
              </div>

              <div className="rounded-xl bg-[var(--bg-subtle)]/70 p-4 border border-[var(--border-subtle)]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                  Ce se aplică în practica zilnică
                </p>
                <p className="text-sm text-[var(--text-ink)] leading-relaxed">{item.rezumatPractica}</p>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2.5">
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
                            className="mt-1 rounded border-[var(--border-strong)] accent-indigo-600"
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

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
                {item.surse.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-xs py-1.5"
                  >
                    <span>{src.label}</span>
                    <ExternalLinkIcon className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </a>
                ))}
              </div>
            </article>
          ))
        )}
      </section>

      <footer className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)]/35 p-4 text-xs text-[var(--text-muted)]">
        <strong className="text-[var(--text-ink)]">Surse oficiale verificate:</strong> Fiecare fișă include link direct către textul consolidat din Portalul Legislativ (legislatie.just.ro) sau instituția emitentă.
      </footer>
    </div>
  );
}
