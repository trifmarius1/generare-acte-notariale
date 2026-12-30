export interface CuiCheck {
  valid: boolean;
  empty: boolean;
  error?: string;
  cui: string;
  platitorTva?: boolean;
}

const CUI_WEIGHTS = [7, 5, 3, 2, 1, 7, 5, 3, 2] as const;

/**
 * Verifică un cod unic de înregistrare (CUI / CIF) românesc.
 * Acceptă prefixul „RO” (plătitor de TVA) și spații.
 */
export function validateCui(raw: string): CuiCheck {
  const cleaned = (raw ?? '').toUpperCase().replace(/[\s.\-]/g, '');
  if (!cleaned) return { valid: true, empty: true, cui: '' };
  const platitorTva = cleaned.startsWith('RO');
  const digits = platitorTva ? cleaned.slice(2) : cleaned;

  if (!/^\d+$/.test(digits)) {
    return {
      valid: false,
      empty: false,
      cui: cleaned,
      error: 'CUI-ul conține doar cifre, eventual precedate de „RO”.',
    };
  }
  if (digits.length < 2 || digits.length > 10) {
    return {
      valid: false,
      empty: false,
      cui: cleaned,
      error: `CUI-ul are între 2 și 10 cifre (introduse: ${digits.length}).`,
    };
  }

  const body = digits.slice(0, -1).padStart(9, '0');
  const control = Number(digits[digits.length - 1]);
  const sum = CUI_WEIGHTS.reduce((acc, w, idx) => acc + w * Number(body[idx]), 0);
  let expected = (sum * 10) % 11;
  if (expected === 10) expected = 0;

  if (expected !== control) {
    return {
      valid: false,
      empty: false,
      cui: cleaned,
      error: 'Cifra de control a CUI-ului nu corespunde. Verificați codul de pe certificatul de înregistrare.',
    };
  }
  return { valid: true, empty: false, cui: cleaned, platitorTva };
}
