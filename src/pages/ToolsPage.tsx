import { useMemo, useState } from 'react';
import {
  calculateAncpiFees,
  calculateDeadline,
  calculateNotaryFee,
  calculateTransferTax,
  formatLei,
  type TransferExemption,
} from '@/lib/calculators';
import { parseCnp } from '@/lib/cnp';
import { NOTARIAL_CHECKLISTS } from '@/data/checklists';
import { CalculatorIcon } from '@/components/Icons';

type ToolTab = 'impozit' | 'ancpi' | 'cnp-termene' | 'checklists';

export default function ToolsPage() {
  const [tab, setTab] = useState<ToolTab>('impozit');

  // Impozit transfer imobiliar
  const [valDeclarata, setValDeclarata] = useState('450000');
  const [valGrila, setValGrila] = useState('400000');
  const [peste3Ani, setPeste3Ani] = useState(true);
  const [scutire, setScutire] = useState<TransferExemption>('none');

  // ANCPI + Onorariu
  const [valImobil, setValImobil] = useState('450000');
  const [tipCumparator, setTipCumparator] = useState<'fizica' | 'juridica'>('fizica');
  const [urgenta, setUrgenta] = useState(false);
  const [extrasAut, setExtrasAut] = useState(true);
  const [extrasInf, setExtrasInf] = useState(false);
  const [tipOnorariu, setTipOnorariu] = useState<'imobil' | 'succesiune'>('imobil');
  const [platitorTva, setPlatitorTva] = useState(true);

  // CNP & Termene
  const [cnpInput, setCnpInput] = useState('');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [deadlineType, setDeadlineType] = useState<
    'succesiune-1-an' | 'fiscal-30-zile' | 'extras-cf-10-lucratoare' | 'custom-zile'
  >('extras-cf-10-lucratoare');
  const [customDays, setCustomDays] = useState('30');

  // Checklists
  const [activeChecklistId, setActiveChecklistId] = useState(NOTARIAL_CHECKLISTS[0].id);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  const taxRes = useMemo(
    () =>
      calculateTransferTax({
        valoareDeclarata: Number(valDeclarata) || 0,
        valoareGrilaNotariala: Number(valGrila) || 0,
        detinerePeste3Ani: peste3Ani,
        scutire,
      }),
    [valDeclarata, valGrila, peste3Ani, scutire],
  );

  const ancpiRes = useMemo(
    () =>
      calculateAncpiFees({
        valoareImobil: Number(valImobil) || 0,
        tipCumparator,
        regimUrgenta: urgenta,
        includeExtrasAutentificare: extrasAut,
        includeExtrasInformare: extrasInf,
      }),
    [valImobil, tipCumparator, urgenta, extrasAut, extrasInf],
  );

  const notaryFeeRes = useMemo(
    () => calculateNotaryFee(Number(valImobil) || 0, tipOnorariu, platitorTva),
    [valImobil, tipOnorariu, platitorTva],
  );

  const cnpRes = useMemo(() => parseCnp(cnpInput), [cnpInput]);
  const deadlineRes = useMemo(
    () => calculateDeadline(startDate, deadlineType, Number(customDays) || 30),
    [startDate, deadlineType, customDays],
  );

  const activeChecklist =
    NOTARIAL_CHECKLISTS.find((c) => c.id === activeChecklistId) ?? NOTARIAL_CHECKLISTS[0];
  const checkedCount = activeChecklist.items.filter((i) => checkedMap[i.id]).length;

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent-text)] mb-1">
          <CalculatorIcon className="w-4 h-4" />
          <span>Calculatoare &amp; Verificări Zilnice</span>
        </div>
        <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-ink)]">
          Instrumente rapide pentru biroul notarial
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Estimări fiscale și cadastrale, validare CNP cu decodare automată, calcul termene și checklist-uri de documente.
        </p>
      </header>

      {/* Tabs */}
      <div className="segmented-bar">
        {(
          [
            { id: 'impozit', label: 'Impozit transfer (1% / 3%)' },
            { id: 'ancpi', label: 'Taxe ANCPI & Onorariu' },
            { id: 'cnp-termene', label: 'Validator CNP & Termene' },
            { id: 'checklists', label: 'Checklist-uri acte necesare' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--bg-card)] text-[var(--text-ink)] shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Impozit transfer imobiliar */}
      {tab === 'impozit' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="legal-card p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Date tranzacție (Art. 111 Cod Fiscal)</h2>
            <div>
              <label htmlFor="val-decl" className="legal-label">Valoare declarată în act (LEI)</label>
              <input
                id="val-decl"
                type="number"
                min={0}
                value={valDeclarata}
                onChange={(e) => setValDeclarata(e.target.value)}
                className="legal-input"
              />
            </div>
            <div>
              <label htmlFor="val-grila" className="legal-label">Valoare minimă din grila notarială (LEI)</label>
              <input
                id="val-grila"
                type="number"
                min={0}
                value={valGrila}
                onChange={(e) => setValGrila(e.target.value)}
                className="legal-input"
              />
            </div>
            <div>
              <span className="legal-label">Durata deținerii imobilului de către vânzător</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPeste3Ani(false)}
                  className={`p-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                    !peste3Ani
                      ? 'border-indigo-500/50 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  ≤ 3 ani (cotă 3%)
                </button>
                <button
                  type="button"
                  onClick={() => setPeste3Ani(true)}
                  className={`p-3 rounded-xl border text-sm font-semibold cursor-pointer ${
                    peste3Ani
                      ? 'border-indigo-500/50 bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  &gt; 3 ani (cotă 1%)
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="scutire-select" className="legal-label">Regim de scutire (Art. 111 alin. 2)</label>
              <select
                id="scutire-select"
                value={scutire}
                onChange={(e) => setScutire(e.target.value as TransferExemption)}
                className="legal-input"
              >
                <option value="none">Fără scutire (impozitare standard)</option>
                <option value="donatie-rude">Donație între rude/afini până la gradul III sau între soți</option>
                <option value="reconstituire">Reconstituire drept de proprietate (legi speciale)</option>
                <option value="desfiintare-retroactiva">Desființare cu efect retroactiv</option>
                <option value="dare-in-plata">Prima dare în plată (Legea nr. 77/2016)</option>
              </select>
            </div>
          </div>

          <div className="legal-card p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Rezultat estimativ
              </p>
              <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 text-white p-6 shadow-md shadow-indigo-600/20">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-100">Impozit datorat statului</p>
                <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums mt-1.5">{formatLei(taxRes.impozit)}</p>
                <p className="text-xs text-slate-300 mt-2">
                  Baza impozabilă reținută: <strong>{formatLei(taxRes.bazaImpozabila)}</strong> · Cotă aplicată:{' '}
                  <strong>{taxRes.cota * 100}%</strong>
                </p>
              </div>
              <p className="text-sm text-[var(--text-ink)] leading-relaxed">{taxRes.explicatie}</p>
              <p className="text-xs text-[var(--accent-text)] font-semibold">{taxRes.temei}</p>
            </div>
            <p className="text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] pt-3">
              Notă: Calcul cu caracter orientativ. Verificați întotdeauna studiul de piață actualizat al Camerei Notarilor Publici și normele metodologice ANAF aplicabile la data autentificării.
            </p>
          </div>
        </section>
      )}

      {/* Tab 2: Taxe ANCPI & Onorariu Minimal */}
      {tab === 'ancpi' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="legal-card p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Parametri calcul OCPI &amp; Onorariu</h2>
            <div>
              <label htmlFor="val-imobil" className="legal-label">Valoare imobil / masă succesorală (LEI)</label>
              <input
                id="val-imobil"
                type="number"
                min={0}
                value={valImobil}
                onChange={(e) => setValImobil(e.target.value)}
                className="legal-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="tip-cump" className="legal-label">Cumpărător (tarif ANCPI)</label>
                <select
                  id="tip-cump"
                  value={tipCumparator}
                  onChange={(e) => setTipCumparator(e.target.value as 'fizica' | 'juridica')}
                  className="legal-input"
                >
                  <option value="fizica">Persoană fizică (0,15%)</option>
                  <option value="juridica">Persoană juridică (0,50%)</option>
                </select>
              </div>
              <div>
                <label htmlFor="tip-onor" className="legal-label">Grilă onorariu minimal</label>
                <select
                  id="tip-onor"
                  value={tipOnorariu}
                  onChange={(e) => setTipOnorariu(e.target.value as 'imobil' | 'succesiune')}
                  className="legal-input"
                >
                  <option value="imobil">Transfer imobiliar</option>
                  <option value="succesiune">Succesiune</option>
                </select>
              </div>
            </div>
            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" checked={extrasAut} onChange={(e) => setExtrasAut(e.target.checked)} className="accent-indigo-600" />
                <span>Include Extras CF pentru autentificare (40 lei / 200 lei urgență)</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" checked={extrasInf} onChange={(e) => setExtrasInf(e.target.checked)} className="accent-indigo-600" />
                <span>Include Extras CF pentru informare (20 lei)</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" checked={urgenta} onChange={(e) => setUrgenta(e.target.checked)} className="accent-indigo-600" />
                <span>Regim de urgență OCPI (5× tarif normal)</span>
              </label>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                <input type="checkbox" checked={platitorTva} onChange={(e) => setPlatitorTva(e.target.checked)} className="accent-indigo-600" />
                <span>Birou plătitor de TVA (adaugă 21% la onorariu)</span>
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="legal-card p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Taxe ANCPI / OCPI</p>
              <div className="flex justify-between text-sm">
                <span>Tarif intabulare</span>
                <strong>{formatLei(ancpiRes.taxaIntabulare)}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span>Extras CF autentificare</span>
                <strong>{formatLei(ancpiRes.taxaExtrasAutentificare)}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span>Extras CF informare</span>
                <strong>{formatLei(ancpiRes.taxaExtrasInformare)}</strong>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-[var(--border-subtle)] text-[var(--accent)]">
                <span>Total estimat ANCPI / OCPI</span>
                <span>{formatLei(ancpiRes.totalAncpi)}</span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">{ancpiRes.explicatie}</p>
            </div>

            <div className="legal-card p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Onorariu notarial minimal</p>
              <div className="flex justify-between text-sm">
                <span>Onorariu minimal (fără TVA)</span>
                <strong>{formatLei(notaryFeeRes.onorariuMinimal)}</strong>
              </div>
              <div className="flex justify-between text-sm">
                <span>TVA (21%)</span>
                <strong>{formatLei(notaryFeeRes.tva)}</strong>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t border-[var(--border-subtle)] text-[var(--accent)]">
                <span>Total estimat onorariu</span>
                <span>{formatLei(notaryFeeRes.totalCuTva)}</span>
              </div>
              <p className="text-xs text-[var(--text-muted)]">{notaryFeeRes.sursa}</p>
            </div>
          </div>
        </section>
      )}

      {/* Tab 3: Validator CNP & Termene */}
      {tab === 'cnp-termene' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="legal-card p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Validator &amp; decodor CNP românesc</h2>
            <div>
              <label htmlFor="cnp-tool" className="legal-label">Introduceți CNP-ul (13 cifre)</label>
              <input
                id="cnp-tool"
                type="text"
                inputMode="numeric"
                maxLength={13}
                value={cnpInput}
                onChange={(e) => setCnpInput(e.target.value.replace(/\D/g, '').slice(0, 13))}
                placeholder="Ex: 1850514410028"
                className="legal-input font-mono tracking-wider"
              />
            </div>

            {!cnpRes.empty && (
              <div
                className={`rounded-xl p-4 border ${
                  cnpRes.valid
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-100'
                    : 'bg-red-50 border-red-200 text-red-950 dark:bg-red-950/40 dark:border-red-800 dark:text-red-100'
                }`}
              >
                {cnpRes.valid ? (
                  <div className="space-y-2 text-sm">
                    <p className="font-bold">✓ CNP valid (cifra de control verificată)</p>
                    <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                      <div><span className="opacity-75">Sex:</span> <strong>{cnpRes.sex}</strong></div>
                      <div><span className="opacity-75">Data nașterii:</span> <strong>{cnpRes.dataNasterii}</strong></div>
                      <div><span className="opacity-75">Vârstă:</span> <strong>{cnpRes.varsta} ani</strong></div>
                      <div><span className="opacity-75">Județ / Sector:</span> <strong>{cnpRes.judet} ({cnpRes.codJudet})</strong></div>
                      <div className="col-span-2"><span className="opacity-75">Statut:</span> <strong>{cnpRes.statut}</strong></div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-semibold">✕ {cnpRes.error}</p>
                )}
              </div>
            )}
          </div>

          <div className="legal-card p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Calculator termene notariale</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="start-date" className="legal-label">Data de referință</label>
                <input
                  id="start-date"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="legal-input"
                />
              </div>
              <div>
                <label htmlFor="deadline-type" className="legal-label">Tip termen</label>
                <select
                  id="deadline-type"
                  value={deadlineType}
                  onChange={(e) => setDeadlineType(e.target.value as typeof deadlineType)}
                  className="legal-input"
                >
                  <option value="extras-cf-10-lucratoare">Extras CF autentificare (10 zile lucrătoare)</option>
                  <option value="fiscal-30-zile">Declarare DITL (30 zile calendaristice)</option>
                  <option value="succesiune-1-an">Opțiune succesorală (1 an de la deces)</option>
                  <option value="custom-zile">Număr personalizat de zile</option>
                </select>
              </div>
            </div>

            {deadlineType === 'custom-zile' && (
              <div>
                <label htmlFor="custom-days" className="legal-label">Număr de zile calendaristice</label>
                <input
                  id="custom-days"
                  type="number"
                  min={1}
                  value={customDays}
                  onChange={(e) => setCustomDays(e.target.value)}
                  className="legal-input"
                />
              </div>
            )}

            {deadlineRes && (
              <div className="rounded-xl bg-[var(--bg-subtle)] p-4 border border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase text-[var(--text-muted)]">Data limită</span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      deadlineRes.depasit
                        ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                    }`}
                  >
                    {deadlineRes.depasit
                      ? `Depășit cu ${Math.abs(deadlineRes.zileRamase)} zile`
                      : `${deadlineRes.zileRamase} zile rămase`}
                  </span>
                </div>
                <p className="font-display text-2xl font-bold tabular-nums text-[var(--text-ink)]">{deadlineRes.dataLimita}</p>
                <p className="text-xs text-[var(--text-muted)]">{deadlineRes.descriere}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tab 4: Interactive Checklists */}
      {tab === 'checklists' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            {NOTARIAL_CHECKLISTS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setActiveChecklistId(group.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  activeChecklist.id === group.id
                    ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500'
                    : 'legal-card hover:border-indigo-500/50'
                }`}
              >
                <p className="font-display font-bold text-sm">{group.titlu}</p>
                <p className="text-xs opacity-80 mt-0.5">{group.items.length} verificări</p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 legal-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold tabular-nums">{activeChecklist.titlu}</h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">{activeChecklist.descriere}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = { ...checkedMap };
                  activeChecklist.items.forEach((i) => delete next[i.id]);
                  setCheckedMap(next);
                }}
                className="btn-secondary text-xs"
              >
                Resetează bifele
              </button>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold text-[var(--text-muted)]">
                <span>Progres pregătire dosar</span>
                <span>
                  {checkedCount} / {activeChecklist.items.length}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                <div
                  className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all duration-300"
                  style={{ width: `${Math.round((checkedCount / activeChecklist.items.length) * 100)}%` }}
                />
              </div>
            </div>

            <ul className="space-y-2.5 pt-2">
              {activeChecklist.items.map((item) => {
                const checked = Boolean(checkedMap[item.id]);
                return (
                  <li key={item.id} className="rounded-xl border border-[var(--border-subtle)] p-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setCheckedMap((p) => ({ ...p, [item.id]: !p[item.id] }))}
                        className="mt-1 accent-indigo-600"
                      />
                      <div className="flex-1 min-w-0">
                        <span className={`text-sm ${checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-ink)]'}`}>
                          {item.text}
                        </span>
                        <span className="ml-2 text-[10px] uppercase tracking-wider font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                          {item.obligatoriu ? 'Obligatoriu' : 'Opțional'}
                        </span>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
