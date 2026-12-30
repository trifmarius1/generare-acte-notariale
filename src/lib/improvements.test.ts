import { describe, expect, it } from 'vitest';
import { validateCui } from './cui';
import { computeCompleteness } from './completeness';
import {
  AUTOSAVE_KEY,
  deleteRecentDraft,
  formSignature,
  listRecentDrafts,
  loadAutosave,
  saveAutosave,
  type AutosaveRecord,
} from './draftStorage';
import { documentToPlainText } from './documentText';
import { fillExampleData } from './exampleData';
import { foldText, portalName, summarizeLegislationCheck } from './legislationMeta';
import { parseCnp } from './cnp';
import { createDefaultForm, getTemplateById, renderNotarialDocument } from './templates';
import { DEFAULT_OFFICE_SETTINGS } from '@/store/db';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe('Validare CUI / CIF', () => {
  it('acceptă un CUI valid, cu sau fără prefix RO', () => {
    expect(validateCui('14399840').valid).toBe(true);
    const ro = validateCui('RO 14399840');
    expect(ro.valid).toBe(true);
    expect(ro.platitorTva).toBe(true);
  });

  it('respinge cifra de control greșită și caracterele invalide', () => {
    expect(validateCui('14399841').valid).toBe(false);
    expect(validateCui('ABC').valid).toBe(false);
    expect(validateCui('1').valid).toBe(false);
    expect(validateCui('').empty).toBe(true);
  });
});

describe('CNP', () => {
  it('folosește cifra de control oficială', () => {
    expect(parseCnp('1750308123451').valid).toBe(true);
    expect(parseCnp('2901123410051').valid).toBe(true);
    expect(parseCnp('1750308123452').valid).toBe(false);
  });
});

describe('Stadiul completării', () => {
  it('numără câmpurile lipsă și le indică pentru salt direct', () => {
    const form = createDefaultForm('vanzare-imobil');
    const c = computeCompleteness(form, getTemplateById('vanzare-imobil'));
    expect(c.total).toBeGreaterThan(5);
    expect(c.missing.some((m) => m.label.includes('CNP'))).toBe(true);
    expect(c.missing[0].id).toBeTruthy();
  });

  it('ajunge la 100% cu datele de exemplu și semnalează un CNP greșit', () => {
    const form = fillExampleData(createDefaultForm('vanzare-imobil'));
    const c = computeCompleteness(form, getTemplateById('vanzare-imobil'));
    expect(c.missing).toHaveLength(0);
    expect(c.percent).toBe(100);
    form.parti[0].cnp = '1750308123452';
    const bad = computeCompleteness(form, getTemplateById('vanzare-imobil'));
    expect(bad.problems.some((p) => p.problem === 'CNP incorect')).toBe(true);
  });
});

describe('Ciorne salvate automat', () => {
  it('salvează, listează și șterge ciorne', () => {
    const store = memoryStorage();
    const form = fillExampleData(createDefaultForm('procura-speciala'));
    const rec: AutosaveRecord = {
      draftId: 'a',
      titlu: 'Procură',
      templateId: 'procura-speciala',
      savedAt: '2026-12-30T08:00:00.000Z',
      form,
    };
    saveAutosave(rec, store);
    saveAutosave({ ...rec, draftId: 'b', savedAt: '2026-12-30T09:00:00.000Z' }, store);
    expect(loadAutosave(store)?.draftId).toBe('b');
    expect(listRecentDrafts(store).map((r) => r.draftId)).toEqual(['b', 'a']);
    const left = deleteRecentDraft('b', store);
    expect(left.map((r) => r.draftId)).toEqual(['a']);
    expect(store.getItem(AUTOSAVE_KEY)).toBeNull();
  });

  it('ignoră identificatorii interni la compararea formularelor', () => {
    const a = createDefaultForm('vanzare-imobil');
    const b = createDefaultForm('vanzare-imobil');
    expect(formSignature(a)).toBe(formSignature(b));
  });
});

describe('Text act și legislație', () => {
  it('copiază textul actului cu titlu și părți', () => {
    const form = fillExampleData(createDefaultForm('vanzare-imobil'));
    const text = documentToPlainText(renderNotarialDocument(form, DEFAULT_OFFICE_SETTINGS));
    expect(text).toContain('POPESCU ION-VASILE');
    expect(text.length).toBeGreaterThan(200);
  });

  it('rezumă verificarea zilnică fără coduri de eroare', () => {
    const summary = summarizeLegislationCheck({
      lastRunRo: '30.12.2026 08:54 (ora României)',
      sourcesChecked: [
        { url: 'https://legislatie.just.ro/x', ok: false, status: 520 },
        { url: 'https://www.ancpi.ro/', ok: true, status: 200 },
      ],
    });
    expect(summary?.unavailableSources).toBe(1);
    expect(summary?.unavailablePortals[0]).toContain('Portalul Legislativ');
    expect(portalName('https://www.senat.ro/a')).toContain('Senat');
  });

  it('caută fără diacritice', () => {
    expect(foldText('Succesiúne ȘI Țară')).toBe('succesiune si tara');
  });
});
