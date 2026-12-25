import { formatCiNumber, formatCiSeries, parseCnp } from './cnp';

export interface ParsedCiData {
  numeComplet?: string;
  cnp?: string;
  serieCi?: string;
  numarCi?: string;
  domiciliu?: string;
  emisDe?: string;
  dataEmiterii?: string;
}

/**
 * Extrage câmpurile uzuale dintr-un text rezultat prin OCR pe o Carte de Identitate românească.
 * Suportă atât textul vizual al C.I., cât și zona MRZ (IDROU...).
 */
export function parseRomanianCiText(rawText: string): ParsedCiData {
  const result: ParsedCiData = {};
  const text = rawText.replace(/\r/g, '\n');
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. CNP — prima secvență validă de 13 cifre
  const digitMatches = text.match(/\b[1-8]\d{12}\b/g) ?? [];
  for (const candidate of digitMatches) {
    if (parseCnp(candidate).valid) {
      result.cnp = candidate;
      break;
    }
  }
  if (!result.cnp && digitMatches.length > 0) {
    result.cnp = digitMatches[0];
  }

  // 2. Seria și numărul C.I. (ex: SERIA RX NR 123456 sau RX 123456)
  const ciExplicit = text.match(/SERIA\s*([A-Z]{2})\s*(?:NR\.?|NUMAR)?\s*(\d{6})/i);
  if (ciExplicit) {
    result.serieCi = formatCiSeries(ciExplicit[1]);
    result.numarCi = formatCiNumber(ciExplicit[2]);
  } else {
    const mrzLine2 = lines.find((l) => /^[A-Z]{2}\d{6}\d?[A-Z]{3}/.test(l.replace(/\s+/g, '')));
    if (mrzLine2) {
      const compact = mrzLine2.replace(/\s+/g, '');
      result.serieCi = formatCiSeries(compact.slice(0, 2));
      result.numarCi = formatCiNumber(compact.slice(2, 8));
    } else {
      const genericCi = text.match(/\b([A-Z]{2})\s+(\d{6})\b/);
      if (genericCi) {
        result.serieCi = formatCiSeries(genericCi[1]);
        result.numarCi = formatCiNumber(genericCi[2]);
      }
    }
  }

  // 3. Nume și prenume din MRZ (IDROUNUME<<PRENUME<PRENUME2<<<<)
  const mrzLine1 = lines.find((l) => /^IDROU/i.test(l.replace(/\s+/g, '')));
  if (mrzLine1) {
    const clean = mrzLine1.replace(/\s+/g, '').slice(5);
    const parts = clean.split('<<');
    const surname = (parts[0] ?? '').replace(/</g, ' ').trim();
    const given = (parts[1] ?? '').replace(/</g, ' ').replace(/\s+/g, ' ').trim();
    if (surname || given) {
      result.numeComplet = [surname, given].filter(Boolean).join(' ').toUpperCase();
    }
  }

  if (!result.numeComplet) {
    const numeIdx = lines.findIndex((l) => /Nume\/Nom\/Last\s*name|^NUME$/i.test(l));
    const prenumeIdx = lines.findIndex((l) => /Prenume\/Prenom\/First\s*name|^PRENUME$/i.test(l));
    const surname = numeIdx >= 0 ? lines[numeIdx + 1] : '';
    const given = prenumeIdx >= 0 ? lines[prenumeIdx + 1] : '';
    if (surname || given) {
      result.numeComplet = [surname, given].filter(Boolean).join(' ').trim();
    }
  }

  // 4. Domiciliu
  const domIdx = lines.findIndex((l) => /Domiciliu|Adresse|Address/i.test(l));
  if (domIdx >= 0) {
    const addrLines = lines.slice(domIdx + 1, domIdx + 3).filter((l) => !/Emis|Valabil|SPCLEP/i.test(l));
    if (addrLines.length > 0) {
      result.domiciliu = addrLines.join(', ').trim();
    }
  }

  // 5. Emisă de (SPCLEP ...)
  const spclepMatch = text.match(/S\.?P\.?C\.?L\.?E\.?P\.?\s*[A-ZĂÂÎȘȚa-zăâîșț0-9\s.-]{2,35}/i);
  if (spclepMatch) {
    result.emisDe = spclepMatch[0].replace(/\s+/g, ' ').trim();
  }

  // 6. Data emiterii
  const valabMatch = text.match(/(\d{2}\.\d{2}\.\d{2,4})\s*[-–]\s*\d{2}\.\d{2}\.\d{2,4}/);
  if (valabMatch) {
    result.dataEmiterii = valabMatch[1];
  }

  return result;
}
