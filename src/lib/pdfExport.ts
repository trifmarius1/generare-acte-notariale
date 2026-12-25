import type { PDFFont } from 'pdf-lib';
import type { RenderedDocument } from '@/domain/types';

const PAGE_WIDTH = 595.28; // A4
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 56;
const MARGIN_TOP = 56;
const MARGIN_BOTTOM = 58;
const BODY_SIZE = 10.5;
const HEADING_SIZE = 11.5;
const TITLE_SIZE = 13.5;
const LEADING = 15;

async function readFontBytes(fileName: string): Promise<Uint8Array> {
  const url = new URL(`../assets/fonts/${fileName}`, import.meta.url);
  if (url.protocol === 'file:') {
    const specifier = ['node', 'fs/promises'].join(':');
    const fs = (await import(/* @vite-ignore */ specifier)) as {
      readFile: (path: URL) => Promise<Uint8Array>;
    };
    return new Uint8Array(await fs.readFile(url));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Nu s-a putut încărca fontul ${fileName}`);
  return new Uint8Array(await response.arrayBuffer());
}

function sanitizeText(font: PDFFont, text: string): string {
  const normalized = text
    .replace(/\r?\n/g, ' ').replace(/\t/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .trim();
  let out = '';
  for (const ch of normalized) {
    try {
      font.widthOfTextAtSize(ch, BODY_SIZE);
      out += ch;
    } catch {
      out += '-';
    }
  }
  return out;
}

function wrapText(font: PDFFont, text: string, size: number, maxWidth: number): string[] {
  const clean = sanitizeText(font, text);
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Generează un PDF A4 cu font Liberation Serif încorporat (suport complet diacritice românești: ă, â, î, ș, ț).
 * Bibliotecile pdf-lib și @pdf-lib/fontkit sunt încărcate lazy doar la export.
 */
export async function exportDocumentToPdf(doc: RenderedDocument): Promise<Uint8Array> {
  const [{ PDFDocument, rgb }, fontkitModule] = await Promise.all([
    import('pdf-lib'),
    import('@pdf-lib/fontkit'),
  ]);

  const loadedFontkit = fontkitModule as unknown as {
    default?: unknown;
    create?: unknown;
  };
  const fontkit = loadedFontkit.default ?? loadedFontkit;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit as never);
  pdfDoc.setTitle(doc.titlu);
  pdfDoc.setAuthor('Notariat Digital — Generare Acte Notariale');
  pdfDoc.setLanguage('ro-RO');

  const [regularBytes, boldBytes] = await Promise.all([
    readFontBytes('LiberationSerif-Regular.ttf'),
    readFontBytes('LiberationSerif-Bold.ttf'),
  ]);

  const fontRegular = await pdfDoc.embedFont(regularBytes, { subset: true });
  const fontBold = await pdfDoc.embedFont(boldBytes, { subset: true });

  const ink = rgb(0.08, 0.12, 0.16);
  const muted = rgb(0.35, 0.4, 0.46);
  const navy = rgb(0.06, 0.15, 0.22);
  const gold = rgb(0.65, 0.49, 0.22);

  const maxWidth = PAGE_WIDTH - MARGIN_X * 2;
  let page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
  let y = PAGE_HEIGHT - MARGIN_TOP;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN_BOTTOM) {
      page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
      y = PAGE_HEIGHT - MARGIN_TOP;
    }
  };

  const drawCentered = (text: string, font: PDFFont, size: number, color = ink, gapAfter = 4) => {
    const lines = wrapText(font, text, size, maxWidth);
    for (const line of lines) {
      ensureSpace(size + 6);
      const w = font.widthOfTextAtSize(line, size);
      page.drawText(line, { x: (PAGE_WIDTH - w) / 2, y, size, font, color });
      y -= size + 4;
    }
    y -= gapAfter;
  };

  const drawParagraph = (text: string, font: PDFFont, size = BODY_SIZE, color = ink, gapAfter = 7) => {
    const lines = wrapText(font, text, size, maxWidth);
    for (const line of lines) {
      ensureSpace(LEADING);
      page.drawText(line, { x: MARGIN_X, y, size, font, color });
      y -= LEADING;
    }
    y -= gapAfter;
  };

  // Antet Birou Individual Notarial
  doc.antet.forEach((line, idx) => {
    drawCentered(line, idx < 3 ? fontBold : fontRegular, idx < 2 ? 9.5 : 8.5, idx === 2 ? navy : muted, idx === doc.antet.length - 1 ? 8 : 1);
  });

  // Linie decorativă aurie sub antet
  page.drawLine({
    start: { x: MARGIN_X, y: y + 4 },
    end: { x: PAGE_WIDTH - MARGIN_X, y: y + 4 },
    thickness: 1.2,
    color: gold,
  });
  y -= 14;

  // Titlu și subtitlu
  drawCentered(doc.titlu, fontBold, TITLE_SIZE, navy, 2);
  drawCentered(doc.subtitlu, fontRegular, 9.5, muted, 12);

  // Secțiuni
  for (const section of doc.sectiuni) {
    if (section.heading) {
      ensureSpace(34);
      y -= 4;
      drawParagraph(section.heading, fontBold, HEADING_SIZE, navy, 4);
    }
    for (const p of section.paragraphs) {
      drawParagraph(p, fontRegular, BODY_SIZE, ink, 6);
    }
  }

  // Bloc semnături
  ensureSpace(70);
  y -= 10;
  drawParagraph('SEMNĂTURILE PĂRȚILOR', fontBold, 10, navy, 8);
  const colWidth = maxWidth / Math.max(1, Math.min(2, doc.semnaturi.length));
  for (let i = 0; i < doc.semnaturi.length; i += 2) {
    ensureSpace(46);
    const pair = doc.semnaturi.slice(i, i + 2);
    pair.forEach((sig, colIdx) => {
      const x = MARGIN_X + colIdx * colWidth;
      page.drawText(sanitizeText(fontBold, sig.rol.toUpperCase()), { x, y, size: 9.5, font: fontBold, color: navy });
      page.drawText(sanitizeText(fontRegular, sig.nume), { x, y: y - 14, size: 9.5, font: fontRegular, color: ink });
      page.drawText('___________________________', { x, y: y - 30, size: 9, font: fontRegular, color: muted });
    });
    y -= 46;
  }

  // Încheiere de autentificare
  ensureSpace(120);
  y -= 8;
  page.drawLine({
    start: { x: MARGIN_X, y: y + 6 },
    end: { x: PAGE_WIDTH - MARGIN_X, y: y + 6 },
    thickness: 0.8,
    color: muted,
  });
  y -= 10;
  doc.incheiere.forEach((line, idx) => {
    if (idx === 0) drawCentered(line, fontBold, 11, navy, 2);
    else if (idx === 1) drawCentered(line, fontRegular, 9.5, muted, 8);
    else drawParagraph(line, idx === doc.incheiere.length - 1 ? fontBold : fontRegular, 10, ink, 6);
  });

  // Numerotare pagini în subsol
  const pages = pdfDoc.getPages();
  const total = pages.length;
  pages.forEach((p, idx) => {
    const footerText = `Pagina ${idx + 1} din ${total} · Generat local cu Notariat Digital`;
    const w = fontRegular.widthOfTextAtSize(footerText, 8);
    p.drawText(footerText, {
      x: (PAGE_WIDTH - w) / 2,
      y: 26,
      size: 8,
      font: fontRegular,
      color: muted,
    });
  });

  return pdfDoc.save();
}
