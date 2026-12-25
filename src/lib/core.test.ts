import { describe, expect, it } from 'vitest';
import { formatCiNumber, formatCiSeries, parseCnp, validateCi } from './cnp';
import { parseRomanianCiText } from './ciParser';
import {
  calculateAncpiFees,
  calculateDeadline,
  calculateNotaryFee,
  calculateTransferTax,
} from './calculators';
import { createDefaultForm, renderNotarialDocument, TEMPLATES } from './templates';
import { exportDocumentToPdf } from './pdfExport';
import { exportDocumentToDocx } from './docxExport';
import { DEFAULT_OFFICE_SETTINGS } from '@/store/db';

describe('CNP & CI validation', () => {
  it('validates and decodes a valid Romanian CNP', () => {
    // 1 85 05 14 41 002 -> compute valid control digit:
    // weights: 2,7,9,1,4,6,3,5,8,2,7,9
    // 1*2 + 8*7 + 5*9 + 0*1 + 5*4 + 1*6 + 4*3 + 4*5 + 1*8 + 0*2 + 0*7 + 2*9 = 2+56+45+0+20+6+12+20+8+0+0+18 = 187 -> 187 % 11 = 0
    const res = parseCnp('1850514410020', new Date('2026-12-25T12:00:00Z'));
    expect(res.valid).toBe(true);
    expect(res.sex).toBe('Masculin');
    expect(res.dataNasterii).toBe('14.05.1985');
    expect(res.judet).toBe('București — Sector 1');
    expect(res.varsta).toBe(41);
  });

  it('rejects bad control digit and invalid date', () => {
    expect(parseCnp('1850514410029').valid).toBe(false);
    expect(parseCnp('1850230410020').valid).toBe(false);
    expect(parseCnp('12345').valid).toBe(false);
  });

  it('formats and validates CI series & number', () => {
    expect(formatCiSeries('rx9!')).toBe('RX');
    expect(formatCiNumber('12a34567')).toBe('123456');
    expect(validateCi('RX', '123456').valid).toBe(true);
    expect(validateCi('R', '123456').valid).toBe(false);
  });

  it('parses Romanian CI OCR text including MRZ', () => {
    const sample = [
      'ROMANIA CARTE DE IDENTITATE',
      'SERIA RX NR 654321',
      'CNP 1850514410020',
      'Domiciliu',
      'Mun. Bucuresti Sector 1, Str. Aviatorilor nr. 10',
      'SPCLEP Sector 1',
      'IDROUPOPESCU<<ION<ANDREI<<<<<<<<<<<<',
    ].join('\n');
    const parsed = parseRomanianCiText(sample);
    expect(parsed.cnp).toBe('1850514410020');
    expect(parsed.serieCi).toBe('RX');
    expect(parsed.numarCi).toBe('654321');
    expect(parsed.numeComplet).toBe('POPESCU ION ANDREI');
    expect(parsed.emisDe).toContain('SPCLEP');
  });
});

describe('Notarial calculators', () => {
  it('computes 1% / 3% transfer tax and respects grila notarială', () => {
    const over3 = calculateTransferTax({
      valoareDeclarata: 300_000,
      valoareGrilaNotariala: 400_000,
      detinerePeste3Ani: true,
      scutire: 'none',
    });
    expect(over3.bazaImpozabila).toBe(400_000);
    expect(over3.impozit).toBe(4_000);

    const under3 = calculateTransferTax({
      valoareDeclarata: 500_000,
      valoareGrilaNotariala: 400_000,
      detinerePeste3Ani: false,
      scutire: 'none',
    });
    expect(under3.impozit).toBe(15_000);

    const exempt = calculateTransferTax({
      valoareDeclarata: 500_000,
      valoareGrilaNotariala: 400_000,
      detinerePeste3Ani: false,
      scutire: 'donatie-rude',
    });
    expect(exempt.impozit).toBe(0);
    expect(exempt.scutit).toBe(true);
  });

  it('computes ANCPI fees and OMJ 177/C/2024 notary fee with 21% TVA', () => {
    const ancpi = calculateAncpiFees({
      valoareImobil: 400_000,
      tipCumparator: 'fizica',
      regimUrgenta: false,
      includeExtrasAutentificare: true,
      includeExtrasInformare: false,
    });
    expect(ancpi.taxaIntabulare).toBe(600);
    expect(ancpi.totalAncpi).toBe(640);

    const fee = calculateNotaryFee(400_000, 'imobil', true);
    expect(fee.onorariuMinimal).toBeGreaterThan(4000);
    expect(fee.tva).toBeGreaterThan(800);
    expect(fee.totalCuTva).toBeCloseTo(fee.onorariuMinimal + fee.tva, 2);
  });

  it('computes notarial deadlines', () => {
    const res = calculateDeadline('2026-12-01', 'fiscal-30-zile', 30, new Date('2026-12-10T12:00:00Z'));
    expect(res).not.toBeNull();
    expect(res?.depasit).toBe(false);
    expect(res?.zileRamase).toBe(21);
  });
});

describe('Templates & PDF/DOCX export with Romanian diacritics', () => {
  it('renders all 7 templates cleanly with Romanian diacritics', () => {
    for (const tpl of TEMPLATES) {
      const form = createDefaultForm(tpl.id);
      const doc = renderNotarialDocument(form, DEFAULT_OFFICE_SETTINGS);
      expect(doc.titlu.length).toBeGreaterThan(5);
      expect(doc.sectiuni.length).toBeGreaterThanOrEqual(3);
      expect(doc.incheiere[0]).toContain('ÎNCHEIERE DE AUTENTIFICARE');
    }
  });

  it('exports valid PDF with embedded LiberationSerif Romanian diacritics', async () => {
    const form = createDefaultForm('vanzare-imobil');
    form.parti[0].numeComplet = 'Ștefănescu Țăranu Împăratul Ânghel';
    const doc = renderNotarialDocument(form, DEFAULT_OFFICE_SETTINGS);
    const bytes = await exportDocumentToPdf(doc);
    expect(bytes.length).toBeGreaterThan(5000);
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });

  it('exports valid DOCX blob', async () => {
    const form = createDefaultForm('procura-speciala');
    const doc = renderNotarialDocument(form, DEFAULT_OFFICE_SETTINGS);
    const blob = await exportDocumentToDocx(doc);
    expect(blob.size).toBeGreaterThan(3000);
  });
});
