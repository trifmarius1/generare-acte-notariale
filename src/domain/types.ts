export type TemplateId =
  | 'vanzare-imobil'
  | 'antecontract'
  | 'procura-speciala'
  | 'declaratie-propria-raspundere'
  | 'declaratie-succesiune'
  | 'act-donatie'
  | 'conventie-matrimoniala';

export type TemplateCategory =
  | 'Tranzacții imobiliare'
  | 'Mandate și declarații'
  | 'Succesiuni și familie';

export interface OfficeSettings {
  id: string;
  numeNotar: string;
  birouNotarial: string;
  cameraNotarilor: string;
  sediu: string;
  licenta: string;
  cui: string;
  telefon: string;
  email: string;
  nrIncheiereCurent: number;
  tvaPlatitor: boolean;
}

export type PersonType = 'fizica' | 'juridica';

export interface Party {
  id: string;
  rol: string;
  tipPersoana: PersonType;
  numeComplet: string;
  cnp: string;
  serieCi: string;
  numarCi: string;
  emisDe: string;
  dataEmiterii: string;
  domiciliu: string;
  cetatenie: string;
  stareCivila: string;
  // Persoană juridică
  cui: string;
  nrRegCom: string;
  reprezentantLegal: string;
}

export interface PropertyDetails {
  tipImobil: string;
  adresa: string;
  localitate: string;
  judet: string;
  nrCadastral: string;
  nrCarteFunciara: string;
  uat: string;
  suprafataUtila: string;
  suprafataTeren: string;
  cotaParte: string;
  titluDobandire: string;
  pret: string;
  moneda: 'EUR' | 'RON';
  avans: string;
  modalitatePlata: string;
  termenAutentificare: string;
  certificatEnergetic: string;
}

export interface ActSpecificFields {
  obiectMandat: string;
  durataMandat: string;
  obiectDeclaratie: string;
  numeDefunct: string;
  dataDeces: string;
  ultimulDomiciliuDefunct: string;
  optiuneSuccesorala: 'acceptare' | 'renuntare';
  gradRudenie: string;
  regimMatrimonial: 'separatia-de-bunuri' | 'comunitatea-conventionala';
  clauzeSuplimentare: string;
}

export interface ActFormState {
  templateId: TemplateId;
  titluDosar: string;
  nrDosar: string;
  dataActului: string;
  nrIncheiere: string;
  parti: Party[];
  imobil: PropertyDetails;
  specific: ActSpecificFields;
}

export interface TemplateDefinition {
  id: TemplateId;
  titlu: string;
  titluScurt: string;
  categorie: TemplateCategory;
  descriere: string;
  temeiPrincipal: string;
  folosesteImobil: boolean;
  roluriDefault: string[];
  timpEstimat: string;
}

export interface DocumentSection {
  heading?: string;
  paragraphs: string[];
}

export interface LegalCitation {
  act: string;
  nota: string;
}

export interface RenderedDocument {
  antet: string[];
  titlu: string;
  subtitlu: string;
  sectiuni: DocumentSection[];
  semnaturi: { rol: string; nume: string }[];
  incheiere: string[];
  temeiuri: LegalCitation[];
}

export interface DraftRecord {
  id: string;
  titlu: string;
  templateId: TemplateId;
  updatedAt: string;
  createdAt: string;
  form: ActFormState;
}

export interface ClientRecord {
  id: string;
  tipPersoana: PersonType;
  numeComplet: string;
  cnp: string;
  serieCi: string;
  numarCi: string;
  emisDe: string;
  dataEmiterii: string;
  domiciliu: string;
  cetatenie: string;
  stareCivila: string;
  cui: string;
  nrRegCom: string;
  reprezentantLegal: string;
  notite: string;
  updatedAt: string;
}

export type LegislationCategory =
  | 'Codul Civil'
  | 'Legea 36/1995 & UNNPR'
  | 'Cadastru & ANCPI'
  | 'Codul Fiscal'
  | 'ONPCSB & AML'
  | 'Tarife & Onorarii';

export type LegislationStatus = 'În vigoare' | 'Actualizat recent' | 'Atenție practică';

export interface LegislationSource {
  label: string;
  url: string;
}

export interface LegislationItem {
  id: string;
  titlu: string;
  actNormativ: string;
  categorie: LegislationCategory;
  dataVigoare: string;
  ultimaVerificare: string;
  status: LegislationStatus;
  rezumatPractica: string;
  impactZilnic: string[];
  surse: LegislationSource[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  obligatoriu: boolean;
  nota?: string;
}

export interface ChecklistGroup {
  id: string;
  titlu: string;
  descriere: string;
  items: ChecklistItem[];
}
