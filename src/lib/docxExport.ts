import type { RenderedDocument } from '@/domain/types';

/**
 * Generează un fișier .docx A4 cu font Times New Roman și suport complet pentru diacriticele românești.
 * Biblioteca docx este încărcată lazy doar la export.
 */
export async function exportDocumentToDocx(doc: RenderedDocument): Promise<Blob> {
  const { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, TextRun } =
    await import('docx');

  const makeRun = (text: string, opts?: { bold?: boolean; size?: number; color?: string }) =>
    new TextRun({
      text,
      bold: opts?.bold,
      font: 'Times New Roman',
      size: opts?.size ?? 22,
      color: opts?.color,
    });

  const makePara = (
    text: string,
    opts?: {
      center?: boolean;
      bold?: boolean;
      size?: number;
      after?: number;
      heading?: boolean;
      borderBottom?: boolean;
    },
  ) =>
    new Paragraph({
      alignment: opts?.center ? AlignmentType.CENTER : AlignmentType.JUSTIFIED,
      heading: opts?.heading ? HeadingLevel.HEADING_2 : undefined,
      spacing: { after: opts?.after ?? 140, line: 320 },
      border: opts?.borderBottom
        ? { bottom: { color: 'A67C37', space: 6, style: BorderStyle.SINGLE, size: 8 } }
        : undefined,
      children: [makeRun(text, { bold: opts?.bold || opts?.heading, size: opts?.size ?? (opts?.heading ? 26 : 22) })],
    });

  const children = [
    ...doc.antet.map((line, idx) =>
      makePara(line, {
        center: true,
        bold: idx < 3,
        size: idx < 2 ? 20 : 18,
        after: idx === doc.antet.length - 1 ? 200 : 40,
        borderBottom: idx === doc.antet.length - 1,
      }),
    ),
    makePara(doc.titlu, { center: true, bold: true, heading: true, size: 28, after: 80 }),
    makePara(doc.subtitlu, { center: true, size: 20, after: 240 }),
    ...doc.sectiuni.flatMap((section) => [
      ...(section.heading ? [makePara(section.heading, { bold: true, size: 23, after: 100 })] : []),
      ...section.paragraphs.map((p) => makePara(p)),
    ]),
    makePara('SEMNĂTURILE PĂRȚILOR', { bold: true, size: 22, after: 120 }),
    ...doc.semnaturi.map((sig) =>
      makePara(`${sig.rol.toUpperCase()}: ${sig.nume}   —   Semnătura: ___________________________`, {
        after: 140,
      }),
    ),
    ...doc.incheiere.map((line, idx) =>
      makePara(line, {
        center: idx <= 1,
        bold: idx === 0 || idx === doc.incheiere.length - 1,
        size: idx === 0 ? 24 : 21,
        after: idx === 0 ? 60 : 120,
      }),
    ),
  ];

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 }, // 2cm A4 margins
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(wordDoc);
}
