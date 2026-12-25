const CONTROL_WEIGHTS = [2, 7, 9, 1, 4, 6, 3, 5, 8, 2, 7, 9] as const;

export const COUNTY_CODES: Record<string, string> = {
  '01': 'Alba',
  '02': 'Arad',
  '03': 'Argeș',
  '04': 'Bacău',
  '05': 'Bihor',
  '06': 'Bistrița-Năsăud',
  '07': 'Botoșani',
  '08': 'Brașov',
  '09': 'Brăila',
  '10': 'Buzău',
  '11': 'Caraș-Severin',
  '12': 'Cluj',
  '13': 'Constanța',
  '14': 'Covasna',
  '15': 'Dâmbovița',
  '16': 'Dolj',
  '17': 'Galați',
  '18': 'Gorj',
  '19': 'Harghita',
  '20': 'Hunedoara',
  '21': 'Ialomița',
  '22': 'Iași',
  '23': 'Ilfov',
  '24': 'Maramureș',
  '25': 'Mehedinți',
  '26': 'Mureș',
  '27': 'Neamț',
  '28': 'Olt',
  '29': 'Prahova',
  '30': 'Satu Mare',
  '31': 'Sălaj',
  '32': 'Sibiu',
  '33': 'Suceava',
  '34': 'Teleorman',
  '35': 'Timiș',
  '36': 'Tulcea',
  '37': 'Vaslui',
  '38': 'Vâlcea',
  '39': 'Vrancea',
  '40': 'București',
  '41': 'București — Sector 1',
  '42': 'București — Sector 2',
  '43': 'București — Sector 3',
  '44': 'București — Sector 4',
  '45': 'București — Sector 5',
  '46': 'București — Sector 6',
  '47': 'București — Sector 7 (istoric)',
  '48': 'București — Sector 8 (istoric)',
  '51': 'Călărași',
  '52': 'Giurgiu',
  '70': 'Cod unic național (eliberat din 2024)',
};

export interface CnpParsed {
  valid: boolean;
  empty?: boolean;
  error?: string;
  cnp: string;
  sex?: 'Masculin' | 'Feminin';
  statut?: 'Cetățean român' | 'Cetățean străin rezident';
  dataNasterii?: string;
  isoDate?: string;
  varsta?: number;
  judet?: string;
  codJudet?: string;
}

export function parseCnp(raw: string, referenceDate: Date = new Date()): CnpParsed {
  const cnp = raw.replace(/\s+/g, '');
  if (!cnp) {
    return { valid: true, empty: true, cnp: '' };
  }
  if (!/^\d{13}$/.test(cnp)) {
    return {
      valid: false,
      cnp,
      error: `CNP-ul trebuie să conțină exact 13 cifre (introduse: ${cnp.length}).`,
    };
  }

  const digits = cnp.split('').map(Number);
  const s = digits[0];
  if (s < 1 || s > 8) {
    return { valid: false, cnp, error: 'Prima cifră (sex / secol) trebuie să fie între 1 și 8.' };
  }

  const sum = CONTROL_WEIGHTS.reduce((acc, w, idx) => acc + w * digits[idx], 0);
  const expectedControl = sum % 11 === 10 ? 1 : sum % 11;
  if (expectedControl !== digits[12]) {
    return {
      valid: false,
      cnp,
      error: `Cifra de control este incorectă (așteptată: ${expectedControl}, găsită: ${digits[12]}).`,
    };
  }

  const yy = digits[1] * 10 + digits[2];
  const mm = digits[3] * 10 + digits[4];
  const dd = digits[5] * 10 + digits[6];

  let century = 1900;
  if (s === 3 || s === 4) century = 1800;
  else if (s === 5 || s === 6) century = 2000;
  else if (s === 7 || s === 8) {
    const currentTwoDigitYear = referenceDate.getFullYear() % 100;
    century = yy <= currentTwoDigitYear ? 2000 : 1900;
  }

  const year = century + yy;
  const birth = new Date(Date.UTC(year, mm - 1, dd));
  if (
    birth.getUTCFullYear() !== year ||
    birth.getUTCMonth() !== mm - 1 ||
    birth.getUTCDate() !== dd
  ) {
    return { valid: false, cnp, error: 'Data nașterii din CNP nu este o dată calendaristică validă.' };
  }

  const codJudet = cnp.slice(7, 9);
  const judet = COUNTY_CODES[codJudet];
  if (!judet) {
    return { valid: false, cnp, error: `Codul de județ "${codJudet}" nu este recunoscut.` };
  }

  const sex: 'Masculin' | 'Feminin' = s % 2 === 1 ? 'Masculin' : 'Feminin';
  const statut = s === 7 || s === 8 ? 'Cetățean străin rezident' : 'Cetățean român';

  const pad = (n: number) => String(n).padStart(2, '0');
  const dataNasterii = `${pad(dd)}.${pad(mm)}.${year}`;
  const isoDate = `${year}-${pad(mm)}-${pad(dd)}`;

  let varsta = referenceDate.getFullYear() - year;
  const mDiff = referenceDate.getMonth() + 1 - mm;
  if (mDiff < 0 || (mDiff === 0 && referenceDate.getDate() < dd)) {
    varsta -= 1;
  }

  return {
    valid: true,
    cnp,
    sex,
    statut,
    dataNasterii,
    isoDate,
    varsta: Math.max(0, varsta),
    judet,
    codJudet,
  };
}

export function formatCiSeries(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
}

export function formatCiNumber(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function validateCi(serie: string, numar: string): { valid: boolean; error?: string } {
  if (!serie && !numar) return { valid: true };
  if (!/^[A-Z]{2}$/.test(serie)) {
    return { valid: false, error: 'Seria C.I. trebuie să aibă 2 litere (ex: RX, CJ, BV).' };
  }
  if (!/^\d{6}$/.test(numar)) {
    return { valid: false, error: 'Numărul C.I. trebuie să aibă 6 cifre.' };
  }
  return { valid: true };
}
