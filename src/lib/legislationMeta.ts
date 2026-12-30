export interface LegislationSourceCheck {
  url: string;
  kind?: string;
  ok: boolean;
  status?: number;
  name?: string;
}

export interface LegislationMeta {
  lastRunIso?: string;
  lastRunRo?: string;
  sourcesChecked?: LegislationSourceCheck[];
  totalEntries?: number;
}

export interface LegislationCheckSummary {
  lastRunRo: string;
  totalSources: number;
  okSources: number;
  unavailableSources: number;
  unavailablePortals: string[];
}

const PORTAL_NAMES: [RegExp, string][] = [
  [/legislatie\.just\.ro/i, 'Portalul Legislativ (legislatie.just.ro)'],
  [/senat\.ro/i, 'Senatul României'],
  [/cdep\.ro/i, 'Camera Deputaților'],
  [/anaf\.ro/i, 'ANAF'],
  [/ancpi\.ro/i, 'ANCPI'],
  [/uniuneanotarilor\.ro/i, 'Uniunea Națională a Notarilor Publici'],
  [/just\.ro/i, 'Ministerul Justiției'],
  [/monitoruloficial\.ro/i, 'Monitorul Oficial'],
];

export function portalName(url: string): string {
  for (const [re, name] of PORTAL_NAMES) {
    if (re.test(url)) return name;
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'o sursă oficială';
  }
}

export function summarizeLegislationCheck(meta: LegislationMeta | null): LegislationCheckSummary | null {
  if (!meta || !meta.lastRunRo) return null;
  const sources = Array.isArray(meta.sourcesChecked) ? meta.sourcesChecked : [];
  const failed = sources.filter((s) => !s.ok);
  const portals = Array.from(new Set(failed.map((s) => portalName(s.url))));
  return {
    lastRunRo: meta.lastRunRo,
    totalSources: sources.length,
    okSources: sources.length - failed.length,
    unavailableSources: failed.length,
    unavailablePortals: portals,
  };
}

export async function loadLegislationMeta(): Promise<LegislationMeta | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}data/legislatie-meta.json`, { cache: 'no-cache' });
    if (!res.ok) return null;
    return (await res.json()) as LegislationMeta;
  } catch {
    return null;
  }
}

/** Căutare fără diacritice: „succesiune” găsește și „succesiúne”, „TVA” găsește „tva”. */
export function foldText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[șş]/gi, 's')
    .replace(/[țţ]/gi, 't')
    .toLowerCase()
    .trim();
}

export const FAVORITES_KEY = 'notariat-digital-legislatie-salvate';

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignorat
  }
}
