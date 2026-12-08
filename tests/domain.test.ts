import { describe, expect, it } from 'vitest';
import { emptyState, reducer, type Action } from '../src/domain/reducer';
import { categoryProgress, progressLabel } from '../src/domain/progress';
import { StateSchema } from '../src/domain/schema';
import { buildAustralia } from '../src/domain/seed';
import { matchSection, normalize } from '../src/domain/search';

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

  it('fusion d’import : ajoute avec de nouveaux identifiants', () => {
    const s = run(...base());
    const merged = reducer(s, { type: 'state/merge', categories: s.categories });
    expect(merged.categories).toHaveLength(2);
    expect(merged.categories[1]!.id).not.toBe('c');
    expect(merged.categories[1]!.sections[0]!.items[0]!.name).toBe('Passeport');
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
