import type { Section } from './schema';

/**
 * Forme canonique d'un texte pour comparer sans se soucier de la casse, des accents,
 * des espaces, ni des apostrophes / tirets typographiques (’ ' – -).
 * « Carte d’Alerte  médicale » et « carte d'alerte medicale » donnent la même clé.
 */
export function normalize(text: string): string {
  return text
    .replace(/[’‘`´]/g, "'")
    .replace(/[–—−]/g, '-')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fr');
}

/**
 * Objets d'une section qui correspondent à la recherche : dans le nom ou la note.
 * Si le nom de la section correspond (« plage »), toute la section est renvoyée.
 * Tous les mots tapés doivent être trouvés, dans n'importe quel ordre.
 */
export function matchSection(section: Section, query: string): Section['items'] {
  const words = normalize(query).split(' ').filter(Boolean);
  if (words.length === 0) return section.items;
  const hit = (text: string) => {
    const t = normalize(text);
    return words.every((w) => t.includes(w));
  };
  if (hit(section.name)) return section.items;
  return section.items.filter((i) => hit(`${i.name} ${i.note}`));
}
