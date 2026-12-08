import type { Category, Section } from './schema';
import { newId } from './reducer';
import { normalize } from './search';

/** Plafonds du schéma : les dépasser rendrait la sauvegarde illisible au prochain lancement. */
const MAX = { categories: 200, sections: 100, items: 500 };

export interface MergeReport {
  categories: number;
  sections: number;
  items: number;
}

export interface MergeResult {
  categories: Category[];
  added: MergeReport;
}

/**
 * Fusion idempotente d'un import dans les listes existantes.
 *
 * - Une liste, une section ou un objet est « le même » si son nom normalisé est identique
 *   (casse, accents, espaces, apostrophes ; voir `normalize`). La comparaison des objets
 *   se fait section par section : « Chargeur » peut exister dans High-tech ET dans Photo.
 * - On n'ajoute que ce qui manque, à la suite, dans l'ordre du fichier.
 * - Rien d'existant n'est supprimé ni modifié (nom, quantité, note, case cochée).
 * - Importer deux fois le même fichier ne change plus rien la seconde fois.
 */
export function mergeCategories(existing: Category[], incoming: Category[]): MergeResult {
  const added: MergeReport = { categories: 0, sections: 0, items: 0 };
  const result = existing.map((c) => ({ ...c, sections: c.sections.map((s) => ({ ...s, items: [...s.items] })) }));
  const now = Date.now();

  for (const inc of incoming) {
    let target = result.find((c) => normalize(c.name) === normalize(inc.name));
    if (!target) {
      if (result.length >= MAX.categories) continue;
      target = { ...inc, id: newId(), sections: [], updatedAt: now };
      result.push(target);
      added.categories++;
    }
    let touched = false;
    for (const incSec of inc.sections) {
      let sec: Section | undefined = target.sections.find((s) => normalize(s.name) === normalize(incSec.name));
      if (!sec) {
        if (target.sections.length >= MAX.sections) continue;
        sec = { id: newId(), name: incSec.name, items: [] };
        target.sections.push(sec);
        added.sections++;
        touched = true;
      }
      const known = new Set(sec.items.map((i) => normalize(i.name)));
      for (const item of incSec.items) {
        const key = normalize(item.name);
        if (known.has(key) || sec.items.length >= MAX.items) continue;
        sec.items.push({ ...item, id: newId() });
        known.add(key);
        added.items++;
        touched = true;
      }
    }
    if (touched) target.updatedAt = now;
  }
  return { categories: result, added };
}

/** Phrase lisible (et annoncée par TalkBack) du résultat d'une fusion. */
export function mergeSummary({ categories, sections, items }: MergeReport): string {
  if (categories + sections + items === 0) return 'Rien à ajouter : tout était déjà dans vos listes.';
  const part = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
  const bits = [
    categories && part(categories, 'liste', 'listes'),
    sections && part(sections, 'section', 'sections'),
    part(items, 'objet', 'objets'),
  ].filter(Boolean);
  return `Ajouté : ${bits.join(', ')}.`;
}
