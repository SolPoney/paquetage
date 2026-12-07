import { BackupSchema, StateSchema, type Backup, type State } from './domain/schema';
import { emptyState } from './domain/reducer';
import { buildAustralia } from './domain/seed';

const KEY = 'paquetage:v1';
const CORRUPT_KEY = 'paquetage:corrupt';
export const MAX_IMPORT_BYTES = 1_000_000; // 1 Mo : bien au-delà d'un usage réel

export interface LoadResult {
  state: State;
  /** Message à annoncer si les données locales étaient illisibles. */
  warning?: string;
}

/** Premier lancement : on livre directement la catégorie Australie (US-23). */
export const firstRunState = (): State => ({ ...emptyState(), categories: [buildAustralia()] });

export function load(storage: Storage = localStorage): LoadResult {
  let raw: string | null;
  try {
    raw = storage.getItem(KEY);
  } catch {
    return { state: firstRunState(), warning: 'Stockage indisponible : les modifications ne seront pas conservées.' };
  }
  if (raw === null) return { state: firstRunState() };

  try {
    const parsed = StateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) return { state: parsed.data };
  } catch {
    /* JSON invalide : traité ci-dessous */
  }
  // On ne détruit jamais des données illisibles : on les met de côté.
  try {
    storage.setItem(CORRUPT_KEY, raw);
  } catch {
    /* quota : tant pis, on continue */
  }
  return {
    state: firstRunState(),
    warning: 'Données locales illisibles : elles ont été mises de côté et une liste neuve a été créée.',
  };
}

export function save(state: State, storage: Storage = localStorage): boolean {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function toBackup(state: State): Backup {
  return { app: 'paquetage', exportedAt: new Date().toISOString(), data: state };
}

export type ImportResult = { ok: true; state: State } | { ok: false; error: string };

/** Valide un fichier importé. Rien n'est appliqué tant que tout n'est pas conforme. */
export function parseBackup(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: 'Fichier trop volumineux (1 Mo maximum).' };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Ce fichier n’est pas un fichier JSON lisible.' };
  }
  const parsed = BackupSchema.safeParse(json);
  if (!parsed.success) return { ok: false, error: 'Ce fichier n’est pas une sauvegarde Paquetage valide.' };
  return { ok: true, state: parsed.data.data };
}
