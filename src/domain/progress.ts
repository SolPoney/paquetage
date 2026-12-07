import type { Category, Section } from './schema';

export interface Progress {
  packed: number;
  total: number;
}

export const sectionProgress = (s: Section): Progress => ({
  packed: s.items.filter((i) => i.packed).length,
  total: s.items.length,
});

export const categoryProgress = (c: Category): Progress =>
  c.sections.reduce<Progress>(
    (acc, s) => {
      const p = sectionProgress(s);
      return { packed: acc.packed + p.packed, total: acc.total + p.total };
    },
    { packed: 0, total: 0 },
  );

export const progressLabel = ({ packed, total }: Progress): string => {
  if (total === 0) return 'Aucun objet';
  if (packed === total) return `Tout est dans le sac (${total})`;
  return `${packed} sur ${total} dans le sac`;
};
