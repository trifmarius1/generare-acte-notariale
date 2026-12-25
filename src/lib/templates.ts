import type {
  ActFormState,
  DocumentSection,
  LegalCitation,
  OfficeSettings,
  Party,
  RenderedDocument,
  TemplateDefinition,
  TemplateId,
} from '@/domain/types';

export const TEMPLATES: TemplateDefinition[] = [
  {
    id: 'vanzare-imobil',
    titlu: 'Contract de vânzare-cumpărare imobil',
    titluScurt: 'Vânzare imobil',
    categorie: 'Tranzacții imobiliare',
    descriere: 'Transfer autentic de proprietate pentru apartament, casă sau teren, cu mențiuni CF, certificat energetic, regim matrimonial și declarații AML.',
    temeiPrincipal: 'Art. 1650 și urm. C. civ. · Legea nr. 36/1995 · Legea nr. 7/1996',
    folosesteImobil: true,
    roluriDefault: ['Vânzător', 'Cumpărător'],
    timpEstimat: '5 min',
  },
  {
    id: 'antecontract',
    titlu: 'Antecontract (Promisiune bilaterală de vânzare-cumpărare)',
    titluScurt: 'Antecontract',
    categorie: 'Tranzacții imobiliare',
    descriere: 'Promisiune autentică de vânzare-cumpărare cu avans, termen de autentificare a contractului final, clauze de garanție și notare în cartea funciară.',
    temeiPrincipal: 'Art. 1669 C. civ. · Art. 906 C. civ.',
    folosesteImobil: true,
    roluriDefault: ['Promitent-Vânzător', 'Promitent-Cumpărător'],
    timpEstimat: '4 min',
  },
  {
    id: 'procura-speciala',
    titlu: 'Procură specială / generală de administrare și reprezentare',
    titluScurt: 'Procură',
    categorie: 'Mandate și declarații',
    descriere: 'Mandat autentic pentru reprezentare în fața autorităților, băncilor, OCPI, ANAF sau la încheierea de acte juridice, cu înscriere în RNNEOS.',
    temeiPrincipal: 'Art. 2013–2038 C. civ. · Legea nr. 36/1995',
    folosesteImobil: false,
    roluriDefault: ['Mandant', 'Mandatar'],
    timpEstimat: '3 min',
  },
  {
    id: 'declaratie-propria-raspundere',
    titlu: 'Declarație notarială pe propria răspundere',
    titluScurt: 'Declarație',
    categorie: 'Mandate și declarații',
    descriere: 'Declarație autentică sub sancțiunea art. 326 Cod penal (fals în declarații), adaptabilă pentru acorduri, stare civilă, fiscalitate sau călătorie.',
    temeiPrincipal: 'Art. 326 Cod penal · Legea nr. 36/1995',
    folosesteImobil: false,
    roluriDefault: ['Declarant'],
    timpEstimat: '2 min',
  },
  {
    id: 'declaratie-succesiune',
    titlu: 'Declarație de acceptare / renunțare la succesiune',
    titluScurt: 'Opțiune succesorală',
    categorie: 'Succesiuni și familie',
    descriere: 'Declarație autentică de opțiune succesorală în termenul de 1 an de la deschiderea moștenirii, cu înscriere obligatorie în RNNOS.',
    temeiPrincipal: 'Art. 1103, 1108, 1120 C. civ.',
    folosesteImobil: false,
    roluriDefault: ['Declarant (Moștenitor)'],
    timpEstimat: '3 min',
  },
  {
    id: 'act-donatie',
    titlu: 'Contract de donație imobil',
    titluScurt: 'Donație imobil',
    categorie: 'Tranzacții imobiliare',
    descriere: 'Transfer cu titlu gratuit în formă autentică sub sancțiunea nulității absolute, cu evaluare pentru taxare și mențiune scutire art. 111 Cod Fiscal.',
    temeiPrincipal: 'Art. 985, 1011 C. civ. · Art. 111 alin. (2) Cod Fiscal',
    folosesteImobil: true,
    roluriDefault: ['Donator', 'Donatar'],
    timpEstimat: '4 min',
  },
  {
    id: 'conventie-matrimoniala',
    titlu: 'Convenție matrimonială (alegere / modificare regim)',
    titluScurt: 'Convenție matrimonială',
    categorie: 'Succesiuni și familie',
    descriere: 'Act autentic prin care viitorii soți sau soții aleg separația de bunuri ori comunitatea convențională, cu înscriere obligatorie în RNNRM.',
    temeiPrincipal: 'Art. 329–338 C. civ.',
    folosesteImobil: false,
    roluriDefault: ['Soț / Viitor soț', 'Soție / Viitoare soție'],
    timpEstimat: '4 min',
  },
];

export function getTemplateById(id: TemplateId): TemplateDefinition {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function createEmptyParty(rol: string, id?: string): Party {
  return {
    id: id ?? crypto.randomUUID(),
    rol,
    tipPersoana: 'fizica',
    numeComplet: '',
    cnp: '',
    serieCi: '',
    numarCi: '',
    emisDe: '',
    dataEmiterii: '',
    domiciliu: '',
    cetatenie: 'română',
    stareCivila: 'necăsătorit(ă)',
    cui: '',
    nrRegCom: '',
    reprezentantLegal: '',
  };
}

export function createDefaultForm(templateId: TemplateId, nrIncheiere = 101): ActFormState {
  const tpl = getTemplateById(templateId);
  const todayIso = new Date().toISOString().slice(0, 10);
  return {
    templateId,
    titluDosar: tpl.titlu,
    nrDosar: `${new Date().getFullYear()}/${String(nrIncheiere).padStart(3, '0')}`,
    dataActului: todayIso,
    nrIncheiere: String(nrIncheiere),
    parti: tpl.roluriDefault.map((rol) => createEmptyParty(rol)),
    imobil: {
      tipImobil: 'Apartament cu 2 camere și dependințe',
      adresa: '',
      localitate: 'București',
      judet: 'Sector 1',
      nrCadastral: '',
      nrCarteFunciara: '',
      uat: '',
      suprafataUtila: '',
      suprafataTeren: '',
      cotaParte: '1/1',
      titluDobandire: '',
      pret: '',
      moneda: 'EUR',
      avans: '',
      modalitatePlata: 'virament bancar în contul IBAN indicat de vânzător, confirmat prin ordin de plată',
      termenAutentificare: '',
      certificatEnergetic: '',
    },
    specific: {
      obiectMandat:
        'să mă reprezinte cu puteri depline în fața autorităților publice, OCPI, ANAF, instituțiilor bancare și notarilor publici pentru administrarea, obținerea actelor și semnarea documentelor necesare',
      durataMandat: '3 (trei) ani de la data autentificării, dacă nu va fi revocată anterior',
      obiectDeclaratie:
        'declar pe propria răspundere, cunoscând dispozițiile art. 326 din Codul penal privind falsul în declarații, că informațiile prezentate sunt reale și complete',
      numeDefunct: '',
      dataDeces: '',
      ultimulDomiciliuDefunct: '',
      optiuneSuccesorala: 'acceptare',
      gradRudenie: 'fiu / fiică',
      regimMatrimonial: 'separatia-de-bunuri',
      clauzeSuplimentare: '',
    },
  };
}

function fmtDateRo(iso: string): string {
  if (!iso) return '[data]';
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('ro-RO', { day: '2-digit', month: 'long', year: 'numeric' });
}

function val(v: string | undefined, placeholder: string): string {
  const trimmed = (v ?? '').trim();
  return trimmed || `[${placeholder}]`;
}

function describeParty(p: Party): string {
  if (p.tipPersoana === 'juridica') {
    return `${val(p.numeComplet, 'DENUMIRE SOCIETATE')}, persoană juridică română cu sediul în ${val(p.domiciliu, 'sediu social')}, înregistrată la Registrul Comerțului sub nr. ${val(p.nrRegCom, 'J__/____/____')}, având CUI ${val(p.cui, 'RO________')}, reprezentată legal prin ${val(p.reprezentantLegal, 'Nume reprezentant legal')}, în calitate de ${p.rol.toUpperCase()}`;
  }
  const ciPart =
    p.serieCi || p.numarCi
      ? `identificat(ă) prin C.I. seria ${val(p.serieCi, 'XX')} nr. ${val(p.numarCi, '000000')}${p.emisDe ? `, eliberată de ${p.emisDe}` : ''}${p.dataEmiterii ? ` la data de ${p.dataEmiterii}` : ''}`
      : 'identificat(ă) prin C.I. seria [XX] nr. [000000]';
  return `${val(p.numeComplet, 'NUME PRENUME')}, cetățean ${p.cetatenie || 'român'}, ${p.stareCivila || 'necăsătorit(ă)'}, domiciliat(ă) în ${val(p.domiciliu, 'adresa completă de domiciliu')}, ${ciPart}, având CNP ${val(p.cnp, '0000000000000')}, în calitate de ${p.rol.toUpperCase()}`;
}

export function renderNotarialDocument(
  form: ActFormState,
  office: OfficeSettings,
): RenderedDocument {
  const tpl = getTemplateById(form.templateId);
  const dataRo = fmtDateRo(form.dataActului);
  const antet = [
    'UNIUNEA NAȚIONALĂ A NOTARILOR PUBLICI DIN ROMÂNIA',
    office.cameraNotarilor.toUpperCase(),
    office.birouNotarial.toUpperCase(),
    `Sediul: ${office.sediu} · Licență de funcționare nr. ${office.licenta}`,
  ];

  const sectiuni: DocumentSection[] = [];
  const temeiuri: LegalCitation[] = [];

  // Părțile
  sectiuni.push({
    heading: 'I. PĂRȚILE CONTRACTANTE / SEMNATARE',
    paragraphs: [
      `Subsemnații, încheiem prezentul act astăzi, ${dataRo}, în condițiile legii:`,
      ...form.parti.map((p, idx) => `${idx + 1}. ${describeParty(p)}.`),
    ],
  });

  const im = form.imobil;
  const sp = form.specific;

  if (form.templateId === 'vanzare-imobil') {
    sectiuni.push({
      heading: 'II. OBIECTUL CONTRACTULUI',
      paragraphs: [
        `Subsemnatul(a) VÂNZĂTOR vând subsemnatului(ei) CUMPĂRĂTOR dreptul de proprietate asupra imobilului — ${val(im.tipImobil, 'tip imobil')}, situat în ${val(im.adresa, 'adresa imobilului')}, localitatea ${val(im.localitate, 'localitate')}, județul/sectorul ${val(im.judet, 'județ')}, înscris în Cartea Funciară nr. ${val(im.nrCarteFunciara, 'nr. CF')} a UAT ${val(im.uat || im.localitate, 'UAT')}, având număr cadastral ${val(im.nrCadastral, 'nr. cadastral')}, cu o suprafață utilă de ${val(im.suprafataUtila, 'mp')} mp${im.suprafataTeren ? ` și teren în suprafață de ${im.suprafataTeren} mp` : ''}, în cotă-parte de ${im.cotaParte || '1/1'}.`,
        `Imobilul a fost dobândit de către Vânzător în baza ${val(im.titluDobandire, 'act de dobândire / număr și dată')}.`,
      ],
    });
    sectiuni.push({
      heading: 'III. PREȚUL ȘI MODALITATEA DE PLATĂ',
      paragraphs: [
        `Prețul total convenit de părți pentru vânzarea imobilului descris la Capitolul II este de ${val(im.pret, 'sumă')} ${im.moneda}, achitat prin ${im.modalitatePlata}.`,
        `Părțile declară că au luat cunoștință de dispozițiile art. 1660 și art. 1665 din Codul civil privind caracterul serios și determinat al prețului, precum și de dispozițiile Legii nr. 129/2019 pentru prevenirea și combaterea spălării banilor, prețul declarat fiind cel real.`,
      ],
    });
    sectiuni.push({
      heading: 'IV. DECLARAȚII, GARANȚII ȘI TRANSMITEREA PROPRIETĂȚII',
      paragraphs: [
        `Vânzătorul declară pe propria răspundere că imobilul nu este grevat de sarcini, ipoteci, litigii sau servituți, conform Extrasului de Carte Funciară pentru autentificare eliberat de OCPI, și garantează contra evicțiunii și viciilor ascunse potrivit art. 1695 și art. 1707 C. civ.`,
        `Certificatul de performanță energetică: ${val(im.certificatEnergetic, 'nr. și clasă energetică conform Legii nr. 372/2005')}. Toate taxele, impozitele locale (atestare prin certificat de atestare fiscală DITL) și utilitățile sunt achitate la zi.`,
        `Transmiterea dreptului de proprietate operează de la data autentificării prezentului contract, iar notarul public va proceda din oficiu la înscrierea în Cartea Funciară conform art. 35 din Legea nr. 7/1996.`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil (Legea nr. 287/2009)', nota: 'Art. 1650–1762 privind contractul de vânzare și forma autentică ad validitatem (art. 1244).' },
      { act: 'Legea nr. 7/1996 (Cadastru)', nota: 'Art. 35 — obligația notarului public de a solicita din oficiu intabularea în Cartea Funciară.' },
      { act: 'Codul Fiscal (Legea nr. 227/2015)', nota: 'Art. 111 — impozitul pe venitul din transferul proprietăților imobiliare (1% / 3%).' },
      { act: 'Legea nr. 129/2019 (ONPCSB / AML)', nota: 'Cunoașterea clientelei și verificarea modalității de plată.' },
    );
  } else if (form.templateId === 'antecontract') {
    sectiuni.push({
      heading: 'II. OBIECTUL PROMISIUNII BILATERALE',
      paragraphs: [
        `Promitentul-Vânzător se obligă să vândă, iar Promitentul-Cumpărător se obligă să cumpere imobilul — ${val(im.tipImobil, 'tip imobil')}, situat în ${val(im.adresa, 'adresa')}, localitatea ${val(im.localitate, 'localitate')}, județul ${val(im.judet, 'județ')}, înscris în CF nr. ${val(im.nrCarteFunciara, 'nr. CF')} UAT ${val(im.uat || im.localitate, 'UAT')}, nr. cadastral ${val(im.nrCadastral, 'nr. cadastral')}, suprafață utilă ${val(im.suprafataUtila, 'mp')} mp.`,
      ],
    });
    sectiuni.push({
      heading: 'III. PREȚUL, AVANSUL ȘI TERMENUL DE AUTENTIFICARE',
      paragraphs: [
        `Prețul total stabilit de părți este de ${val(im.pret, 'sumă')} ${im.moneda}, din care suma de ${val(im.avans, 'avans')} ${im.moneda} reprezintă avans achitat prin ${im.modalitatePlata}, diferența urmând a fi achitată la data autentificării contractului final.`,
        `Părțile convin să încheie contractul de vânzare în formă autentică până cel târziu la data de ${im.termenAutentificare ? fmtDateRo(im.termenAutentificare) : '[termen autentificare]'}.`,
        `În caz de refuz nejustificat al uneia dintre părți, cealaltă parte poate solicita pronunțarea unei hotărâri care să țină loc de contract (art. 1669 C. civ.) sau rezoluțiunea cu daune-interese. Promisiunea poate fi notată în Cartea Funciară conform art. 906 C. civ.`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil', nota: 'Art. 1669 (promisiunea de vânzare) și art. 906 (notarea antecontractului în cartea funciară).' },
      { act: 'Legea nr. 36/1995', nota: 'Autentificarea actelor juridice notariale.' },
    );
  } else if (form.templateId === 'procura-speciala') {
    sectiuni.push({
      heading: 'II. OBIECTUL ȘI LIMITELE MANDATULUI',
      paragraphs: [
        `Subsemnatul(a) MANDANT împuternicesc prin prezenta pe MANDATAR ${val(sp.obiectMandat, 'descrierea operațiunilor pentru care se acordă procura')}.`,
        `În îndeplinirea prezentului mandat, Mandatarul va putea formula cereri, depune și ridica acte, face declarații în numele meu și semna oriunde va fi necesar, semnătura sa fiindu-mi deplin opozabilă în limitele mandatului.`,
      ],
    });
    sectiuni.push({
      heading: 'III. DURATA ȘI ÎNSCRIEREA ÎN RNNEOS',
      paragraphs: [
        `Prezenta procură este valabilă pe o durată de ${val(sp.durataMandat, 'durata mandatului')}, este netransmisibilă (cu excepția substituirii expres autorizate) și poate fi revocată oricând prin act autentic, cu înscrierea revocării în Registrul Național Notarial de Evidență a Procurilor și Revocărilor acestora (RNNEPR).`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil', nota: 'Art. 2013–2038 privind contractul de mandat și forma autentică a procurii.' },
      { act: 'Legea nr. 36/1995', nota: 'Obligația înregistrării procurilor și revocărilor în registrele naționale UNNPR.' },
    );
  } else if (form.templateId === 'declaratie-propria-raspundere') {
    sectiuni.push({
      heading: 'II. CONȚINUTUL DECLARAȚIEI',
      paragraphs: [
        `Subsemnatul(a) DECLARANT, cunoscând prevederile art. 326 din Codul penal privind infracțiunea de fals în declarații, declar pe propria răspundere următoarele:`,
        val(sp.obiectDeclaratie, 'textul exact al declarației notariale'),
        `Dau prezenta declarație fiindu-mi necesară în fața autorităților și instituțiilor competente, nesilit(ă) de nimeni și în deplină cunoștință de cauză.`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Penal', nota: 'Art. 326 — falsul în declarații.' },
      { act: 'Legea nr. 36/1995', nota: 'Autentificarea declarațiilor pe propria răspundere.' },
    );
  } else if (form.templateId === 'declaratie-succesiune') {
    const esteAcceptare = sp.optiuneSuccesorala === 'acceptare';
    sectiuni.push({
      heading: `II. OPȚIUNEA SUCCESORALĂ (${esteAcceptare ? 'ACCEPTARE PURĂ ȘI SIMPLĂ' : 'RENUNȚARE EXPRESĂ'})`,
      paragraphs: [
        `Subsemnatul(a) DECLARANT, în calitate de ${val(sp.gradRudenie, 'grad de rudenie / calitate succesorală')} al defunctului(ei) ${val(sp.numeDefunct, 'Nume Prenume Defunct')}, decedat(ă) la data de ${sp.dataDeces ? fmtDateRo(sp.dataDeces) : '[data decesului]'}, cu ultimul domiciliu în ${val(sp.ultimulDomiciliuDefunct, 'ultimul domiciliu al defunctului')}, declar în mod expres și neechivoc că ${esteAcceptare ? 'ACCEPT PUR ȘI SIMPLU moștenirea rămasă de pe urma defunctului(ei), în temeiul art. 1108 din Codul civil' : 'RENUNȚ EXPRES la moștenirea rămasă de pe urma defunctului(ei), în temeiul art. 1120 din Codul civil, înțelegând că sunt considerat(ă) că nu am fost niciodată moștenitor'}.`,
        `Prezenta declarație se va înscrie, pe cheltuiala declarantului, în Registrul Național Notarial de Evidență a Opțiunilor Succesorale (RNNEOS) ținut în format electronic de UNNPR.`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil', nota: 'Art. 1103 (termen de 1 an), art. 1108 (acceptarea moștenirii), art. 1120 (forma autentică a renunțării).' },
      { act: 'Legea nr. 36/1995', nota: 'Înscrierea obligatorie în RNNEOS.' },
    );
  } else if (form.templateId === 'act-donatie') {
    sectiuni.push({
      heading: 'II. OBIECTUL DONAȚIEI',
      paragraphs: [
        `Subsemnatul(a) DONATOR donez cu titlu gratuit și irevocabil subsemnatului(ei) DONATAR dreptul de proprietate asupra imobilului — ${val(im.tipImobil, 'tip imobil')}, situat în ${val(im.adresa, 'adresa')}, localitatea ${val(im.localitate, 'localitate')}, județul ${val(im.judet, 'județ')}, înscris în CF nr. ${val(im.nrCarteFunciara, 'nr. CF')} UAT ${val(im.uat || im.localitate, 'UAT')}, nr. cadastral ${val(im.nrCadastral, 'nr. cadastral')}, suprafață utilă ${val(im.suprafataUtila, 'mp')} mp.`,
        `Subsemnatul(a) DONATAR accept cu recunoștință prezenta donație, în deplină cunoștință de situația juridică și faptică a imobilului.`,
      ],
    });
    sectiuni.push({
      heading: 'III. EVALUARE ȘI REGIM FISCAL',
      paragraphs: [
        `În vederea stabilirii taxelor notariale și de publicitate imobiliară, părțile evaluează imobilul la suma de ${val(im.pret, 'valoare evaluată')} ${im.moneda}, conform valorii minime din studiul de piață al Camerei Notarilor Publici.`,
        `Părțile declară că au luat cunoștință de dispozițiile art. 1011 C. civ. (forma autentică sub sancțiunea nulității absolute), art. 1020–1023 C. civ. (cauzele de revocare) și art. 111 alin. (2) lit. b) Cod Fiscal privind regimul de impozitare al donațiilor între rude până la gradul al III-lea inclusiv.`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil', nota: 'Art. 985, art. 1011 (forma autentică ad validitatem) și art. 1020–1023.' },
      { act: 'Codul Fiscal', nota: 'Art. 111 alin. (2) lit. b) — scutire de impozit pentru donații între rude și afini până la gradul III.' },
    );
  } else if (form.templateId === 'conventie-matrimoniala') {
    const esteSeparatie = sp.regimMatrimonial === 'separatia-de-bunuri';
    sectiuni.push({
      heading: 'II. ALEGEREA REGIMULUI MATRIMONIAL',
      paragraphs: [
        `Părțile convin de comun acord să adopte regimul matrimonial al ${esteSeparatie ? 'SEPARAȚIEI DE BUNURI, în condițiile art. 360–365 din Codul civil' : 'COMUNITĂȚII CONVENȚIONALE, în condițiile art. 366–368 din Codul civil'}.`,
        esteSeparatie
          ? `Potrivit acestui regim, fiecare dintre soți este proprietar exclusiv în privința bunurilor dobândite înainte de încheierea căsătoriei, precum și a celor pe care le dobândește în nume propriu după această dată. Niciunul dintre soți nu poate fi ținut de obligațiile născute din acte săvârșite de celălalt soț, cu excepția celor pentru acoperirea cheltuielilor obișnuite ale căsătoriei.`
          : `Părțile stabilesc derogări convenționale de la comunitatea legală în limitele imperative ale art. 367 din Codul civil, cu respectarea egalității dintre soți.`,
        `Notarul public va comunica un exemplar al prezentei convenții către Registrul Național Notarial al Regimurilor Matrimoniale (RNNRM) și serviciului de stare civilă competent, pentru opozabilitate față de terți (art. 334 C. civ.).`,
      ],
    });
    temeiuri.push(
      { act: 'Codul Civil', nota: 'Art. 329–338 (convenția matrimonială și publicitatea în RNNRM), art. 360–368.' },
      { act: 'Legea nr. 36/1995', nota: 'Înscrierea în Registrul Național Notarial al Regimurilor Matrimoniale (RNNRM).' },
    );
  }

  // Clauze suplimentare
  if (sp.clauzeSuplimentare.trim()) {
    sectiuni.push({
      heading: 'CLAUZE SUPLIMENTARE ȘI MENȚIUNI SPECIALE',
      paragraphs: sp.clauzeSuplimentare
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
    });
  }

  // Clauză finală standard de redactare
  sectiuni.push({
    heading: 'DISPOZIȚII FINALE',
    paragraphs: [
      `Tehnoredactat și autentificat la ${office.birouNotarial}, cu sediul în ${office.sediu}, astăzi, ${dataRo}, într-un exemplar original care rămâne în arhiva biroului notarial și duplicate eliberate părților, având aceeași forță probantă ca originalul.`,
    ],
  });

  const semnaturi = form.parti.map((p) => ({
    rol: p.rol,
    nume: p.numeComplet.trim() || '[Semnătură parte]',
  }));

  const incheiere = [
    `ÎNCHEIERE DE AUTENTIFICARE NR. ${val(form.nrIncheiere, '___')}`,
    `Anul ${new Date(`${form.dataActului || new Date().toISOString().slice(0, 10)}T12:00:00`).getFullYear()}, luna ${new Date(`${form.dataActului || new Date().toISOString().slice(0, 10)}T12:00:00`).toLocaleDateString('ro-RO', { month: 'long' })}, ziua ${new Date(`${form.dataActului || new Date().toISOString().slice(0, 10)}T12:00:00`).getDate()}`,
    `În fața mea, ${office.numeNotar}, notar public, la sediul biroului s-au prezentat părțile identificate conform actelor de identitate menționate în cuprinsul prezentului înscris, care, după ce au citit actul, au declarat că i-au înțeles conținutul, că cele cuprinse în act reprezintă voința lor, au consimțit la autentificarea prezentului înscris și au semnat unicul exemplar.`,
    `În temeiul art. 12 lit. b) din Legea notarilor publici și a activității notariale nr. 36/1995, republicată, cu modificările ulterioare, SE DECLARĂ AUTENTIC PREZENTUL ÎNSCRIS.`,
    `NOTAR PUBLIC: ${office.numeNotar}   ·   L.S. / Semnătură`,
  ];

  return {
    antet,
    titlu: tpl.titlu.toUpperCase(),
    subtitlu: `Dosar nr. ${val(form.nrDosar, '___')} · Data: ${dataRo}`,
    sectiuni,
    semnaturi,
    incheiere,
    temeiuri,
  };
}
