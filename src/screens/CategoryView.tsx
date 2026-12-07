import { useState } from 'react';
import { ActionsMenu } from '../components/ActionsMenu';
import { ConfirmDialog, ItemDialog, NameDialog } from '../components/Forms';
import { Layout } from '../components/Layout';
import { categoryProgress, progressLabel, sectionProgress } from '../domain/progress';
import { newId } from '../domain/reducer';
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
      <Layout title="Catégorie introuvable" back={{ href: href.home, label: 'Retour aux catégories' }}>
        <p>Cette catégorie n’existe pas ou a été supprimée.</p>
        <a href={href.home}>Revenir à mes catégories</a>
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

  const toggle = (section: Section, item: Item) => {
    const willPack = !item.packed;
    // Si l'objet va disparaître (filtre actif), on déplace le focus sur l'objet suivant
    // pour ne pas perdre l'utilisateur clavier / TalkBack (RGAA 12.x, WCAG 2.4.3).
    if (willPack && c.hidePacked) {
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

  return (
    <Layout
      title={c.name}
      back={{ href: href.home, label: 'Retour aux catégories' }}
      actions={
        <ActionsMenu
          label={`Actions pour la catégorie ${c.name}`}
          icon="⋮"
          actions={[
            { label: 'Renommer', onSelect: () => setModal({ kind: 'renameCategory' }) },
            { label: 'Dupliquer comme modèle', onSelect: () => setModal({ kind: 'duplicate' }) },
            { label: 'Refaire le sac (tout décocher)', onSelect: () => setModal({ kind: 'unpack' }), disabled: total.packed === 0 },
            {
              label: 'Supprimer la catégorie',
              danger: true,
              onSelect: () => {
                destructive({ type: 'category/remove', id: c.id }, `Catégorie ${c.name} supprimée`);
                navigate(href.home);
              },
            },
          ]}
        />
      }
    >
      <div className="summary">
        <p className="progress-text">{progressLabel(total)}</p>
        <progress max={total.total || 1} value={total.packed} aria-hidden="true" />
        <div className="field check toggle">
          <input
            id="hide-packed"
            type="checkbox"
            checked={c.hidePacked}
            onChange={() => dispatch({ type: 'category/toggleHidePacked', id: c.id })}
          />
          <label htmlFor="hide-packed">Afficher seulement ce qui manque</label>
        </div>
      </div>

      {c.sections.length === 0 && <p className="empty">Commencez par ajouter une section, par exemple « Documents ».</p>}

      {c.sections.map((s, si) => {
        const sp = sectionProgress(s);
        const visible = c.hidePacked ? s.items.filter((i) => !i.packed) : s.items;
        const headingId = `h-${s.id}`;
        return (
          <section key={s.id} className="section" aria-labelledby={headingId}>
            <div className="section-head">
              <h2 id={headingId}>
                {s.name}{' '}
                <span className="count" aria-hidden="true">
                  {sp.packed}/{sp.total}
                </span>
                <span className="sr-only">
                  , {sp.packed} sur {sp.total} dans le sac
                </span>
              </h2>
              <ActionsMenu
                label={`Actions pour la section ${s.name}`}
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

            {c.hidePacked && sp.total > 0 && visible.length === 0 ? (
              <p className="done">Section complète</p>
            ) : (
              <ul className="items">
                {visible.map((item) => {
                  const ii = s.items.indexOf(item);
                  const noteId = `note-${item.id}`;
                  return (
                    <li key={item.id} className={item.packed ? 'item packed' : 'item'}>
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
                        label={`Actions pour ${item.name}`}
                        actions={[
                          { label: 'Modifier', onSelect: () => setModal({ kind: 'editItem', section: s, item }) },
                          { label: 'Monter', disabled: ii === 0, onSelect: () => dispatch({ type: 'item/move', categoryId: c.id, sectionId: s.id, id: item.id, delta: -1 }) },
                          { label: 'Descendre', disabled: ii === s.items.length - 1, onSelect: () => dispatch({ type: 'item/move', categoryId: c.id, sectionId: s.id, id: item.id, delta: 1 }) },
                          {
                            label: 'Supprimer',
                            danger: true,
                            onSelect: () => {
                              focusById(`add-${s.id}`);
                              destructive({ type: 'item/remove', categoryId: c.id, sectionId: s.id, id: item.id }, `${item.name} supprimé`);
                            },
                          },
                        ]}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
            <button id={`add-${s.id}`} type="button" className="btn ghost" onClick={() => setModal({ kind: 'addItem', section: s })}>
              <span aria-hidden="true">+ </span>Ajouter un objet{' '}
              <span className="sr-only">dans {s.name}</span>
            </button>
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
        title="Renommer la catégorie"
        label="Nom de la catégorie"
        submitLabel="Enregistrer"
        initial={c.name}
        onClose={close}
        onSubmit={(name) => dispatch({ type: 'category/rename', id: c.id, name })}
      />
      <NameDialog
        open={modal.kind === 'duplicate'}
        title="Dupliquer la catégorie"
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
