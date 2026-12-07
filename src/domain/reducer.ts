import type { Category, Item, Section, State, Theme } from './schema';

export const newId = (): string => crypto.randomUUID();

export type ItemDraft = Pick<Item, 'name' | 'qty' | 'note' | 'toBuy'>;

export type Action =
  | { type: 'category/add'; id: string; name: string }
  | { type: 'category/rename'; id: string; name: string }
  | { type: 'category/remove'; id: string }
  | { type: 'category/duplicate'; id: string; newId: string; name: string }
  | { type: 'category/unpackAll'; id: string }
  | { type: 'category/toggleHidePacked'; id: string }
  | { type: 'category/insert'; category: Category }
  | { type: 'section/add'; categoryId: string; id: string; name: string }
  | { type: 'section/rename'; categoryId: string; id: string; name: string }
  | { type: 'section/remove'; categoryId: string; id: string }
  | { type: 'section/move'; categoryId: string; id: string; delta: -1 | 1 }
  | { type: 'item/add'; categoryId: string; sectionId: string; id: string; draft: ItemDraft }
  | { type: 'item/update'; categoryId: string; sectionId: string; id: string; draft: ItemDraft }
  | { type: 'item/remove'; categoryId: string; sectionId: string; id: string }
  | { type: 'item/move'; categoryId: string; sectionId: string; id: string; delta: -1 | 1 }
  | { type: 'item/toggle'; categoryId: string; sectionId: string; id: string }
  | { type: 'settings/theme'; theme: Theme }
  | { type: 'state/replace'; state: State }
  | { type: 'state/merge'; categories: Category[] };

export const emptyState = (): State => ({
  version: 1,
  categories: [],
  settings: { theme: 'system' },
});

const move = <T extends { id: string }>(list: T[], id: string, delta: -1 | 1): T[] => {
  const from = list.findIndex((x) => x.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  if (moved) copy.splice(to, 0, moved);
  return copy;
};

const mapCategory = (state: State, id: string, fn: (c: Category) => Category): State => ({
  ...state,
  categories: state.categories.map((c) => (c.id === id ? { ...fn(c), updatedAt: Date.now() } : c)),
});

const mapSection = (
  state: State,
  categoryId: string,
  sectionId: string,
  fn: (s: Section) => Section,
): State =>
  mapCategory(state, categoryId, (c) => ({
    ...c,
    sections: c.sections.map((s) => (s.id === sectionId ? fn(s) : s)),
  }));

const cloneCategory = (c: Category, id: string, name: string): Category => ({
  ...c,
  id,
  name,
  updatedAt: Date.now(),
  sections: c.sections.map((s) => ({
    ...s,
    id: newId(),
    items: s.items.map((i) => ({ ...i, id: newId(), packed: false })),
  })),
});

/** Reducer pur : toute la logique métier est ici, donc testable sans interface. */
export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'category/add':
      return {
        ...state,
        categories: [
          ...state.categories,
          { id: action.id, name: action.name, hidePacked: false, sections: [], updatedAt: Date.now() },
        ],
      };
    case 'category/insert':
      return { ...state, categories: [...state.categories, action.category] };
    case 'category/rename':
      return mapCategory(state, action.id, (c) => ({ ...c, name: action.name }));
    case 'category/remove':
      return { ...state, categories: state.categories.filter((c) => c.id !== action.id) };
    case 'category/duplicate': {
      const src = state.categories.find((c) => c.id === action.id);
      if (!src) return state;
      return { ...state, categories: [...state.categories, cloneCategory(src, action.newId, action.name)] };
    }
    case 'category/unpackAll':
      return mapCategory(state, action.id, (c) => ({
        ...c,
        sections: c.sections.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, packed: false })) })),
      }));
    case 'category/toggleHidePacked':
      return mapCategory(state, action.id, (c) => ({ ...c, hidePacked: !c.hidePacked }));
    case 'section/add':
      return mapCategory(state, action.categoryId, (c) => ({
        ...c,
        sections: [...c.sections, { id: action.id, name: action.name, items: [] }],
      }));
    case 'section/rename':
      return mapSection(state, action.categoryId, action.id, (s) => ({ ...s, name: action.name }));
    case 'section/remove':
      return mapCategory(state, action.categoryId, (c) => ({
        ...c,
        sections: c.sections.filter((s) => s.id !== action.id),
      }));
    case 'section/move':
      return mapCategory(state, action.categoryId, (c) => ({
        ...c,
        sections: move(c.sections, action.id, action.delta),
      }));
    case 'item/add':
      return mapSection(state, action.categoryId, action.sectionId, (s) => ({
        ...s,
        items: [...s.items, { id: action.id, packed: false, ...action.draft }],
      }));
    case 'item/update':
      return mapSection(state, action.categoryId, action.sectionId, (s) => ({
        ...s,
        items: s.items.map((i) => (i.id === action.id ? { ...i, ...action.draft } : i)),
      }));
    case 'item/remove':
      return mapSection(state, action.categoryId, action.sectionId, (s) => ({
        ...s,
        items: s.items.filter((i) => i.id !== action.id),
      }));
    case 'item/move':
      return mapSection(state, action.categoryId, action.sectionId, (s) => ({
        ...s,
        items: move(s.items, action.id, action.delta),
      }));
    case 'item/toggle':
      return mapSection(state, action.categoryId, action.sectionId, (s) => ({
        ...s,
        items: s.items.map((i) => (i.id === action.id ? { ...i, packed: !i.packed } : i)),
      }));
    case 'settings/theme':
      return { ...state, settings: { ...state.settings, theme: action.theme } };
    case 'state/replace':
      return action.state;
    case 'state/merge':
      // Nouveaux identifiants : importer deux fois le même fichier ne crée pas de collision.
      return {
        ...state,
        categories: [
          ...state.categories,
          ...action.categories.map((c) => ({
            ...c,
            id: newId(),
            sections: c.sections.map((sec) => ({ ...sec, id: newId(), items: sec.items.map((i) => ({ ...i, id: newId() })) })),
          })),
        ],
      };
  }
}
