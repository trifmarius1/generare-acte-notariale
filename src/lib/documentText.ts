import type { RenderedDocument } from '@/domain/types';

/** Transformă actul previzualizat în text simplu, pentru copiere rapidă. */
export function documentToPlainText(doc: RenderedDocument): string {
  const lines: string[] = [];
  lines.push(...doc.antet, '');
  lines.push(doc.titlu);
  if (doc.subtitlu) lines.push(doc.subtitlu);
  lines.push('');
  for (const s of doc.sectiuni) {
    if (s.heading) lines.push(s.heading);
    lines.push(...s.paragraphs);
    lines.push('');
  }
  if (doc.semnaturi.length > 0) {
    lines.push('SEMNĂTURILE PĂRȚILOR');
    for (const sig of doc.semnaturi) lines.push(`${sig.rol}: ${sig.nume}`);
    lines.push('');
  }
  lines.push(...doc.incheiere);
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
