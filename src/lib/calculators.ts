export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatLei(value: number): string {
  return new Intl.NumberFormat('ro-RO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + ' lei';
}

/* ============================================================================
 * 1. Impozit transfer proprietăți imobiliare din patrimoniul personal
 * Codul Fiscal (Legea nr. 227/2015), art. 111:
 *  - 3% pentru imobile deținute o perioadă de până la 3 ani inclusiv;
 *  - 1% pentru imobile deținute o perioadă mai mare de 3 ani.
 * Baza impozabilă = max(valoare declarată, valoare minimă din studiul de piață).
 * ============================================================================ */

export type TransferExemption =
  | 'none'
  | 'donatie-rude'
  | 'reconstituire'
  | 'desfiintare-retroactiva'
  | 'dare-in-plata';

export interface TransferTaxInput {
  valoareDeclarata: number;
  valoareGrilaNotariala: number;
  detinerePeste3Ani: boolean;
  scutire: TransferExemption;
}

export interface TransferTaxResult {
  bazaImpozabila: number;
  cota: number;
  impozit: number;
  scutit: boolean;
  explicatie: string;
  temei: string;
}

export function calculateTransferTax(input: TransferTaxInput): TransferTaxResult {
  const valoareDecl = Math.max(0, Number(input.valoareDeclarata) || 0);
  const valoareGrila = Math.max(0, Number(input.valoareGrilaNotariala) || 0);
  const bazaImpozabila = roundMoney(Math.max(valoareDecl, valoareGrila));

  if (input.scutire !== 'none') {
    const motive: Record<Exclude<TransferExemption, 'none'>, string> = {
      'donatie-rude': 'Donație între rude și afini până la gradul al III-lea inclusiv sau între soți (art. 111 alin. (2) lit. b)).',
      reconstituire: 'Dobândire prin reconstituirea dreptului de proprietate în temeiul legilor speciale (art. 111 alin. (2) lit. a)).',
      'desfiintare-retroactiva': 'Desființare cu efect retroactiv a unui act de transfer (art. 111 alin. (2) lit. c)).',
      'dare-in-plata': 'Prima dare în plată conform Legii nr. 77/2016 (art. 111 alin. (2) lit. d)).',
    };
    return {
      bazaImpozabila,
      cota: 0,
      impozit: 0,
      scutit: true,
      explicatie: motive[input.scutire],
      temei: 'Codul Fiscal (Legea nr. 227/2015), art. 111 alin. (2)',
    };
  }

  const cota = input.detinerePeste3Ani ? 0.01 : 0.03;
  const impozit = roundMoney(bazaImpozabila * cota);
  const bazaNote =
    valoareGrila > valoareDecl
      ? 'Baza de calcul a fost ajustată la valoarea minimă din studiul de piață al Camerei Notarilor Publici.'
      : 'Baza de calcul este valoarea declarată de părți în act.';

  return {
    bazaImpozabila,
    cota,
    impozit,
    scutit: false,
    explicatie: `Cotă de ${cota * 100}% (${input.detinerePeste3Ani ? 'deținere > 3 ani' : 'deținere ≤ 3 ani'}). ${bazaNote}`,
    temei: 'Codul Fiscal (Legea nr. 227/2015), art. 111 alin. (1) și alin. (4)',
  };
}

/* ============================================================================
 * 2. Estimare taxe ANCPI / OCPI (Ordinul directorului general ANCPI nr. 16/2019)
 * ============================================================================ */

export interface AncpiInput {
  valoareImobil: number;
  tipCumparator: 'fizica' | 'juridica';
  regimUrgenta: boolean;
  includeExtrasAutentificare: boolean;
  includeExtrasInformare: boolean;
}

export interface AncpiResult {
  taxaIntabulare: number;
  taxaExtrasAutentificare: number;
  taxaExtrasInformare: number;
  totalAncpi: number;
  explicatie: string;
}

export function calculateAncpiFees(input: AncpiInput): AncpiResult {
  const val = Math.max(0, Number(input.valoareImobil) || 0);
  const cota = input.tipCumparator === 'fizica' ? 0.0015 : 0.005;
  const bazaIntabulare = Math.max(60, roundMoney(val * cota));
  const taxaIntabulare = input.regimUrgenta ? roundMoney(bazaIntabulare * 5) : bazaIntabulare;
  const taxaExtrasAutentificare = input.includeExtrasAutentificare ? (input.regimUrgenta ? 200 : 40) : 0;
  const taxaExtrasInformare = input.includeExtrasInformare ? 20 : 0;
  const totalAncpi = roundMoney(taxaIntabulare + taxaExtrasAutentificare + taxaExtrasInformare);

  return {
    taxaIntabulare,
    taxaExtrasAutentificare,
    taxaExtrasInformare,
    totalAncpi,
    explicatie: `Tarif intabulare ${input.tipCumparator === 'fizica' ? '0,15% (persoană fizică)' : '0,50% (persoană juridică)'}, minim 60 lei${input.regimUrgenta ? ' × 5 (regim de urgență)' : ''}.`,
  };
}

/* ============================================================================
 * 3. Estimare onorariu notarial minimal (OMJ nr. 177/C/2024 & OMJ 2864/C/2024)
 * ============================================================================ */

interface Bracket {
  upTo: number | null;
  base: number;
  rate: number;
  excessOver: number;
  minimum?: number;
}

const BRACKETS_IMOBILE: Bracket[] = [
  { upTo: 20_000, base: 0, rate: 0.022, excessOver: 0, minimum: 230 },
  { upTo: 35_000, base: 440, rate: 0.019, excessOver: 20_001 },
  { upTo: 65_000, base: 725, rate: 0.016, excessOver: 35_001 },
  { upTo: 100_000, base: 1_205, rate: 0.015, excessOver: 65_001 },
  { upTo: 200_000, base: 1_705, rate: 0.011, excessOver: 100_001 },
  { upTo: 600_000, base: 2_805, rate: 0.009, excessOver: 200_001 },
  { upTo: null, base: 6_405, rate: 0.006, excessOver: 600_001 },
];

const BRACKETS_SUCCESIUNE: Bracket[] = [
  { upTo: 20_000, base: 0, rate: 0.027, excessOver: 0, minimum: 240 },
  { upTo: 35_000, base: 540, rate: 0.019, excessOver: 20_001 },
  { upTo: 65_000, base: 725, rate: 0.016, excessOver: 35_001 },
  { upTo: null, base: 1_205, rate: 0.0085, excessOver: 65_001 },
];

function applyBrackets(val: number, brackets: Bracket[]): number {
  const amount = Math.max(0, val);
  const b = brackets.find((item) => item.upTo === null || amount <= item.upTo) ?? brackets[brackets.length - 1];
  const raw = b.base + b.rate * Math.max(0, amount - b.excessOver);
  return roundMoney(Math.max(raw, b.minimum ?? 0));
}

export interface NotaryFeeResult {
  onorariuMinimal: number;
  tva: number;
  totalCuTva: number;
  sursa: string;
}

export function calculateNotaryFee(
  valoare: number,
  tip: 'imobil' | 'succesiune',
  platitorTva: boolean,
  cotaTva = 0.21,
): NotaryFeeResult {
  const onorariuMinimal = applyBrackets(valoare, tip === 'imobil' ? BRACKETS_IMOBILE : BRACKETS_SUCCESIUNE);
  const tva = platitorTva ? roundMoney(onorariuMinimal * cotaTva) : 0;
  return {
    onorariuMinimal,
    tva,
    totalCuTva: roundMoney(onorariuMinimal + tva),
    sursa: 'OMJ nr. 177/C/2024 (M. Of. nr. 70/2024), completat prin OMJ nr. 2864/C/2024',
  };
}

/* ============================================================================
 * 4. Calculator termene notariale uzuale
 * ============================================================================ */

export interface DeadlineResult {
  dataInitiala: string;
  dataLimita: string;
  zileRamase: number;
  depasit: boolean;
  descriere: string;
}

export function calculateDeadline(
  isoStartDate: string,
  tip: 'succesiune-1-an' | 'fiscal-30-zile' | 'extras-cf-10-lucratoare' | 'custom-zile',
  customDays = 30,
  today: Date = new Date(),
): DeadlineResult | null {
  if (!isoStartDate) return null;
  const start = new Date(`${isoStartDate}T12:00:00`);
  if (Number.isNaN(start.getTime())) return null;

  const end = new Date(start);
  let descriere = '';

  if (tip === 'succesiune-1-an') {
    end.setFullYear(end.getFullYear() + 1);
    descriere = 'Termenul de opțiune succesorală de 1 an de la data deschiderii moștenirii (art. 1103 C. civ.).';
  } else if (tip === 'fiscal-30-zile') {
    end.setDate(end.getDate() + 30);
    descriere = 'Termenul de 30 de zile pentru declararea imobilului la Direcția de Impozite și Taxe Locale (DITL).';
  } else if (tip === 'extras-cf-10-lucratoare') {
    let added = 0;
    while (added < 10) {
      end.setDate(end.getDate() + 1);
      const day = end.getDay();
      if (day !== 0 && day !== 6) added += 1;
    }
    descriere = 'Valabilitatea de 10 zile lucrătoare a extrasului de carte funciară pentru autentificare (Legea nr. 7/1996).';
  } else {
    const days = Math.max(1, Math.round(customDays));
    end.setDate(end.getDate() + days);
    descriere = `Termen personalizat de ${days} zile calendaristice de la data de referință.`;
  }

  const fmt = (d: Date) =>
    d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const endMidnight = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const zileRamase = Math.round((endMidnight - todayMidnight) / (1000 * 60 * 60 * 24));

  return {
    dataInitiala: fmt(start),
    dataLimita: fmt(end),
    zileRamase,
    depasit: zileRamase < 0,
    descriere,
  };
}
