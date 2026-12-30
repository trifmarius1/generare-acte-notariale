import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ActFormState, ClientRecord, OfficeSettings, Party, TemplateId } from '@/domain/types';
import {
  createDefaultForm,
  createEmptyParty,
  getTemplateById,
  renderNotarialDocument,
  TEMPLATES,
} from '@/lib/templates';
import { formatCiNumber, formatCiSeries, parseCnp, validateCi } from '@/lib/cnp';
import { validateCui } from '@/lib/cui';
import { computeCompleteness, type RequiredField } from '@/lib/completeness';
import {
  clearAutosave,
  deleteRecentDraft,
  formSignature,
  formatSavedAt,
  listRecentDrafts,
  loadAutosave,
  saveAutosave,
  type AutosaveRecord,
} from '@/lib/draftStorage';
import { documentToPlainText } from '@/lib/documentText';
import { fillExampleData } from '@/lib/exampleData';
import { parseRomanianCiText } from '@/lib/ciParser';
import {
  db,
  DEFAULT_OFFICE_SETTINGS,
  getOfficeSettings,
  listClients,
  saveClient,
  saveDraft,
} from '@/store/db';
import { usePreferences } from '@/store/usePreferences';
import { A4Preview } from '@/components/A4Preview';
import { DownloadIcon, PrinterIcon, ScanIcon } from '@/components/Icons';

type EditorStep = 'general' | 'parti' | 'obiect' | 'clauze';


function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function StudioPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = usePreferences();

  const [office, setOffice] = useState<OfficeSettings>(DEFAULT_OFFICE_SETTINGS);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [draftId, setDraftId] = useState<string>(() => crypto.randomUUID());
  const [form, setForm] = useState<ActFormState>(() => {
    const paramTpl = searchParams.get('template') as TemplateId | null;
    const validTpl = TEMPLATES.some((t) => t.id === paramTpl) ? (paramTpl as TemplateId) : 'vanzare-imobil';
    return createDefaultForm(validTpl);
  });

  const [step, setStep] = useState<EditorStep>('general');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [exporting, setExporting] = useState<'pdf' | 'docx' | null>(null);
  const [ocrState, setOcrState] = useState<{ partyId: string; progress: number; status: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ocrTargetPartyRef = useRef<string | null>(null);

  const [hydrated, setHydrated] = useState(false);
  const [autosaveOffer, setAutosaveOffer] = useState<AutosaveRecord | null>(null);
  const [autosavedAt, setAutosavedAt] = useState<string | null>(null);
  const [recentDrafts, setRecentDrafts] = useState<AutosaveRecord[]>([]);
  const [showRecent, setShowRecent] = useState(false);
  const [pendingJump, setPendingJump] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const baselineRef = useRef<string>('');

  useEffect(() => {
    void (async () => {
      const [s, c] = await Promise.all([getOfficeSettings(), listClients()]);
      setOffice(s);
      setClients(c);

      const requestedDraft = searchParams.get('draft');
      let baseForm: ActFormState | null = null;
      if (requestedDraft) {
        const existing = await db.drafts.get(requestedDraft);
        if (existing) {
          setDraftId(existing.id);
          setForm(existing.form);
          baseForm = existing.form;
        }
      }

      if (!baseForm) {
        const requestedTpl = searchParams.get('template') as TemplateId | null;
        if (requestedTpl && TEMPLATES.some((t) => t.id === requestedTpl)) {
          setDraftId(crypto.randomUUID());
          baseForm = createDefaultForm(requestedTpl, s.nrIncheiereCurent);
        } else {
          baseForm = { ...createDefaultForm('vanzare-imobil', s.nrIncheiereCurent) };
        }
        setForm(baseForm);
      }

      baselineRef.current = formSignature(baseForm);
      setRecentDrafts(listRecentDrafts());
      const saved = loadAutosave();
      if (!requestedDraft && saved && formSignature(saved.form) !== formSignature(baseForm)) {
        setAutosaveOffer(saved);
      } else {
        setAutosaveOffer(null);
      }
      setHydrated(true);
    })();
    // Doar la deschiderea paginii: schimbarea modelului din listă nu trebuie să șteargă ce s-a completat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Salvare automată a ciornei în browser, la scurt timp după fiecare modificare.
  useEffect(() => {
    if (!hydrated) return;
    const signature = formSignature(form);
    if (signature === baselineRef.current) return;
    if (autosaveOffer) setAutosaveOffer(null);
    const timer = setTimeout(() => {
      const savedAt = new Date().toISOString();
      saveAutosave({
        draftId,
        titlu: form.titluDosar.trim() || getTemplateById(form.templateId).titlu,
        templateId: form.templateId,
        savedAt,
        form,
      });
      setAutosavedAt(savedAt);
      setRecentDrafts(listRecentDrafts());
    }, 700);
    return () => clearTimeout(timer);
  }, [form, draftId, hydrated, autosaveOffer]);

  // Salt către câmpul lipsă, după ce pasul corespunzător a fost afișat.
  useEffect(() => {
    if (!pendingJump) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(pendingJump);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        (el as HTMLElement).focus({ preventScroll: true });
        el.classList.add('field-attention');
        setTimeout(() => el.classList.remove('field-attention'), 1800);
      }
      setPendingJump(null);
    }, 60);
    return () => clearTimeout(timer);
  }, [pendingJump, step]);

  const activeTemplate = useMemo(() => getTemplateById(form.templateId), [form.templateId]);
  const renderedDoc = useMemo(() => renderNotarialDocument(form, office), [form, office]);
  const completeness = useMemo(() => computeCompleteness(form, activeTemplate), [form, activeTemplate]);

  const jumpToField = (field: RequiredField) => {
    setMobileView('editor');
    setStep(field.step);
    setPendingJump(field.id);
  };

  const restoreRecord = (record: AutosaveRecord) => {
    setDraftId(record.draftId);
    setForm(record.form);
    setAutosaveOffer(null);
    setAutosavedAt(record.savedAt);
    setShowRecent(false);
    setStep('general');
    setSearchParams({}, { replace: true });
    notify(`Ciorna „${record.titlu}” a fost reluată.`, 'info');
  };

  const discardAutosaveOffer = () => {
    setAutosaveOffer(null);
    clearAutosave();
  };

  const handleDeleteRecent = (record: AutosaveRecord) => {
    if (!window.confirm(`Ștergeți ciorna „${record.titlu}” din ${formatSavedAt(record.savedAt)}?`)) return;
    setRecentDrafts(deleteRecentDraft(record.draftId));
    if (autosaveOffer?.draftId === record.draftId) setAutosaveOffer(null);
    notify('Ciorna a fost ștearsă.', 'info');
  };

  const handleFillExample = () => {
    if (
      formSignature(form) !== baselineRef.current &&
      !window.confirm('Completați formularul cu date de exemplu? Datele introduse acum vor fi înlocuite.')
    ) {
      return;
    }
    setForm((prev) => fillExampleData(prev));
    notify('Formularul a fost completat cu date fictive de exemplu.', 'info');
  };

  const handleClearForm = () => {
    if (!window.confirm('Goliți formularul? Toate datele completate pentru acest act vor fi șterse.')) return;
    const fresh = createDefaultForm(form.templateId, office.nrIncheiereCurent);
    baselineRef.current = formSignature(fresh);
    setForm(fresh);
    setDraftId(crypto.randomUUID());
    clearAutosave();
    setAutosavedAt(null);
    setStep('general');
    notify('Formularul a fost golit.', 'info');
  };

  const handleCopyText = async () => {
    const text = documentToPlainText(renderedDoc);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
    notify('Textul actului a fost copiat.', 'success');
  };

  const handleTemplateChange = (nextId: TemplateId) => {
    if (nextId === form.templateId) return;
    const hasContent = formSignature(form) !== baselineRef.current;
    if (
      hasContent &&
      !window.confirm(
        'Schimbați modelul de act? Datele completate până acum pentru acest act vor fi înlocuite. Ciorna anterioară rămâne în „Ciorne recente”.',
      )
    ) {
      return;
    }
    const fresh = createDefaultForm(nextId, office.nrIncheiereCurent);
    baselineRef.current = formSignature(fresh);
    setDraftId(crypto.randomUUID());
    setForm(fresh);
    setAutosavedAt(null);
    setSearchParams({ template: nextId }, { replace: true });
    setStep('general');
  };

  const updateParty = (partyId: string, patch: Partial<Party>) => {
    setForm((prev) => ({
      ...prev,
      parti: prev.parti.map((p) => (p.id === partyId ? { ...p, ...patch } : p)),
    }));
  };

  const applyClientToParty = (partyId: string, clientId: string) => {
    const client = clients.find((c) => c.id === clientId);
    if (!client) return;
    updateParty(partyId, {
      tipPersoana: client.tipPersoana,
      numeComplet: client.numeComplet,
      cnp: client.cnp,
      serieCi: client.serieCi,
      numarCi: client.numarCi,
      emisDe: client.emisDe,
      dataEmiterii: client.dataEmiterii,
      domiciliu: client.domiciliu,
      cetatenie: client.cetatenie,
      stareCivila: client.stareCivila,
      cui: client.cui,
      nrRegCom: client.nrRegCom,
      reprezentantLegal: client.reprezentantLegal,
    });
    notify(`Datele clientului „${client.numeComplet}” au fost preluate.`, 'info');
  };

  const triggerOcrForParty = (partyId: string) => {
    ocrTargetPartyRef.current = partyId;
    fileInputRef.current?.click();
  };

  const handleOcrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const partyId = ocrTargetPartyRef.current;
    if (!file || !partyId) return;

    setOcrState({ partyId, progress: 5, status: 'Se pregătește citirea buletinului…' });
    try {
      const { recognizeImageFile } = await import('@/lib/ocr');
      const rawText = await recognizeImageFile(file, (info) => {
        setOcrState({ partyId, progress: info.progress, status: info.status });
      });
      const parsed = parseRomanianCiText(rawText);
      const foundCount = Object.values(parsed).filter(Boolean).length;
      if (foundCount === 0) {
        notify('Nu au putut fi extrase date clare din imagine. Verificați claritatea fotografiei C.I.', 'error');
      } else {
        updateParty(partyId, {
          ...(parsed.numeComplet ? { numeComplet: parsed.numeComplet } : {}),
          ...(parsed.cnp ? { cnp: parsed.cnp } : {}),
          ...(parsed.serieCi ? { serieCi: parsed.serieCi } : {}),
          ...(parsed.numarCi ? { numarCi: parsed.numarCi } : {}),
          ...(parsed.domiciliu ? { domiciliu: parsed.domiciliu } : {}),
          ...(parsed.emisDe ? { emisDe: parsed.emisDe } : {}),
          ...(parsed.dataEmiterii ? { dataEmiterii: parsed.dataEmiterii } : {}),
        });
        notify(`Buletin citit: ${foundCount} câmpuri completate automat.`, 'success');
      }
    } catch (err) {
      console.error(err);
      notify('Nu am putut citi buletinul. Încercați cu o fotografie mai clară.', 'error');
    } finally {
      setOcrState(null);
    }
  };

  const handleSaveDraft = async () => {
    const now = new Date().toISOString();
    await saveDraft({
      id: draftId,
      titlu: form.titluDosar.trim() || activeTemplate.titlu,
      templateId: form.templateId,
      createdAt: now,
      updatedAt: now,
      form,
    });
    notify('Proiectul de act a fost salvat în Dosare (local).', 'success');
  };

  const handleSavePartiesAsClients = async () => {
    const validParties = form.parti.filter((p) => p.numeComplet.trim().length >= 2);
    if (validParties.length === 0) {
      notify('Completați numele cel puțin unei părți înainte de a salva în Clienți.', 'error');
      return;
    }
    const now = new Date().toISOString();
    for (const p of validParties) {
      await saveClient({
        id: crypto.randomUUID(),
        tipPersoana: p.tipPersoana,
        numeComplet: p.numeComplet.trim(),
        cnp: p.cnp,
        serieCi: p.serieCi,
        numarCi: p.numarCi,
        emisDe: p.emisDe,
        dataEmiterii: p.dataEmiterii,
        domiciliu: p.domiciliu,
        cetatenie: p.cetatenie,
        stareCivila: p.stareCivila,
        cui: p.cui,
        nrRegCom: p.nrRegCom,
        reprezentantLegal: p.reprezentantLegal,
        notite: `Salvat din ${activeTemplate.titluScurt} (${form.nrDosar})`,
        updatedAt: now,
      });
    }
    setClients(await listClients());
    notify(`${validParties.length} profil(uri) salvate în arhiva locală de Clienți.`, 'success');
  };

  const handleExportPdf = async () => {
    setExporting('pdf');
    try {
      const { exportDocumentToPdf } = await import('@/lib/pdfExport');
      const bytes = await exportDocumentToPdf(renderedDoc);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const slug = (form.titluDosar || form.templateId).toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      downloadBlob(blob, `${slug}-${form.dataActului || 'act'}.pdf`);
      notify('Documentul PDF cu diacritice românești a fost generat.', 'success');
    } catch (err) {
      console.error(err);
      notify('Nu s-a putut genera fișierul PDF.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const handleExportDocx = async () => {
    setExporting('docx');
    try {
      const { exportDocumentToDocx } = await import('@/lib/docxExport');
      const blob = await exportDocumentToDocx(renderedDoc);
      const slug = (form.titluDosar || form.templateId).toLowerCase().replace(/[^a-z0-9]+/gi, '-');
      downloadBlob(blob, `${slug}-${form.dataActului || 'act'}.docx`);
      notify('Documentul Word a fost descărcat.', 'success');
    } catch (err) {
      console.error(err);
      notify('Nu s-a putut genera fișierul DOCX.', 'error');
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleOcrFileChange}
      />

      {/* Studio Toolbar */}
      <header className="no-print legal-card p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="tpl-select" className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              Model act:
            </label>
            <select
              id="tpl-select"
              value={form.templateId}
              onChange={(e) => handleTemplateChange(e.target.value as TemplateId)}
              className="legal-input !w-auto max-w-full font-display font-bold py-1.5"
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.titlu}
                </option>
              ))}
            </select>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{activeTemplate.temeiPrincipal}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button type="button" onClick={handleSaveDraft} className="btn-secondary py-2 px-3 text-xs">
            Salvează
          </button>
          <button
            type="button"
            onClick={handleExportDocx}
            disabled={exporting !== null}
            className="btn-secondary py-2 px-3 text-xs"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>{exporting === 'docx' ? 'Se generează…' : 'Word'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting !== null}
            className="btn-primary py-2 px-3 text-xs"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
            <span>{exporting === 'pdf' ? 'Se generează…' : 'Export PDF'}</span>
          </button>
          <button type="button" onClick={handleCopyText} className="btn-secondary py-2 px-3 text-xs" aria-label="Copiază textul actului">
            <span>{copied ? '✓ Copiat' : 'Copiază textul'}</span>
          </button>
          <button type="button" onClick={() => window.print()} className="btn-secondary py-2 px-3 text-xs" aria-label="Tipărește A4">
            <PrinterIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tipărește / PDF</span>
          </button>
        </div>
      </header>

      {/* Autosave restore offer */}
      {autosaveOffer && (
        <div
          role="status"
          className="no-print legal-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-indigo-200 dark:border-indigo-500/30"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--text-ink)]">Aveți o ciornă salvată automat</p>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              „{autosaveOffer.titlu}” · ultima modificare {formatSavedAt(autosaveOffer.savedAt)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button type="button" onClick={() => restoreRecord(autosaveOffer)} className="btn-primary py-2 px-3 text-xs">
              Reia ciorna
            </button>
            <button type="button" onClick={discardAutosaveOffer} className="btn-secondary py-2 px-3 text-xs">
              Începe un act nou
            </button>
          </div>
        </div>
      )}

      {/* Completeness + draft tools */}
      <section className="no-print legal-card p-4 space-y-3" aria-label="Stadiul completării actului">
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:justify-between">
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text-ink)] tabular-nums">
                {completeness.done} / {completeness.total} câmpuri necesare completate
              </span>
              <span className="text-[var(--text-muted)]">
                {autosavedAt
                  ? `Ciornă salvată automat la ${formatSavedAt(autosavedAt).split(', ').pop()}`
                  : 'Ciorna se salvează automat pe acest calculator'}
              </span>
            </div>
            <div
              className="h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={completeness.percent}
              aria-label="Procent câmpuri completate"
            >
              <div
                className={`h-full rounded-full transition-all ${
                  completeness.percent === 100 ? 'bg-emerald-500' : 'bg-indigo-600 dark:bg-indigo-400'
                }`}
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
            {completeness.missing.length > 0 ? (
              <button
                type="button"
                onClick={() => jumpToField(completeness.missing[0])}
                className="text-xs font-semibold text-[var(--accent-text)] hover:underline cursor-pointer text-left"
              >
                Următorul câmp de completat: {completeness.missing[0].label} →
              </button>
            ) : completeness.problems.length > 0 ? (
              <button
                type="button"
                onClick={() => jumpToField(completeness.problems[0])}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer text-left"
              >
                De verificat: {completeness.problems[0].label} ({completeness.problems[0].problem}) →
              </button>
            ) : (
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                ✓ Toate câmpurile necesare sunt completate. Verificați previzualizarea înainte de autentificare.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRecentDrafts(listRecentDrafts());
                setShowRecent((v) => !v);
              }}
              className="btn-secondary py-1.5 px-3 text-xs"
              aria-expanded={showRecent}
            >
              Ciorne recente{recentDrafts.length > 0 ? ` (${recentDrafts.length})` : ''}
            </button>
            <button type="button" onClick={handleFillExample} className="btn-secondary py-1.5 px-3 text-xs">
              Date exemplu
            </button>
            <button type="button" onClick={handleClearForm} className="btn-secondary py-1.5 px-3 text-xs">
              Curăță formularul
            </button>
          </div>
        </div>

        {showRecent && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 p-3 space-y-2">
            {recentDrafts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                Nu există încă ciorne salvate automat. Pe măsură ce completați un act, acesta se salvează singur aici.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {recentDrafts.map((record) => (
                  <li key={record.draftId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-ink)] truncate">
                        {record.titlu}
                        {record.draftId === draftId ? (
                          <span className="ml-2 text-[11px] font-medium text-[var(--accent-text)]">(ciorna curentă)</span>
                        ) : null}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {getTemplateById(record.templateId).titluScurt} · {formatSavedAt(record.savedAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => restoreRecord(record)}
                        className="btn-secondary py-1 px-2.5 text-xs"
                      >
                        Reia
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecent(record)}
                        className="text-xs text-red-600 dark:text-red-400 hover:underline px-1.5 cursor-pointer"
                      >
                        Șterge
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Mobile Editor / Preview Switch */}
      <div className="no-print xl:hidden grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMobileView('editor')}
          className={`py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
            mobileView === 'editor'
              ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
              : 'legal-card text-[var(--text-muted)]'
          }`}
        >
          Editor câmpuri
        </button>
        <button
          type="button"
          onClick={() => setMobileView('preview')}
          className={`py-2.5 rounded-xl text-sm font-semibold cursor-pointer ${
            mobileView === 'preview'
              ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
              : 'legal-card text-[var(--text-muted)]'
          }`}
        >
          Previzualizare A4
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Guided Form Editor */}
        <section className={`no-print xl:col-span-5 space-y-4 ${mobileView === 'preview' ? 'hidden xl:block' : ''}`}>
          {/* Stepper Tabs */}
          <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
            {(
              [
                { id: 'general', label: '1. Date dosar' },
                { id: 'parti', label: '2. Părți' },
                { id: 'obiect', label: '3. Detalii act' },
                { id: 'clauze', label: '4. Finalizare' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  step === s.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-ink)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Step 1: General */}
          {step === 'general' && (
            <div className="legal-card p-5 space-y-4">
              <h2 className="font-display text-base font-bold">Date generale dosar &amp; încheiere</h2>
              <div>
                <label className="legal-label">Titlu intern dosar</label>
                <input
                  type="text"
                  value={form.titluDosar}
                  onChange={(e) => setForm({ ...form, titluDosar: e.target.value })}
                  className="legal-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="legal-label">Număr dosar</label>
                  <input
                    type="text"
                    value={form.nrDosar}
                    onChange={(e) => setForm({ ...form, nrDosar: e.target.value })}
                    className="legal-input"
                  />
                </div>
                <div>
                  <label className="legal-label" htmlFor="camp-nrIncheiere">Nr. încheiere autentificare</label>
                  <input
                    id="camp-nrIncheiere"
                    type="text"
                    value={form.nrIncheiere}
                    onChange={(e) => setForm({ ...form, nrIncheiere: e.target.value })}
                    className="legal-input"
                  />
                </div>
              </div>
              <div>
                <label className="legal-label" htmlFor="camp-dataActului">Data autentificării</label>
                <input
                  id="camp-dataActului"
                  type="date"
                  value={form.dataActului}
                  onChange={(e) => setForm({ ...form, dataActului: e.target.value })}
                  className="legal-input"
                />
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setStep('parti')} className="btn-primary">
                  Continuă la Părți →
                </button>
              </div>
            </div>
          )}

          {/* Step 2: Parties + Smart CNP + Local OCR */}
          {step === 'parti' && (
            <div className="space-y-4">
              {form.parti.map((party, idx) => {
                const cnpCheck = parseCnp(party.cnp);
                const ciCheck = validateCi(party.serieCi, party.numarCi);
                const cuiCheck = validateCui(party.cui);
                const isScanning = ocrState?.partyId === party.id;

                return (
                  <div key={party.id} className="legal-card p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25">
                          Partea {idx + 1}: {party.rol}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerOcrForParty(party.id)}
                          disabled={ocrState !== null}
                          className="btn-secondary text-xs py-1 px-2.5"
                          title="Citește automat datele de pe fotografia buletinului, fără a o trimite pe internet"
                        >
                          <ScanIcon className="w-3.5 h-3.5" />
                          <span>Scanează buletinul (CI)</span>
                        </button>
                        {form.parti.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                parti: prev.parti.filter((p) => p.id !== party.id),
                              }))
                            }
                            className="text-xs text-red-600 hover:underline px-1.5 cursor-pointer"
                          >
                            Elimină
                          </button>
                        )}
                      </div>
                    </div>

                    {isScanning && ocrState && (
                      <div className="rounded-xl bg-[var(--bg-subtle)] p-3 space-y-1.5 border border-[var(--border-subtle)]">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{ocrState.status}</span>
                          <span>{ocrState.progress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--border-subtle)] overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 dark:bg-indigo-400 transition-all"
                            style={{ width: `${ocrState.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Quick Import from Saved Clients */}
                    {clients.length > 0 && (
                      <div>
                        <label className="legal-label">Preia rapid din Clienți salvați</label>
                        <select
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) applyClientToParty(party.id, e.target.value);
                            e.target.value = '';
                          }}
                          className="legal-input text-xs"
                        >
                          <option value="">— Selectează un client din arhiva locală —</option>
                          {clients.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.numeComplet} {c.cnp ? `(CNP ${c.cnp})` : c.cui ? `(CUI ${c.cui})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="legal-label">Calitate / Rol</label>
                        <input
                          type="text"
                          value={party.rol}
                          onChange={(e) => updateParty(party.id, { rol: e.target.value })}
                          className="legal-input"
                        />
                      </div>
                      <div>
                        <label className="legal-label">Tip persoană</label>
                        <select
                          value={party.tipPersoana}
                          onChange={(e) =>
                            updateParty(party.id, { tipPersoana: e.target.value as 'fizica' | 'juridica' })
                          }
                          className="legal-input"
                        >
                          <option value="fizica">Persoană fizică</option>
                          <option value="juridica">Persoană juridică (SRL / SA)</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="legal-label">
                        {party.tipPersoana === 'fizica' ? 'Nume și prenume complet' : 'Denumire societate'}
                      </label>
                      <input
                        type="text"
                        id={`camp-${party.id}-nume`}
                        value={party.numeComplet}
                        onChange={(e) => updateParty(party.id, { numeComplet: e.target.value })}
                        placeholder={party.tipPersoana === 'fizica' ? 'Ex: IONESCU MARIA-ELENA' : 'Ex: SC EXEMPLU IMOBILIARE SRL'}
                        className="legal-input"
                      />
                    </div>

                    {party.tipPersoana === 'fizica' ? (
                      <>
                        <div>
                          <label className="legal-label">CNP (cu validare și decodare automată)</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            maxLength={13}
                            id={`camp-${party.id}-cnp`}
                            value={party.cnp}
                            onChange={(e) =>
                              updateParty(party.id, { cnp: e.target.value.replace(/\D/g, '').slice(0, 13) })
                            }
                            placeholder="13 cifre"
                            className="legal-input font-mono tracking-wider"
                          />
                          {!cnpCheck.empty && (
                            <p
                              className={`text-xs mt-1 font-medium ${
                                cnpCheck.valid
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {cnpCheck.valid
                                ? `✓ Valid · ${cnpCheck.sex} · ${cnpCheck.dataNasterii} (${cnpCheck.varsta} ani) · ${cnpCheck.judet}`
                                : `✕ ${cnpCheck.error}`}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="legal-label">Serie C.I.</label>
                            <input
                              type="text"
                              maxLength={2}
                              id={`camp-${party.id}-ci`}
                              value={party.serieCi}
                              onChange={(e) => updateParty(party.id, { serieCi: formatCiSeries(e.target.value) })}
                              placeholder="RX"
                              className="legal-input uppercase font-mono"
                            />
                          </div>
                          <div>
                            <label className="legal-label">Număr C.I.</label>
                            <input
                              type="text"
                              maxLength={6}
                              value={party.numarCi}
                              onChange={(e) => updateParty(party.id, { numarCi: formatCiNumber(e.target.value) })}
                              placeholder="123456"
                              className="legal-input font-mono"
                            />
                          </div>
                          <div>
                            <label className="legal-label">Stare civilă</label>
                            <select
                              value={party.stareCivila}
                              onChange={(e) => updateParty(party.id, { stareCivila: e.target.value })}
                              className="legal-input"
                            >
                              <option value="necăsătorit(ă)">Necăsătorit(ă)</option>
                              <option value="căsătorit(ă) (comunitate legală)">Căsătorit(ă) — regim legal</option>
                              <option value="căsătorit(ă) (separație de bunuri)">Căsătorit(ă) — separație</option>
                              <option value="divorțat(ă)">Divorțat(ă)</option>
                              <option value="văduv(ă)">Văduv(ă)</option>
                            </select>
                          </div>
                        </div>
                        {!ciCheck.valid && (
                          <p className="text-xs text-red-600 dark:text-red-400">✕ {ciCheck.error}</p>
                        )}

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="legal-label">Emisă de (SPCLEP)</label>
                            <input
                              type="text"
                              value={party.emisDe}
                              onChange={(e) => updateParty(party.id, { emisDe: e.target.value })}
                              placeholder="Ex: SPCLEP Sector 1"
                              className="legal-input"
                            />
                          </div>
                          <div>
                            <label className="legal-label">Data emiterii C.I.</label>
                            <input
                              type="text"
                              value={party.dataEmiterii}
                              onChange={(e) => updateParty(party.id, { dataEmiterii: e.target.value })}
                              placeholder="DD.MM.YYYY"
                              className="legal-input"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="legal-label">CUI / CIF</label>
                          <input
                            type="text"
                            id={`camp-${party.id}-cui`}
                            value={party.cui}
                            onChange={(e) => updateParty(party.id, { cui: e.target.value })}
                            placeholder="RO12345678"
                            className="legal-input font-mono"
                            aria-invalid={!cuiCheck.empty && !cuiCheck.valid}
                          />
                          {!cuiCheck.empty && (
                            <p
                              className={`text-xs mt-1 font-medium ${
                                cuiCheck.valid
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {cuiCheck.valid
                                ? `✓ CUI valid${cuiCheck.platitorTva ? ' · plătitor de TVA (prefix RO)' : ''}`
                                : `✕ ${cuiCheck.error}`}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="legal-label">Nr. Reg. Comerțului</label>
                          <input
                            type="text"
                            value={party.nrRegCom}
                            onChange={(e) => updateParty(party.id, { nrRegCom: e.target.value })}
                            placeholder="J40/1234/2020"
                            className="legal-input"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="legal-label">Reprezentant legal (Administrator)</label>
                          <input
                            type="text"
                            id={`camp-${party.id}-reprezentant`}
                            value={party.reprezentantLegal}
                            onChange={(e) => updateParty(party.id, { reprezentantLegal: e.target.value })}
                            className="legal-input"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="legal-label">
                        {party.tipPersoana === 'fizica' ? 'Domiciliu complet' : 'Sediu social'}
                      </label>
                      <input
                        type="text"
                        id={`camp-${party.id}-domiciliu`}
                        value={party.domiciliu}
                        onChange={(e) => updateParty(party.id, { domiciliu: e.target.value })}
                        placeholder="Mun./Oraș, str., nr., bl., sc., ap., județ/sector"
                        className="legal-input"
                      />
                    </div>
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        parti: [...prev.parti, createEmptyParty('Parte suplimentară')],
                      }))
                    }
                    className="btn-secondary text-xs"
                  >
                    + Adaugă parte
                  </button>
                  <button type="button" onClick={handleSavePartiesAsClients} className="btn-secondary text-xs">
                    Salvează părțile în Clienți
                  </button>
                </div>
                <button type="button" onClick={() => setStep('obiect')} className="btn-primary">
                  Continuă la Obiect →
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Object / Property / Specific Act Fields */}
          {step === 'obiect' && (
            <div className="legal-card p-5 space-y-4">
              {activeTemplate.folosesteImobil ? (
                <>
                  <h2 className="font-display text-base font-bold">Date imobil, Carte Funciară &amp; preț</h2>
                  <div>
                    <label className="legal-label">Tip și descriere imobil</label>
                    <input
                      type="text"
                      value={form.imobil.tipImobil}
                      onChange={(e) =>
                        setForm({ ...form, imobil: { ...form.imobil, tipImobil: e.target.value } })
                      }
                      className="legal-input"
                    />
                  </div>
                  <div>
                    <label className="legal-label">Adresa completă a imobilului</label>
                    <input
                      type="text"
                      id="camp-imobil-adresa"
                      value={form.imobil.adresa}
                      onChange={(e) =>
                        setForm({ ...form, imobil: { ...form.imobil, adresa: e.target.value } })
                      }
                      placeholder="Str., nr., bl., sc., et., ap."
                      className="legal-input"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="legal-label">Localitate / UAT</label>
                      <input
                        type="text"
                        value={form.imobil.localitate}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, localitate: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Județ / Sector</label>
                      <input
                        type="text"
                        value={form.imobil.judet}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, judet: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Nr. Carte Funciară</label>
                      <input
                        type="text"
                        id="camp-imobil-cf"
                        value={form.imobil.nrCarteFunciara}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, nrCarteFunciara: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Nr. Cadastral / Topografic</label>
                      <input
                        type="text"
                        id="camp-imobil-cad"
                        value={form.imobil.nrCadastral}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, nrCadastral: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Suprafață utilă (mp)</label>
                      <input
                        type="text"
                        value={form.imobil.suprafataUtila}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, suprafataUtila: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Teren / cotă indiviză (mp)</label>
                      <input
                        type="text"
                        value={form.imobil.suprafataTeren}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, suprafataTeren: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="legal-label">Titlu de dobândire anterior</label>
                    <input
                      type="text"
                      value={form.imobil.titluDobandire}
                      onChange={(e) =>
                        setForm({ ...form, imobil: { ...form.imobil, titluDobandire: e.target.value } })
                      }
                      placeholder="Ex: Contract de vânzare autentificat sub nr. 512/14.03.2019 de BIN ..."
                      className="legal-input"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="col-span-2">
                      <label className="legal-label">
                        {form.templateId === 'act-donatie' ? 'Valoare evaluată (grilă)' : 'Preț total'}
                      </label>
                      <input
                        type="text"
                        id="camp-imobil-pret"
                        value={form.imobil.pret}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, pret: e.target.value } })
                        }
                        placeholder="Ex: 115.000"
                        className="legal-input"
                      />
                    </div>
                    <div>
                      <label className="legal-label">Monedă</label>
                      <select
                        value={form.imobil.moneda}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, moneda: e.target.value as 'EUR' | 'RON' } })
                        }
                        className="legal-input"
                      >
                        <option value="EUR">EUR</option>
                        <option value="RON">RON</option>
                      </select>
                    </div>
                  </div>

                  {form.templateId === 'antecontract' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="legal-label">Avans achitat</label>
                        <input
                          type="text"
                          value={form.imobil.avans}
                          onChange={(e) =>
                            setForm({ ...form, imobil: { ...form.imobil, avans: e.target.value } })
                          }
                          placeholder="Ex: 15.000"
                          className="legal-input"
                        />
                      </div>
                      <div>
                        <label className="legal-label">Termen autentificare finală</label>
                        <input
                          type="date"
                          id="camp-imobil-termen"
                          value={form.imobil.termenAutentificare}
                          onChange={(e) =>
                            setForm({ ...form, imobil: { ...form.imobil, termenAutentificare: e.target.value } })
                          }
                          className="legal-input"
                        />
                      </div>
                    </div>
                  )}

                  {form.templateId === 'vanzare-imobil' && (
                    <div>
                      <label className="legal-label">Certificat de performanță energetică</label>
                      <input
                        type="text"
                        value={form.imobil.certificatEnergetic}
                        onChange={(e) =>
                          setForm({ ...form, imobil: { ...form.imobil, certificatEnergetic: e.target.value } })
                        }
                        placeholder="Ex: Nr. 142/10.11.2026, clasa energetică B"
                        className="legal-input"
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2 className="font-display text-base font-bold">Conținut specific actului</h2>
                  {form.templateId === 'procura-speciala' && (
                    <>
                      <div>
                        <label className="legal-label">Obiectul și puterile conferite mandatarului</label>
                        <textarea
                          rows={5}
                          id="camp-obiect-mandat"
                          value={form.specific.obiectMandat}
                          onChange={(e) =>
                            setForm({ ...form, specific: { ...form.specific, obiectMandat: e.target.value } })
                          }
                          className="legal-input"
                        />
                      </div>
                      <div>
                        <label className="legal-label">Durata mandatului</label>
                        <input
                          type="text"
                          value={form.specific.durataMandat}
                          onChange={(e) =>
                            setForm({ ...form, specific: { ...form.specific, durataMandat: e.target.value } })
                          }
                          className="legal-input"
                        />
                      </div>
                    </>
                  )}

                  {form.templateId === 'declaratie-propria-raspundere' && (
                    <div>
                      <label className="legal-label">Textul declarației pe propria răspundere</label>
                      <textarea
                        rows={6}
                        id="camp-obiect-declaratie"
                        value={form.specific.obiectDeclaratie}
                        onChange={(e) =>
                          setForm({ ...form, specific: { ...form.specific, obiectDeclaratie: e.target.value } })
                        }
                        className="legal-input"
                      />
                    </div>
                  )}

                  {form.templateId === 'declaratie-succesiune' && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="legal-label">Opțiune succesorală</label>
                          <select
                            value={form.specific.optiuneSuccesorala}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                specific: {
                                  ...form.specific,
                                  optiuneSuccesorala: e.target.value as 'acceptare' | 'renuntare',
                                },
                              })
                            }
                            className="legal-input"
                          >
                            <option value="acceptare">Acceptare pură și simplă (art. 1108)</option>
                            <option value="renuntare">Renunțare expresă (art. 1120)</option>
                          </select>
                        </div>
                        <div>
                          <label className="legal-label">Calitate / Grad rudenie</label>
                          <input
                            type="text"
                            value={form.specific.gradRudenie}
                            onChange={(e) =>
                              setForm({ ...form, specific: { ...form.specific, gradRudenie: e.target.value } })
                            }
                            className="legal-input"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="legal-label">Nume și prenume defunct</label>
                        <input
                          type="text"
                          id="camp-defunct-nume"
                          value={form.specific.numeDefunct}
                          onChange={(e) =>
                            setForm({ ...form, specific: { ...form.specific, numeDefunct: e.target.value } })
                          }
                          className="legal-input"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="legal-label">Data decesului</label>
                          <input
                            type="date"
                            id="camp-defunct-data"
                            value={form.specific.dataDeces}
                            onChange={(e) =>
                              setForm({ ...form, specific: { ...form.specific, dataDeces: e.target.value } })
                            }
                            className="legal-input"
                          />
                        </div>
                        <div>
                          <label className="legal-label">Ultimul domiciliu al defunctului</label>
                          <input
                            type="text"
                            value={form.specific.ultimulDomiciliuDefunct}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                specific: { ...form.specific, ultimulDomiciliuDefunct: e.target.value },
                              })
                            }
                            className="legal-input"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {form.templateId === 'conventie-matrimoniala' && (
                    <div>
                      <label className="legal-label">Regim matrimonial ales</label>
                      <select
                        value={form.specific.regimMatrimonial}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            specific: {
                              ...form.specific,
                              regimMatrimonial: e.target.value as 'separatia-de-bunuri' | 'comunitatea-conventionala',
                            },
                          })
                        }
                        className="legal-input"
                      >
                        <option value="separatia-de-bunuri">Separația de bunuri (art. 360–365 C. civ.)</option>
                        <option value="comunitatea-conventionala">Comunitatea convențională (art. 366–368 C. civ.)</option>
                      </select>
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setStep('clauze')} className="btn-primary">
                  Continuă la Clauze →
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Additional Clauses */}
          {step === 'clauze' && (
            <div className="legal-card p-5 space-y-4">
              <h2 className="font-display text-base font-bold">Clauze suplimentare &amp; finalizare</h2>
              <div>
                <label className="legal-label">Clauze particulare (fiecare linie nouă devine paragraf separat)</label>
                <textarea
                  rows={6}
                  value={form.specific.clauzeSuplimentare}
                  onChange={(e) =>
                    setForm({ ...form, specific: { ...form.specific, clauzeSuplimentare: e.target.value } })
                  }
                  placeholder="Ex: Părțile convin predarea imobilului și a cheilor în termen de 15 zile calendaristice de la încasarea integrală a prețului..."
                  className="legal-input"
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <button type="button" onClick={handleSaveDraft} className="btn-primary">
                  Salvează în Dosare
                </button>
                <button type="button" onClick={handleExportPdf} className="btn-secondary">
                  Exportă PDF A4
                </button>
                <button type="button" onClick={handleExportDocx} className="btn-secondary">
                  Exportă Word
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Real-Time A4 Preview on Studio Desk Backdrop */}
        <section
          className={`print-preview-section xl:col-span-7 ${
            mobileView === 'editor' ? 'hidden xl:block' : ''
          }`}
        >
          <div className="print-preview-frame rounded-2xl bg-zinc-100/85 dark:bg-zinc-900/80 border border-[var(--border-subtle)] p-3 sm:p-6">
            <div className="no-print flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Previzualizare live A4
                </span>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                Format A4 pregătit de tipărire
              </span>
            </div>
            <A4Preview doc={renderedDoc} />
          </div>
        </section>
      </div>
    </div>
  );
}
