import type { ActFormState, TemplateId } from '@/domain/types';

/**
 * Ciorne salvate automat în browser (localStorage), ca reîmprospătarea paginii
 * să nu piardă un act început. Totul rămâne pe calculatorul notarului.
 */
export const AUTOSAVE_KEY = 'notariat-digital-ciorna-curenta';
export const RECENT_KEY = 'notariat-digital-ciorne-recente';
export const MAX_RECENT = 8;

export interface AutosaveRecord {
  draftId: string;
  titlu: string;
  templateId: TemplateId;
  savedAt: string;
  form: ActFormState;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function storage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is AutosaveRecord {
  if (!value || typeof value !== 'object') return false;
  const r = value as Partial<AutosaveRecord>;
  return (
    typeof r.draftId === 'string' &&
    typeof r.savedAt === 'string' &&
    Boolean(r.form) &&
    typeof r.form === 'object' &&
    Array.isArray((r.form as ActFormState).parti)
  );
}

function readJson(store: StorageLike, key: string): unknown {
  try {
    const raw = store.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadAutosave(store: StorageLike | null = storage()): AutosaveRecord | null {
  if (!store) return null;
  const parsed = readJson(store, AUTOSAVE_KEY);
  return isRecord(parsed) ? parsed : null;
}

export function listRecentDrafts(store: StorageLike | null = storage()): AutosaveRecord[] {
  if (!store) return [];
  const parsed = readJson(store, RECENT_KEY);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter(isRecord)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt))
    .slice(0, MAX_RECENT);
}

export function saveAutosave(record: AutosaveRecord, store: StorageLike | null = storage()): void {
  if (!store) return;
  try {
    store.setItem(AUTOSAVE_KEY, JSON.stringify(record));
    const others = listRecentDrafts(store).filter((r) => r.draftId !== record.draftId);
    const next = [record, ...others].slice(0, MAX_RECENT);
    store.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Spațiu indisponibil: ciorna rămâne doar în memorie.
  }
}

export function clearAutosave(store: StorageLike | null = storage()): void {
  if (!store) return;
  try {
    store.removeItem(AUTOSAVE_KEY);
  } catch {
    // ignorat
  }
}

export function deleteRecentDraft(draftId: string, store: StorageLike | null = storage()): AutosaveRecord[] {
  if (!store) return [];
  const next = listRecentDrafts(store).filter((r) => r.draftId !== draftId);
  try {
    store.setItem(RECENT_KEY, JSON.stringify(next));
    const current = loadAutosave(store);
    if (current?.draftId === draftId) store.removeItem(AUTOSAVE_KEY);
  } catch {
    // ignorat
  }
  return next;
}

/** Compară conținutul a două formulare ignorând identificatorii interni ai părților. */
export function formSignature(form: ActFormState): string {
  return JSON.stringify({
    ...form,
    parti: form.parti.map(({ id: _id, ...rest }) => rest),
  });
}

export function formatSavedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ro-RO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
