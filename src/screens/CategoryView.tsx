import { useId, useRef, useState } from 'react';
import { Ring } from '../components/Ring';
import { ActionsMenu } from '../components/ActionsMenu';
import { SwipeRow } from '../components/SwipeRow';
import { ConfirmDialog, ItemDialog, NameDialog } from '../components/Forms';
import { Layout } from '../components/Layout';
import { categoryProgress, progressLabel, sectionProgress } from '../domain/progress';
import { newId } from '../domain/reducer';
import { matchSection } from '../domain/search';
import type { Category, Item, Section } from '../domain/schema';
import { href, navigate } from '../router';
import { useStore } from '../store';

type Modal =
  | { kind: 'none' }
  | { kind: 'renameCategory' }
  | { kind: 'duplicate' }
  | { kind: 'unpack' }
  | { kind: 'addSection' }
  | { kind: 'renameSection'; section: Section }
  | { kind: 'addItem'; section: Section }
  | { kind: 'editItem'; section: Section; item: Item };

const focusById = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

export function CategoryView({ id }: { id: string }) {
  const { state } = useStore();
  const category = state.categories.find((c) => c.id === id);
  if (!category) {
    return (
      <Layout title="Liste introuvable" back={{ href: href.home, label: 'Retour aux listes' }}>
        <p>Cette liste n’existe pas ou a été supprimée.</p>
        <a href={href.home}>Revenir à mes listes</a>
      </Layout>
    );
  }
  return <CategoryScreen category={category} />;
}

function CategoryScreen({ category: c }: { category: Category }) {
  const { dispatch, announce, destructive } = useStore();
  const [modal, setModal] = useState<Modal>({ kind: 'none' });
  const close = () => setModal({ kind: 'none' });
  const total = categoryProgress(c);
  const [query, setQueryRaw] = useState('');
  const setQuery = (q: string) => {
    setQueryRaw(q);
    setSearchFolded(new Set());
  };
  const searching = query.trim() !== '';
  const searchRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  // Pendant une recherche : tous les objets correspondants, cochés ou non, sections dépliées.
  const matches = new Map(c.sections.map((s) => [s.id, searching ? matchSection(s, query) : null]));
  const found = searching ? [...matches.values()].reduce((n, m) => n + (m?.length ?? 0), 0) : 0;
  // Sections repliées : au départ, celles qui sont déjà complètes.
  const [collapsed, setCollapsed] = useState<Set<string>>(
    () => new Set(c.sections.filter((s) => s.items.length > 0 && s.items.every((i) => i.packed)).map((s) => s.id)),
  );
  const allCollapsed = c.sections.length > 0 && c.sections.every((s) => collapsed.has(s.id));
  // Replis propres à la recherche : chaque nouvelle frappe redéplie tous les résultats.
  const [searchFolded, setSearchFolded] = useState<Set<string>>(() => new Set());
  const toggleSection = (id: string) =>
    (searching ? setSearchFolded : setCollapsed)((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggle = (section: Section, item: Item) => {
    const willPack = !item.packed;
    // Si l'objet va disparaître (filtre actif), on déplace le focus sur l'objet suivant
    // pour ne pas perdre l'utilisateur clavier / TalkBack (RGAA 12.x, WCAG 2.4.3).
    if (willPack && c.hidePacked && !searching) {
      const visible = section.items.filter((i) => !i.packed);
      const idx = visible.findIndex((i) => i.id === item.id);
      const next = visible[idx + 1] ?? visible[idx - 1];
      focusById(next ? `chk-${next.id}` : `add-${section.id}`);
    }
    dispatch({ type: 'item/toggle', categoryId: c.id, sectionId: section.id, id: item.id });
    // Le lecteur d'écran annonce déjà l'état de la case ; on n'ajoute que les jalons.
    const sp = sectionProgress(section);
    const after = sp.packed + (willPack ? 1 : -1);
    if (willPack && after === sp.total) {
      const tp = total.packed + 1;
      announce(tp === total.total ? 'Tout est dans le sac !' : `Section ${section.name} complète`);
    }
  };

  // Suppression immédiate + bandeau « Annuler » (pas de confirmation bloquante).
  // Le focus part sur « Ajouter un objet » s'il était dans la ligne supprimée.
  const removeItem = (section: Section, item: Item, fromMenu = false) => {
    const row = document.getElementById(`chk-${item.id}`)?.closest('li');
    if (fromMenu || row?.contains(document.activeElement)) {
      // En recherche, la section peut disparaître avec son dernier résultat : retour au champ.
      if (searching) requestAnimationFrame(() => searchRef.current?.focus());
      else focusById(`add-${section.id}`);
    }
    destructive({ type: 'item/remove', categoryId: c.id, sectionId: section.id, id: item.id }, `${item.name} supprimé`);
  };

  return (
    <Layout
      title={c.name}
      back={{ href: href.home, label: 'Retour aux listes' }}
      actions={
        <ActionsMenu
          label={`Options pour la liste ${c.name}`}
          title={`Liste « ${c.name} »`}
          icon="⋮"
          actions={[
            { label: 'Renommer', onSelect: () => setModal({ kind: 'renameCategory' }) },
            { label: 'Dupliquer comme modèle', onSelect: () => setModal({ kind: 'duplicate' }) },
            { label: 'Refaire le sac (tout décocher)', onSelect: () => setModal({ kind: 'unpack' }), disabled: total.packed === 0 },
            {
              label: 'Supprimer la liste',
              danger: true,
              onSelect: () => {
                destructive({ type: 'category/remove', id: c.id }, `Liste ${c.name} supprimée`);
                navigate(href.home);
              },
            },
          ]}
        />
      }
    >
      <div className="summary">
        <Ring {...total} size={72} />
        <div className="summary-text">
          <p className="progress-text">{progressLabel(total)}</p>
          {total.total > total.packed && (
            <p className="hint">
              Il reste {total.total - total.packed} objet{total.total - total.packed > 1 ? 's' : ''} à préparer.
            </p>
          )}
        </div>
      </div>
      <div className="search" role="search">
        <label htmlFor={searchId} className="sr-only">
          Rechercher un objet dans {c.name}
        </label>
        <svg className="search-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="22" height="22">
          <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
          <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
        <input
          ref={searchRef}
          id={searchId}
          type="search"
          placeholder="Rechercher un objet"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.preventDefault();
              setQuery('');
            }
          }}
        />
        {query && (
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              setQuery('');
              searchRef.current?.focus();
            }}
          >
            <span aria-hidden="true">×</span>
            <span className="sr-only">Effacer la recherche</span>
          </button>
        )}
      </div>
      <p className="hint search-status" role="status">
        {searching &&
          (found === 0
            ? `Aucun objet ne correspond à « ${query.trim()} ».`
            : `${found} objet${found > 1 ? 's' : ''} trouvé${found > 1 ? 's' : ''}`)}
      </p>

      {!searching && (
        <div className="toolbar">
          <div className="field check pill">
            <input
              id="hide-packed"
              type="checkbox"
              checked={c.hidePacked}
              onChange={() => dispatch({ type: 'category/toggleHidePacked', id: c.id })}
            />
            <label htmlFor="hide-packed">Seulement ce qui manque</label>
          </div>
          {c.sections.length > 1 && (
            <button
              type="button"
              className="btn small"
              onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(c.sections.map((s) => s.id)))}
            >
              {allCollapsed ? 'Tout déplier' : 'Tout replier'}
            </button>
          )}
        </div>
      )}

      {c.sections.length === 0 && <p className="empty">Commencez par ajouter une section, par exemple « Documents ».</p>}

      {c.sections.map((s, si) => {
        const sp = sectionProgress(s);
        const hits = matches.get(s.id);
        if (hits && hits.length === 0) return null;
        const visible = hits ?? (c.hidePacked ? s.items.filter((i) => !i.packed) : s.items);
        const headingId = `h-${s.id}`;
        const bodyId = `b-${s.id}`;
        const isCollapsed = (searching ? searchFolded : collapsed).has(s.id);
        return (
          <section key={s.id} className={sp.total > 0 && sp.packed === sp.total ? 'section complete' : 'section'} aria-labelledby={headingId}>
            <div className="section-head">
              <h2>
                <button
                  id={headingId}
                  type="button"
                  className="section-toggle"
                  aria-expanded={!isCollapsed}
                  aria-controls={bodyId}
                  onClick={() => toggleSection(s.id)}
                >
                  <span className="caret" aria-hidden="true" />
                  <span className="section-name">{s.name}</span>
                  <span className="count" aria-hidden="true">
                    {sp.total > 0 && sp.packed === sp.total ? '✓ Prêt' : `${sp.packed}/${sp.total}`}
                  </span>
                  <span className="sr-only">
                    , {sp.packed} sur {sp.total} dans le sac
                  </span>
                </button>
              </h2>
              <ActionsMenu
                label={`Options pour la section ${s.name}`}
                title={`Section « ${s.name} »`}
                actions={[
                  { label: 'Renommer', onSelect: () => setModal({ kind: 'renameSection', section: s }) },
                  { label: 'Monter', disabled: si === 0, onSelect: () => dispatch({ type: 'section/move', categoryId: c.id, id: s.id, delta: -1 }) },
                  { label: 'Descendre', disabled: si === c.sections.length - 1, onSelect: () => dispatch({ type: 'section/move', categoryId: c.id, id: s.id, delta: 1 }) },
                  {
                    label: 'Supprimer la section',
                    danger: true,
                    onSelect: () => destructive({ type: 'section/remove', categoryId: c.id, id: s.id }, `Section ${s.name} supprimée`),
                  },
                ]}
              />
            </div>
            <progress className="mini" max={sp.total || 1} value={sp.packed} aria-hidden="true" />
            <div id={bodyId} hidden={isCollapsed}>
            {!searching && c.hidePacked && sp.total > 0 && visible.length === 0 ? (
              <p className="done">Section complète</p>
            ) : (
              <ul className="items">
                {visible.map((item) => {
                  const ii = s.items.indexOf(item);
                  const noteId = `note-${item.id}`;
                  return (
                    <SwipeRow
                      key={item.id}
                      className={item.packed ? 'item packed' : 'item'}
                      onSwipe={() => removeItem(s, item)}
                    >
                      <input
                        id={`chk-${item.id}`}
                        type="checkbox"
                        checked={item.packed}
                        onChange={() => toggle(s, item)}
                        aria-describedby={item.note ? noteId : undefined}
                      />
                      <div className="item-body">
                        <label htmlFor={`chk-${item.id}`}>
                          <span className="item-name">{item.name}</span>
                          {item.qty > 1 && (
                            <>
                              {' '}
                              <span className="qty-badge" aria-hidden="true">
                                ×{item.qty}
                              </span>
                              <span className="sr-only">, quantité {item.qty}</span>
                            </>
                          )}
                          {item.toBuy && (
                            <>
                              <span className="sr-only">,</span>{' '}
                              <span className="tag">À acheter</span>
                            </>
                          )}
                        </label>
                        {item.note && (
                          <p id={noteId} className="note">
                            {item.note}
                          </p>
                        )}
                      </div>
                      <ActionsMenu
                        label={`Options pour ${item.name}`}
                        title={item.name}
                        target={item.name}
                        actions={[
                          { label: 'Modifier', onSelect: () => setModal({ kind: 'editItem', section: s, item }) },
                          { label: 'Monter', disabled: ii === 0, onSelect: () => dispatch({ type: 'item/move', categoryId: c.id, sectionId: s.id, id: item.id, delta: -1 }) },
                          { label: 'Descendre', disabled: ii === s.items.length - 1, onSelect: () => dispatch({ type: 'item/move', categoryId: c.id, sectionId: s.id, id: item.id, delta: 1 }) },
                          {
                            label: 'Supprimer',
                            danger: true,
                            onSelect: () => removeItem(s, item, true),
                          },
                        ]}
                      />
                    </SwipeRow>
                  );
                })}
              </ul>
            )}
            <button id={`add-${s.id}`} type="button" className="btn ghost" onClick={() => setModal({ kind: 'addItem', section: s })}>
              <span aria-hidden="true">+ </span>Ajouter un objet{' '}
              <span className="sr-only">dans {s.name}</span>
            </button>
            </div>
          </section>
        );
      })}

      <div className="bottom-bar">
        <button type="button" className="btn primary block" onClick={() => setModal({ kind: 'addSection' })}>
          <span aria-hidden="true">+ </span>Nouvelle section
        </button>
      </div>

      <NameDialog
        open={modal.kind === 'renameCategory'}
        title="Renommer la liste"
        label="Nom de la liste"
        submitLabel="Enregistrer"
        initial={c.name}
        onClose={close}
        onSubmit={(name) => dispatch({ type: 'category/rename', id: c.id, name })}
      />
      <NameDialog
        open={modal.kind === 'duplicate'}
        title="Dupliquer la liste"
        label="Nom de la copie"
        submitLabel="Dupliquer"
        initial={`${c.name} (copie)`}
        onClose={close}
        onSubmit={(name) => {
          const nid = newId();
          dispatch({ type: 'category/duplicate', id: c.id, newId: nid, name });
          announce(`Copie ${name} créée, tous les objets sont décochés`);
          navigate(href.category(nid));
        }}
      />
      <ConfirmDialog
        open={modal.kind === 'unpack'}
        title="Refaire le sac ?"
        body={`Les ${total.packed} objets cochés de « ${c.name} » seront décochés. Vous pourrez annuler.`}
        confirmLabel="Tout décocher"
        onClose={close}
        onConfirm={() => destructive({ type: 'category/unpackAll', id: c.id }, 'Tous les objets ont été décochés')}
      />
      <NameDialog
        open={modal.kind === 'addSection'}
        title="Nouvelle section"
        label="Nom de la section"
        placeholder="ex. Documents, Électronique"
        submitLabel="Ajouter"
        onClose={close}
        onSubmit={(name) => {
          const sid = newId();
          dispatch({ type: 'section/add', categoryId: c.id, id: sid, name });
          announce(`Section ${name} ajoutée`);
          focusById(`add-${sid}`);
        }}
      />
      {modal.kind === 'renameSection' && (
        <NameDialog
          open
          title="Renommer la section"
          label="Nom de la section"
          submitLabel="Enregistrer"
          initial={modal.section.name}
          onClose={close}
          onSubmit={(name) => dispatch({ type: 'section/rename', categoryId: c.id, id: modal.section.id, name })}
        />
      )}
      {modal.kind === 'addItem' && (
        <ItemDialog
          open
          title={`Ajouter dans « ${modal.section.name} »`}
          submitLabel="Ajouter"
          onClose={close}
          onSubmit={(draft) => {
            dispatch({ type: 'item/add', categoryId: c.id, sectionId: modal.section.id, id: newId(), draft });
            announce(`${draft.name} ajouté`);
          }}
        />
      )}
      {modal.kind === 'editItem' && (
        <ItemDialog
          open
          title={`Modifier « ${modal.item.name} »`}
          submitLabel="Enregistrer"
          initial={modal.item}
          onClose={close}
          onSubmit={(draft) => {
            dispatch({ type: 'item/update', categoryId: c.id, sectionId: modal.section.id, id: modal.item.id, draft });
            announce('Modifications enregistrées');
          }}
        />
      )}
    </Layout>
  );
}
