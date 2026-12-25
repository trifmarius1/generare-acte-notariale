import type { LegislationItem } from '@/domain/types';

export const DEFAULT_LEGISLATION: LegislationItem[] = [
  {
    "id": "cod-fiscal-art-111",
    "titlu": "Impozitul pe transferul proprietăților imobiliare (1% / 3%) și cota TVA 21%",
    "actNormativ": "Legea nr. 227/2015 (Codul Fiscal), art. 111 & pachetul fiscal TVA 2025–2026",
    "categorie": "Codul Fiscal",
    "dataVigoare": "01.08.2025",
    "ultimaVerificare": "Decembrie 2026",
    "status": "Actualizat recent",
    "rezumatPractica": "Impozitul pe venitul din transferul proprietăților imobiliare din patrimoniul personal rămâne 3% pentru dețineri ≤ 3 ani și 1% pentru dețineri > 3 ani, fără plafon neimpozabil. Pentru birourile notariale plătitoare de TVA, cota standard aplicată onorariului este de 21%. Declarația informativă D208 se depune semestrial la ANAF.",
    "impactZilnic": [
      "Verificați data dobândirii din titlul anterior pentru încadrarea corectă în cota de 1% vs. 3%.",
      "Comparați prețul declarat cu valoarea minimă din studiul de piață al Camerei Notarilor Publici — impozitul nu se calculează sub grilă.",
      "Rețineți și virați impozitul până la data de 25 a lunii următoare autentificării actului.",
      "Verificați scutirile art. 111 alin. (2) (donații între rude/afini până la gradul III, reconstituiri, prima dare în plată)."
    ],
    "surse": [
      {
        "label": "Codul Fiscal — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/171282"
      },
      {
        "label": "Portal ANAF — Declarația 208",
        "url": "https://www.anaf.ro/"
      }
    ]
  },
  {
    "id": "omj-177-2024-onorarii",
    "titlu": "Normele privind tarifele de onorarii minimale pentru serviciile notariale",
    "actNormativ": "OMJ nr. 177/C/2024 (M. Of. nr. 70/2024), completat prin OMJ nr. 2864/C/2024",
    "categorie": "Tarife & Onorarii",
    "dataVigoare": "13.01.2025",
    "ultimaVerificare": "Decembrie 2026",
    "status": "În vigoare",
    "rezumatPractica": "Stabilește pragurile minimale ale onorariilor notariale pe tranșe valorice pentru transferuri imobiliare, succesiuni, ipoteci, autentificări de procuri și declarații, precum și reducerile/scutirile legale (ex. Programul Noua Casă, moștenitori minori).",
    "impactZilnic": [
      "Calculați onorariul minimal pe baza valorii maxime dintre prețul declarat și grila notarială.",
      "Menționați distinct în încheierea de autentificare onorariul perceput, TVA (dacă este cazul) și tariful OCPI.",
      "Aplicați reducerile obligatorii pentru categoriile prevăzute în anexele OMJ nr. 177/C/2024."
    ],
    "surse": [
      {
        "label": "OMJ nr. 177/C/2024 — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/278580"
      },
      {
        "label": "UNNPR — Informații onorarii",
        "url": "https://www.uniuneanotarilor.ro/"
      }
    ]
  },
  {
    "id": "onpcsb-aml-129-2019",
    "titlu": "Obligațiile notarilor publici privind prevenirea spălării banilor (KYC, PEP, raportări)",
    "actNormativ": "Legea nr. 129/2019 & Normele sectoriale UNNPR — ONPCSB",
    "categorie": "ONPCSB & AML",
    "dataVigoare": "21.07.2019",
    "ultimaVerificare": "Decembrie 2026",
    "status": "Atenție practică",
    "rezumatPractica": "Notarii publici sunt entități raportoare cu obligații stricte de cunoaștere a clientelei (KYC), identificare a beneficiarului real pentru persoane juridice, verificare a statutului PEP (persoană expusă public) și raportare către ONPCSB a tranzacțiilor suspecte sau a operațiunilor în numerar de cel puțin 10.000 EUR (echivalent lei).",
    "impactZilnic": [
      "Solicitați și păstrați la dosar declarația privind beneficiarul real și calitatea de PEP pentru operațiunile imobiliare și societare.",
      "Verificați trasabilitatea sumelor plătite (ordine de plată, extrase bancare) și respectarea plafoanelor de plăți în numerar.",
      "Transmiteți raportările în portalul ONPCSB în termenul legal de 3 zile lucrătoare pentru tranzacțiile în numerar ≥ 10.000 EUR.",
      "Arhivați documentele KYC timp de 5 ani de la încetarea relației de afaceri sau de la data tranzacției ocazionale."
    ],
    "surse": [
      {
        "label": "Legea nr. 129/2019 — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/216158"
      },
      {
        "label": "ONPCSB — Portal oficial",
        "url": "https://www.onpcsb.ro/"
      }
    ]
  },
  {
    "id": "legea-36-1995-registre",
    "titlu": "Legea notarilor publici nr. 36/1995 și verificările în Registrele Naționale UNNPR",
    "actNormativ": "Legea nr. 36/1995 (republicată) & Regulamentul de aplicare",
    "categorie": "Legea 36/1995 & UNNPR",
    "dataVigoare": "16.03.2018",
    "ultimaVerificare": "Decembrie 2026",
    "status": "În vigoare",
    "rezumatPractica": "Reglementează competența notarului public, procedura autentificării, arhivarea electronică și obligativitatea interogării/înscrierii în registrele naționale gestionate de CNARNN-Infonot: RNNEOS, RNNEL, RNNEC, RNNS, RNNRM și RNNEPR.",
    "impactZilnic": [
      "Interogați RNNEPR înainte de autentificarea unui act încheiat prin mandatar pentru a verifica inexistența revocării procurii.",
      "Verificați RNNRM la transferurile imobiliare ale persoanelor căsătorite pentru confirmarea regimului matrimonial.",
      "La dezbaterea succesiunii, obțineți obligatoriu certificatele de verificare din RNNEOS, RNNEL, RNNEC și RNNRM.",
      "Asigurați-vă că încheierea de autentificare conține toate mențiunile obligatorii sub sancțiunea nulității (art. 84–97)."
    ],
    "surse": [
      {
        "label": "Legea nr. 36/1995 — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/199012"
      },
      {
        "label": "UNNPR — Registre Naționale",
        "url": "https://www.uniuneanotarilor.ro/"
      }
    ]
  },
  {
    "id": "legea-7-1996-ancpi",
    "titlu": "Publicitatea imobiliară, Extrasul CF pentru autentificare și fluxul eTerra / ANCPI",
    "actNormativ": "Legea nr. 7/1996 (republicată) & Ordinul ANCPI nr. 600/2023 (Regulamentul de recepție)",
    "categorie": "Cadastru & ANCPI",
    "dataVigoare": "06.03.2023",
    "ultimaVerificare": "Decembrie 2026",
    "status": "În vigoare",
    "rezumatPractica": "Autentificarea actelor translative sau constitutive de drepturi reale imobiliare impune obținerea prealabilă a Extrasului de Carte Funciară pentru autentificare (valabil 10 zile lucrătoare, cu efect de blocare a cărții funciare). Notarul solicită intabularea din oficiu prin fluxul electronic eTerra.",
    "impactZilnic": [
      "Solicitați extrasul CF pentru autentificare (40 lei tarif normal / 200 lei urgență) și verificați sarcinile din Partea a III-a.",
      "Nu autentificați actul după expirarea termenului de 10 zile lucrătoare al extrasului de autentificare.",
      "Încărcați cererea de intabulare în eTerra în aceeași zi sau cel târziu în următoarea zi lucrătoare de la autentificare.",
      "Calculați corect tariful OCPI (0,15% PF / 0,5% PJ, minim 60 lei) și verificați scutirile speciale."
    ],
    "surse": [
      {
        "label": "Legea nr. 7/1996 — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/176075"
      },
      {
        "label": "ANCPI — Portal oficial & eTerra",
        "url": "https://www.ancpi.ro/"
      }
    ]
  },
  {
    "id": "cod-civil-forma-autentica",
    "titlu": "Forma autentică ad validitatem, promisiunile de vânzare și opțiunea succesorală",
    "actNormativ": "Codul Civil (Legea nr. 287/2009) — art. 1244, art. 1669, art. 1103–1120",
    "categorie": "Codul Civil",
    "dataVigoare": "01.10.2011",
    "ultimaVerificare": "Decembrie 2026",
    "status": "În vigoare",
    "rezumatPractica": "Convențiile care strămută sau constituie drepturi reale ce urmează a fi înscrise în cartea funciară trebuie încheiate în formă autentică sub sancțiunea nulității absolute. Termenul de opțiune succesorală este de 1 an de la data deschiderii moștenirii, iar renunțarea se face exclusiv în formă autentică.",
    "impactZilnic": [
      "Verificați capacitatea de exercițiu și consimțământul expres al ambilor soți (art. 346 C. civ.) la înstrăinarea bunurilor comune sau a locuinței familiei (art. 322 C. civ.).",
      "La antecontracte, informați părțile despre posibilitatea notării în CF (art. 906 C. civ.) și termenul de 6 luni pentru acțiunea în instanță (art. 1669 alin. 2).",
      "Verificați termenul de 1 an de la deces la declarațiile de acceptare/renunțare la succesiune."
    ],
    "surse": [
      {
        "label": "Codul Civil — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/175630"
      }
    ]
  },
  {
    "id": "certificat-energetic-372-2005",
    "titlu": "Certificatul de performanță energetică (CPE) obligatoriu la vânzare și închiriere",
    "actNormativ": "Legea nr. 372/2005 privind performanța energetică a clădirilor (republicată)",
    "categorie": "Cadastru & ANCPI",
    "dataVigoare": "20.07.2020",
    "ultimaVerificare": "Decembrie 2026",
    "status": "Atenție practică",
    "rezumatPractica": "Pentru clădirile sau unitățile de clădire care se vând, proprietarul este obligat să pună la dispoziția cumpărătorului certificatul de performanță energetică anterior încheierii contractului, iar numărul și clasa energetică se menționează expres în actul autentic (sancțiunea: nulitatea relativă conform art. 23).",
    "impactZilnic": [
      "Verificați valabilitatea de 10 ani a certificatului energetic prezentat de vânzător.",
      "Consemnați în contract numărul de înregistrare, data emiterii, clasa energetică și predarea originalului către cumpărător."
    ],
    "surse": [
      {
        "label": "Legea nr. 372/2005 — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/230607"
      }
    ]
  },
  {
    "id": "certificat-fiscal-ditl",
    "titlu": "Certificatul de atestare fiscală (DITL) și verificarea datoriilor locale la înstrăinare",
    "actNormativ": "Legea nr. 207/2015 (Codul de procedură fiscală), art. 159 alin. (5)",
    "categorie": "Codul Fiscal",
    "dataVigoare": "01.01.2016",
    "ultimaVerificare": "Decembrie 2026",
    "status": "Atenție practică",
    "rezumatPractica": "Pentru înstrăinarea dreptului de proprietate asupra clădirilor, terenurilor și mijloacelor de transport, proprietarii trebuie să prezinte certificate de atestare fiscală prin care se atestă achitarea tuturor obligațiilor de plată datorate bugetului local al UAT unde este înregistrat bunul. Actele încheiate cu încălcarea acestei obligații sunt nule de drept.",
    "impactZilnic": [
      "Verificați ca certificatul fiscal DITL să fie în termenul de valabilitate de 30 de zile de la emitere.",
      "Asigurați-vă că figurează mențiunea „fără datorii” pentru toate bunurile deținute de înstrăinător la acel UAT.",
      "Solicitați adeverința de la Asociația de Proprietari (cu viza președintelui și administratorului) în cazul apartamentelor."
    ],
    "surse": [
      {
        "label": "Codul de procedură fiscală — legislatie.just.ro",
        "url": "https://legislatie.just.ro/Public/DetaliiDocument/170058"
      }
    ]
  }
];

export async function loadLegislationFeed(): Promise<{ items: LegislationItem[]; source: 'live-json' | 'fallback' }> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/legislatie.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const parsed = (await res.json()) as LegislationItem[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return { items: parsed, source: 'live-json' };
    }
  } catch {
    // Fallback offline / local
  }
  return { items: DEFAULT_LEGISLATION, source: 'fallback' };
}
