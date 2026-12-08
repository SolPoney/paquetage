import { describe, expect, it } from 'vitest';
import { emptyState, reducer, type Action } from '../src/domain/reducer';
import { categoryProgress, progressLabel } from '../src/domain/progress';
import { StateSchema } from '../src/domain/schema';
import { buildAustralia } from '../src/domain/seed';
import { matchSection, normalize } from '../src/domain/search';
import { mergeCategories, mergeSummary } from '../src/domain/merge';
import type { Category } from '../src/domain/schema';

const run = (...actions: Action[]) => actions.reduce(reducer, emptyState());
const base = (): Action[] => [
  { type: 'category/add', id: 'c', name: 'Week-end' },
  { type: 'section/add', categoryId: 'c', id: 's', name: 'Docs' },
  { type: 'item/add', categoryId: 'c', sectionId: 's', id: 'i1', draft: { name: 'Passeport', qty: 1, note: '', toBuy: false } },
  { type: 'item/add', categoryId: 'c', sectionId: 's', id: 'i2', draft: { name: 'Billets', qty: 1, note: '', toBuy: true } },
];

describe('reducer', () => {
  it('coche un objet et met à jour la progression (US-10, US-11)', () => {
    const s = run(...base(), { type: 'item/toggle', categoryId: 'c', sectionId: 's', id: 'i1' });
    const c = s.categories[0]!;
    expect(categoryProgress(c)).toEqual({ packed: 1, total: 2 });
    expect(progressLabel(categoryProgress(c))).toBe('1 sur 2 dans le sac');
  });

  it('refait le sac : tout décocher (US-13)', () => {
    const s = run(
      ...base(),
      { type: 'item/toggle', categoryId: 'c', sectionId: 's', id: 'i1' },
      { type: 'item/toggle', categoryId: 'c', sectionId: 's', id: 'i2' },
      { type: 'category/unpackAll', id: 'c' },
    );
    expect(categoryProgress(s.categories[0]!).packed).toBe(0);
  });

  it('duplique avec de nouveaux identifiants et sans cases cochées (US-05)', () => {
    const s = run(
      ...base(),
      { type: 'item/toggle', categoryId: 'c', sectionId: 's', id: 'i1' },
      { type: 'category/duplicate', id: 'c', newId: 'c2', name: 'Copie' },
    );
    const [a, b] = s.categories;
    expect(b?.name).toBe('Copie');
    expect(categoryProgress(b!)).toEqual({ packed: 0, total: 2 });
    expect(b?.sections[0]?.id).not.toBe(a?.sections[0]?.id);
  });

  it('déplace un objet sans sortir des bornes (US-06)', () => {
    let s = run(...base(), { type: 'item/move', categoryId: 'c', sectionId: 's', id: 'i2', delta: -1 });
    expect(s.categories[0]!.sections[0]!.items.map((i) => i.id)).toEqual(['i2', 'i1']);
    s = reducer(s, { type: 'item/move', categoryId: 'c', sectionId: 's', id: 'i2', delta: -1 });
    expect(s.categories[0]!.sections[0]!.items.map((i) => i.id)).toEqual(['i2', 'i1']);
  });

  it('ne mute jamais l’état précédent', () => {
    const before = run(...base());
    const snapshot = JSON.stringify(before);
    reducer(before, { type: 'item/toggle', categoryId: 'c', sectionId: 's', id: 'i1' });
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it('fusion d’import : réimporter la même liste ne crée aucun doublon', () => {
    const s = run(...base());
    const merged = reducer(s, { type: 'state/merge', categories: s.categories });
    expect(merged.categories).toEqual(s.categories);
  });

  it('libellé quand tout est prêt', () => {
    expect(progressLabel({ packed: 3, total: 3 })).toBe('Tout est dans le sac (3)');
    expect(progressLabel({ packed: 0, total: 0 })).toBe('Aucun objet');
  });
});

describe('modèle Australie (US-23)', () => {
  it('est conforme au schéma et non vide', () => {
    const c = buildAustralia();
    expect(StateSchema.safeParse({ version: 1, categories: [c], settings: { theme: 'system' } }).success).toBe(true);
    expect(c.name).toBe('Australie');
    expect(categoryProgress(c).total).toBeGreaterThan(30);
  });
});

describe('recherche', () => {
  const section = {
    id: 's1',
    name: 'Soute – Plage',
    items: [
      { id: 'a', name: 'Lunettes de natation', qty: 1, note: '', packed: false, toBuy: false },
      { id: 'b', name: 'Serviette de bain', qty: 1, note: 'Surtout si auberge de jeunesse', packed: true, toBuy: false },
      { id: 'c', name: 'Carte d’alerte médicale', qty: 1, note: '', packed: false, toBuy: false },
    ],
  };

  it('normalise casse, accents, espaces, apostrophes et tirets', () => {
    expect(normalize('  Carte d’Alerte   MÉDICALE ')).toBe("carte d'alerte medicale");
    expect(normalize('Paris–Aéroport')).toBe(normalize('paris-aeroport'));
  });

  it('cherche dans le nom et la note, tous les mots dans n’importe quel ordre', () => {
    expect(matchSection(section, 'medicale').map((i) => i.id)).toEqual(['c']);
    expect(matchSection(section, 'AUBERGE').map((i) => i.id)).toEqual(['b']);
    expect(matchSection(section, 'natation lunettes').map((i) => i.id)).toEqual(['a']);
    expect(matchSection(section, 'lunettes ski')).toEqual([]);
  });

  it('le nom de la section renvoie toute la section ; une recherche vide ne filtre rien', () => {
    expect(matchSection(section, 'plage')).toHaveLength(3);
    expect(matchSection(section, '   ')).toHaveLength(3);
  });
});

describe('fusion d’import idempotente', () => {
  const it_ = (name: string, extra: Partial<Category['sections'][number]['items'][number]> = {}) => ({
    id: `i-${name}`, name, qty: 1, note: '', packed: false, toBuy: false, ...extra,
  });
  const cat = (name: string, sections: [string, ReturnType<typeof it_>[]][]): Category => ({
    id: `c-${name}`, name, hidePacked: false, updatedAt: 1,
    sections: sections.map(([n, items]) => ({ id: `s-${n}`, name: n, items })),
  });

  const existing = () => [
    cat('Voyage (été)', [
      ['Documents', [it_('Passeport', { packed: true, qty: 2, note: 'à garder' }), it_('Carte d’embarquement')]],
      ['Gare', [it_('Billet')]],
    ]),
  ];
  const incoming = () => [
    cat('VOYAGE  (ete)', [
      ['documents', [it_('passeport'), it_("Carte d'embarquement"), it_('Visa')]],
      ['Gare', [it_('Billet'), it_('Composter'), it_('Quai')]],
      ['Chaque matin', [it_('Gourde'), it_('Crème')]],
    ]),
    cat('Modèle', [
      ['Sport', [it_('Short'), it_('T-shirt')]],
      ['Plage', [it_('Short'), it_('T-shirt')]],
    ]),
  ];

  it('n’ajoute que ce qui manque, dans l’ordre du fichier, sans toucher à l’existant', () => {
    const { categories, added } = mergeCategories(existing(), incoming());
    expect(added).toEqual({ categories: 1, sections: 3, items: 9 });
    const v = categories[0]!;
    expect(v.name).toBe('Voyage (été)');
    expect(v.sections.map((s) => s.name)).toEqual(['Documents', 'Gare', 'Chaque matin']);
    expect(v.sections[0]!.items.map((i) => i.name)).toEqual(['Passeport', 'Carte d’embarquement', 'Visa']);
    expect(v.sections[0]!.items[0]).toMatchObject({ id: 'i-Passeport', packed: true, qty: 2, note: 'à garder' });
    expect(v.sections[1]!.items.map((i) => i.name)).toEqual(['Billet', 'Composter', 'Quai']);
    // Même nom dans deux sections différentes : les deux sont gardés.
    expect(categories[1]!.sections.map((s) => s.items.map((i) => i.name))).toEqual([['Short', 'T-shirt'], ['Short', 'T-shirt']]);
  });

  it('relancer l’import ne change plus rien', () => {
    const once = mergeCategories(existing(), incoming()).categories;
    const twice = mergeCategories(once, incoming());
    expect(twice.added).toEqual({ categories: 0, sections: 0, items: 0 });
    expect(twice.categories).toEqual(once);
    expect(mergeSummary(twice.added)).toMatch(/Rien à ajouter/);
  });

  it('ne modifie pas le tableau d’origine et reste conforme au schéma', () => {
    const before = existing();
    const snapshot = structuredClone(before);
    const { categories } = mergeCategories(before, incoming());
    expect(before).toEqual(snapshot);
    expect(StateSchema.safeParse({ version: 1, categories, settings: { theme: 'system' } }).success).toBe(true);
    expect(new Set(categories.flatMap((c) => c.sections.flatMap((s) => s.items.map((i) => i.id)))).size).toBe(3 + 9);
  });

  it('résumé lisible', () => {
    expect(mergeSummary({ categories: 1, sections: 3, items: 9 })).toBe('Ajouté : 1 liste, 3 sections, 9 objets.');
    expect(mergeSummary({ categories: 0, sections: 0, items: 1 })).toBe('Ajouté : 1 objet.');
  });
});
