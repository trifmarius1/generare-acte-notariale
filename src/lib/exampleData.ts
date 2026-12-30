import type { ActFormState, Party } from '@/domain/types';

/**
 * Date fictive, doar pentru demonstrație, ca notarul să vadă rapid cum arată
 * actul completat. Nu reprezintă persoane reale.
 */
function exempluParty(base: Party, data: Partial<Party>): Party {
  return { ...base, ...data };
}

export function fillExampleData(form: ActFormState): ActFormState {
  const persoane: Partial<Party>[] = [
    {
      tipPersoana: 'fizica',
      numeComplet: 'POPESCU ION-VASILE',
      cnp: '1750308123451',
      serieCi: 'RX',
      numarCi: '456789',
      emisDe: 'SPCLEP Sector 1',
      dataEmiterii: '12.04.2021',
      domiciliu: 'Mun. București, Sector 1, Str. Exemplu nr. 10, ap. 5',
      stareCivila: 'căsătorit(ă) (comunitate legală)',
    },
    {
      tipPersoana: 'fizica',
      numeComplet: 'IONESCU MARIA-ELENA',
      cnp: '2901123410051',
      serieCi: 'CJ',
      numarCi: '123456',
      emisDe: 'SPCLEP Cluj-Napoca',
      dataEmiterii: '03.09.2022',
      domiciliu: 'Mun. Cluj-Napoca, Str. Model nr. 22, jud. Cluj',
      stareCivila: 'necăsătorit(ă)',
    },
  ];

  const parti = form.parti.map((p, idx) => exempluParty(p, persoane[idx % persoane.length]));

  return {
    ...form,
    parti,
    imobil: {
      ...form.imobil,
      adresa: form.imobil.adresa || 'Str. Exemplu nr. 10, bl. A, sc. 1, et. 2, ap. 5',
      nrCarteFunciara: form.imobil.nrCarteFunciara || '234567',
      nrCadastral: form.imobil.nrCadastral || '234567-C1-U5',
      suprafataUtila: form.imobil.suprafataUtila || '54,30',
      titluDobandire:
        form.imobil.titluDobandire ||
        'Contract de vânzare autentificat sub nr. 512/14.03.2019',
      pret: form.imobil.pret || '115.000',
      avans: form.imobil.avans || '15.000',
      termenAutentificare:
        form.imobil.termenAutentificare ||
        new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
      certificatEnergetic: form.imobil.certificatEnergetic || 'Nr. 142/10.11.2026, clasa energetică B',
    },
    specific: {
      ...form.specific,
      numeDefunct: form.specific.numeDefunct || 'POPESCU GHEORGHE',
      dataDeces: form.specific.dataDeces || '2026-05-10',
      ultimulDomiciliuDefunct:
        form.specific.ultimulDomiciliuDefunct || 'Mun. București, Sector 1, Str. Exemplu nr. 10',
    },
  };
}
