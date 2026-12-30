import type { ActFormState, TemplateDefinition } from '@/domain/types';
import { parseCnp, validateCi } from './cnp';
import { validateCui } from './cui';

export type EditorStep = 'general' | 'parti' | 'obiect' | 'clauze';

export interface RequiredField {
  /** id-ul elementului din formular, folosit pentru salt direct */
  id: string;
  label: string;
  step: EditorStep;
  filled: boolean;
  /** problemă de conținut (ex: CNP greșit) chiar dacă este completat */
  problem?: string;
}

export interface Completeness {
  total: number;
  done: number;
  percent: number;
  missing: RequiredField[];
  problems: RequiredField[];
}

const filled = (v: string | undefined) => Boolean((v ?? '').trim());

export function listRequiredFields(form: ActFormState, tpl: TemplateDefinition): RequiredField[] {
  const fields: RequiredField[] = [];

  fields.push({
    id: 'camp-dataActului',
    label: 'Data autentificării',
    step: 'general',
    filled: filled(form.dataActului),
  });
  fields.push({
    id: 'camp-nrIncheiere',
    label: 'Nr. încheiere de autentificare',
    step: 'general',
    filled: filled(form.nrIncheiere),
  });

  form.parti.forEach((p, idx) => {
    const who = `Partea ${idx + 1} (${p.rol || 'fără rol'})`;
    fields.push({
      id: `camp-${p.id}-nume`,
      label: `${who}: ${p.tipPersoana === 'juridica' ? 'denumirea societății' : 'nume și prenume'}`,
      step: 'parti',
      filled: filled(p.numeComplet),
    });
    if (p.tipPersoana === 'juridica') {
      const cui = validateCui(p.cui);
      fields.push({
        id: `camp-${p.id}-cui`,
        label: `${who}: CUI`,
        step: 'parti',
        filled: filled(p.cui),
        problem: !cui.empty && !cui.valid ? 'CUI incorect' : undefined,
      });
      fields.push({
        id: `camp-${p.id}-reprezentant`,
        label: `${who}: reprezentant legal`,
        step: 'parti',
        filled: filled(p.reprezentantLegal),
      });
      fields.push({
        id: `camp-${p.id}-domiciliu`,
        label: `${who}: sediu social`,
        step: 'parti',
        filled: filled(p.domiciliu),
      });
    } else {
      const cnp = parseCnp(p.cnp);
      fields.push({
        id: `camp-${p.id}-cnp`,
        label: `${who}: CNP`,
        step: 'parti',
        filled: filled(p.cnp),
        problem: !cnp.empty && !cnp.valid ? 'CNP incorect' : undefined,
      });
      const ci = validateCi(p.serieCi, p.numarCi);
      fields.push({
        id: `camp-${p.id}-ci`,
        label: `${who}: serie și număr C.I.`,
        step: 'parti',
        filled: filled(p.serieCi) && filled(p.numarCi),
        problem: !ci.valid ? 'serie sau număr C.I. incomplet' : undefined,
      });
      fields.push({
        id: `camp-${p.id}-domiciliu`,
        label: `${who}: domiciliu`,
        step: 'parti',
        filled: filled(p.domiciliu),
      });
    }
  });

  if (tpl.folosesteImobil) {
    fields.push({
      id: 'camp-imobil-adresa',
      label: 'Adresa imobilului',
      step: 'obiect',
      filled: filled(form.imobil.adresa),
    });
    fields.push({
      id: 'camp-imobil-cf',
      label: 'Nr. Carte Funciară',
      step: 'obiect',
      filled: filled(form.imobil.nrCarteFunciara),
    });
    fields.push({
      id: 'camp-imobil-cad',
      label: 'Nr. cadastral',
      step: 'obiect',
      filled: filled(form.imobil.nrCadastral),
    });
    fields.push({
      id: 'camp-imobil-pret',
      label: form.templateId === 'act-donatie' ? 'Valoarea evaluată' : 'Prețul',
      step: 'obiect',
      filled: filled(form.imobil.pret),
    });
    if (form.templateId === 'antecontract') {
      fields.push({
        id: 'camp-imobil-termen',
        label: 'Termenul autentificării finale',
        step: 'obiect',
        filled: filled(form.imobil.termenAutentificare),
      });
    }
  } else if (form.templateId === 'procura-speciala') {
    fields.push({
      id: 'camp-obiect-mandat',
      label: 'Obiectul și puterile mandatului',
      step: 'obiect',
      filled: filled(form.specific.obiectMandat),
    });
  } else if (form.templateId === 'declaratie-propria-raspundere') {
    fields.push({
      id: 'camp-obiect-declaratie',
      label: 'Textul declarației',
      step: 'obiect',
      filled: filled(form.specific.obiectDeclaratie),
    });
  } else if (form.templateId === 'declaratie-succesiune') {
    fields.push({
      id: 'camp-defunct-nume',
      label: 'Numele defunctului',
      step: 'obiect',
      filled: filled(form.specific.numeDefunct),
    });
    fields.push({
      id: 'camp-defunct-data',
      label: 'Data decesului',
      step: 'obiect',
      filled: filled(form.specific.dataDeces),
    });
  }

  return fields;
}

export function computeCompleteness(form: ActFormState, tpl: TemplateDefinition): Completeness {
  const fields = listRequiredFields(form, tpl);
  const missing = fields.filter((f) => !f.filled);
  const problems = fields.filter((f) => f.filled && f.problem);
  const done = fields.length - missing.length;
  return {
    total: fields.length,
    done,
    percent: fields.length === 0 ? 100 : Math.round((done / fields.length) * 100),
    missing,
    problems,
  };
}
