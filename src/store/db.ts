import Dexie, { type Table } from 'dexie';
import type { ClientRecord, DraftRecord, OfficeSettings } from '@/domain/types';

export const DEFAULT_OFFICE_SETTINGS: OfficeSettings = {
  id: 'default',
  numeNotar: 'Popescu Andrei-Mihai',
  birouNotarial: 'Birou Individual Notarial „Popescu Andrei-Mihai”',
  cameraNotarilor: 'Camera Notarilor Publici București',
  sediu: 'Mun. București, Sector 1, Bd. Aviatorilor nr. 24, parter',
  licenta: '1428/3115/2018',
  cui: 'RO38492011',
  telefon: '021 312 45 60',
  email: 'office@bin-exemplu.ro',
  nrIncheiereCurent: 101,
  tvaPlatitor: true,
};

class NotariatDigitalDB extends Dexie {
  drafts!: Table<DraftRecord, string>;
  clients!: Table<ClientRecord, string>;
  settings!: Table<OfficeSettings, string>;

  constructor() {
    super('NotariatDigitalDB');
    this.version(1).stores({
      drafts: 'id, templateId, updatedAt, titlu',
      clients: 'id, numeComplet, cnp, updatedAt',
      settings: 'id',
    });
  }
}

export const db = new NotariatDigitalDB();

export async function getOfficeSettings(): Promise<OfficeSettings> {
  try {
    const existing = await db.settings.get('default');
    if (existing) return existing;
    await db.settings.put(DEFAULT_OFFICE_SETTINGS);
    return DEFAULT_OFFICE_SETTINGS;
  } catch {
    return DEFAULT_OFFICE_SETTINGS;
  }
}

export async function saveOfficeSettings(settings: OfficeSettings): Promise<void> {
  await db.settings.put({ ...settings, id: 'default' });
}

export async function listDrafts(): Promise<DraftRecord[]> {
  return db.drafts.orderBy('updatedAt').reverse().toArray();
}

export async function saveDraft(draft: DraftRecord): Promise<void> {
  await db.drafts.put(draft);
}

export async function deleteDraft(id: string): Promise<void> {
  await db.drafts.delete(id);
}

export async function listClients(): Promise<ClientRecord[]> {
  return db.clients.orderBy('updatedAt').reverse().toArray();
}

export async function saveClient(client: ClientRecord): Promise<void> {
  await db.clients.put(client);
}

export async function deleteClient(id: string): Promise<void> {
  await db.clients.delete(id);
}

export interface BackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  settings: OfficeSettings;
  drafts: DraftRecord[];
  clients: ClientRecord[];
}

export async function exportFullBackup(): Promise<BackupPayload> {
  const [settings, drafts, clients] = await Promise.all([
    getOfficeSettings(),
    listDrafts(),
    listClients(),
  ]);
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings,
    drafts,
    clients,
  };
}

export async function importFullBackup(raw: unknown): Promise<{ drafts: number; clients: number }> {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Fișierul JSON nu are un format valid.');
  }
  const data = raw as Partial<BackupPayload>;
  if (data.schemaVersion !== 1) {
    throw new Error('Versiunea de backup nu este recunoscută (așteptat schemaVersion: 1).');
  }
  const drafts = Array.isArray(data.drafts) ? data.drafts : [];
  const clients = Array.isArray(data.clients) ? data.clients : [];

  await db.transaction('rw', db.settings, db.drafts, db.clients, async () => {
    if (data.settings && typeof data.settings === 'object') {
      await db.settings.put({ ...DEFAULT_OFFICE_SETTINGS, ...data.settings, id: 'default' });
    }
    if (drafts.length > 0) {
      await db.drafts.bulkPut(drafts);
    }
    if (clients.length > 0) {
      await db.clients.bulkPut(clients);
    }
  });

  return { drafts: drafts.length, clients: clients.length };
}

export async function clearAllLocalData(): Promise<void> {
  await db.transaction('rw', db.drafts, db.clients, async () => {
    await db.drafts.clear();
    await db.clients.clear();
  });
}
