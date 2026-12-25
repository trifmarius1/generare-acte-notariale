import type { ChecklistGroup } from '@/domain/types';

export const NOTARIAL_CHECKLISTS: ChecklistGroup[] = [
  {
    id: 'vanzare-imobil',
    titlu: 'Vânzare-cumpărare imobil',
    descriere: 'Documente necesare la autentificarea contractului de vânzare-cumpărare (apartament, casă sau teren).',
    items: [
      { id: 'v1', text: 'Acte de identitate valabile (C.I. / Pașaport) pentru vânzători și cumpărători', obligatoriu: true },
      { id: 'v2', text: 'Certificate de căsătorie / hotărâre divorț / convenție matrimonială (dacă este cazul)', obligatoriu: true },
      { id: 'v3', text: 'Act de proprietate în original (contract vânzare, certificat moștenitor, titlu proprietate etc.)', obligatoriu: true },
      { id: 'v4', text: 'Documentație cadastrală și încheiere de intabulare OCPI', obligatoriu: true },
      { id: 'v5', text: 'Extras de Carte Funciară pentru autentificare (solicitat de biroul notarial, valabil 10 zile lucrătoare)', obligatoriu: true },
      { id: 'v6', text: 'Certificat de atestare fiscală (DITL) pentru vânzător — fără datorii, valabil 30 zile', obligatoriu: true },
      { id: 'v7', text: 'Certificat de performanță energetică (Legea nr. 372/2005) pentru clădiri/apartamente', obligatoriu: true },
      { id: 'v8', text: 'Adeverință Asociație de Proprietari (pentru apartamente) și ultimele facturi/chitanțe utilități', obligatoriu: true },
      { id: 'v9', text: 'Verificare RNNRM (regim matrimonial) și RNNEPR (dacă se semnează prin procură)', obligatoriu: true },
      { id: 'v10', text: 'Declarație KYC / PEP / beneficiar real (ONPCSB — Legea nr. 129/2019)', obligatoriu: true },
      { id: 'v11', text: 'Acord bancă / adresă de radiere ipotecă (dacă imobilul este grevat de sarcini)', obligatoriu: false },
    ],
  },
  {
    id: 'succesiune',
    titlu: 'Dezbatere succesiune (Certificat de moștenitor)',
    descriere: 'Acte necesare pentru deschiderea și finalizarea procedurii succesorale notariale.',
    items: [
      { id: 's1', text: 'Certificat de deces al defunctului (în original)', obligatoriu: true },
      { id: 's2', text: 'Acte de identitate și de stare civilă ale tuturor moștenitorilor (naștere, căsătorie)', obligatoriu: true },
      { id: 's3', text: 'Anexa 24 — Sesizare pentru deschiderea procedurii succesorale (de la Primăria ultimului domiciliu)', obligatoriu: true },
      { id: 's4', text: 'Certificate de verificare din Registrele Naționale UNNPR (RNNEOS, RNNEL, RNNEC, RNNRM)', obligatoriu: true },
      { id: 's5', text: 'Actele de proprietate ale bunurilor din masa succesorală (imobile, auto, conturi, acțiuni)', obligatoriu: true },
      { id: 's6', text: 'Certificat de atestare fiscală pe numele defunctului (DITL)', obligatoriu: true },
      { id: 's7', text: '2 martori (neînrudiți cu moștenitorii, cu C.I. valabile) pentru atestarea calității de moștenitori', obligatoriu: true },
      { id: 's8', text: 'Testament în original (dacă există)', obligatoriu: false },
    ],
  },
  {
    id: 'procura',
    titlu: 'Procură specială / generală',
    descriere: 'Verificări rapide pentru autentificarea unei procuri.',
    items: [
      { id: 'p1', text: 'Act de identitate valabil al mandantului (prezent personal în fața notarului)', obligatoriu: true },
      { id: 'p2', text: 'Copie C.I. sau datele complete de identificare ale mandatarului (nume, CNP, serie/nr. C.I., domiciliu)', obligatoriu: true },
      { id: 'p3', text: 'Acte suport privind obiectul mandatului (ex. extras CF, certificat de înmatriculare auto, act proprietate)', obligatoriu: false },
      { id: 'p4', text: 'Înregistrare în RNNEPR (dacă mandatul vizează acte de dispoziție sau succesiuni)', obligatoriu: true },
    ],
  },
  {
    id: 'ipoteca',
    titlu: 'Contract de ipotecă imobiliară',
    descriere: 'Checklist pentru garantarea unui credit bancar sau a unei creanțe.',
    items: [
      { id: 'i1', text: 'Contractul de credit semnat și condițiile speciale transmise de bancă', obligatoriu: true },
      { id: 'i2', text: 'Acte de identitate debitori / garanți ipotecari și reprezentantul băncii (cu împuternicire)', obligatoriu: true },
      { id: 'i3', text: 'Act de proprietate imobil, documentație cadastrală și Extras CF pentru autentificare', obligatoriu: true },
      { id: 'i4', text: 'Poliță de asigurare PAD și facultativă cesionată în favoarea băncii (dacă se solicită la semnare)', obligatoriu: false },
      { id: 'i5', text: 'Transmitere cerere de intabulare a ipotecii și a interdicțiilor în eTerra / OCPI', obligatoriu: true },
    ],
  },
  {
    id: 'donatie',
    titlu: 'Contract de donație imobil',
    descriere: 'Documente necesare pentru transferul cu titlu gratuit în formă autentică.',
    items: [
      { id: 'd1', text: 'Acte de identitate donator și donatar + acte de stare civilă dovedind gradul de rudenie (pentru scutirea art. 111 Cod Fiscal)', obligatoriu: true },
      { id: 'd2', text: 'Act de proprietate, cadastru și Extras CF pentru autentificare', obligatoriu: true },
      { id: 'd3', text: 'Certificat de atestare fiscală DITL — fără datorii', obligatoriu: true },
      { id: 'd4', text: 'Verificare valoare minimă din grila notarială pentru calculul onorariului și taxei OCPI', obligatoriu: true },
      { id: 'd5', text: 'Informarea părților cu privire la rezerva succesorală și cauzele de revocare a donației', obligatoriu: true },
    ],
  },
];
