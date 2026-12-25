import type { RenderedDocument } from '@/domain/types';

export function A4Preview({ doc }: { doc: RenderedDocument }) {
  return (
    <article className="a4-paper a4-print-target rounded-lg px-7 sm:px-11 py-9 sm:py-12 text-[13.5px] leading-[1.68] mx-auto max-w-[794px]">
      {/* Antet Birou Individual Notarial */}
      <header className="text-center pb-4 mb-6 border-b-2 border-[#52525B]/60">
        {doc.antet.map((line, idx) => (
          <p
            key={idx}
            className={
              idx === 0
                ? 'text-[10.5px] font-bold tracking-[0.14em] text-[#09090B]'
                : idx === 1
                  ? 'text-[10.5px] font-semibold tracking-[0.08em] text-[#334155] mt-0.5'
                  : idx === 2
                    ? 'text-[12.5px] font-bold text-[#09090B] mt-1.5'
                    : 'text-[10.5px] text-[#475569] mt-0.5 font-sans'
            }
          >
            {line}
          </p>
        ))}
      </header>

      {/* Titlu Act */}
      <div className="text-center mb-6">
        <h2 className="text-[16px] font-bold tracking-[0.04em] text-[#09090B]">{doc.titlu}</h2>
        <p className="text-[11.5px] text-[#64748B] font-sans mt-1">{doc.subtitlu}</p>
      </div>

      {/* Corpul Actului */}
      <div className="space-y-5 text-justify">
        {doc.sectiuni.map((section, idx) => (
          <section key={idx} className="space-y-2">
            {section.heading && (
              <h3 className="text-[12.5px] font-bold text-[#09090B] tracking-[0.02em] pt-1">
                {section.heading}
              </h3>
            )}
            {section.paragraphs.map((p, pIdx) => (
              <p key={pIdx} className="indent-6 text-[#111827]">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      {/* Bloc Semnături */}
      <section className="mt-8 pt-5 border-t border-[#E2E8F0]">
        <p className="text-[11px] font-bold tracking-[0.08em] text-[#09090B] mb-4">
          SEMNĂTURILE PĂRȚILOR
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {doc.semnaturi.map((sig, idx) => (
            <div key={idx} className="space-y-1">
              <p className="text-[11px] font-bold uppercase text-[#09090B]">{sig.rol}</p>
              <p className="text-[12px] text-[#334155]">{sig.nume}</p>
              <div className="pt-5 border-b border-dashed border-[#94A3B8] w-48" />
            </div>
          ))}
        </div>
      </section>

      {/* Încheiere de autentificare */}
      <section className="mt-8 pt-5 border-t-2 border-[#09090B]/25 space-y-2.5 text-justify">
        {doc.incheiere.map((line, idx) => (
          <p
            key={idx}
            className={
              idx === 0
                ? 'text-center text-[13px] font-bold text-[#09090B]'
                : idx === 1
                  ? 'text-center text-[11.5px] italic text-[#475569] mb-2'
                  : idx === doc.incheiere.length - 1
                    ? 'font-bold text-[#09090B] pt-2'
                    : 'indent-6 text-[12.5px] text-[#1F2937]'
            }
          >
            {line}
          </p>
        ))}
      </section>

      {/* Temeiuri legale (non-intrusive footer) */}
      {doc.temeiuri.length > 0 && (
        <footer className="mt-7 pt-4 border-t border-[#E2E8F0] font-sans text-[10.5px] text-[#64748B]">
          <p className="font-semibold uppercase tracking-wider text-[9.5px] text-[#475569] mb-1">
            Temeiuri juridice de referință
          </p>
          <ul className="space-y-0.5 list-disc pl-4">
            {doc.temeiuri.map((t, idx) => (
              <li key={idx}>
                <strong className="text-[#334155]">{t.act}:</strong> {t.nota}
              </li>
            ))}
          </ul>
        </footer>
      )}
    </article>
  );
}
