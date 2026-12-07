import { useState } from 'react';
import { NameDialog } from '../components/Forms';
import { Layout } from '../components/Layout';
import { categoryProgress, progressLabel } from '../domain/progress';
import { newId } from '../domain/reducer';
import { buildAustralia } from '../domain/seed';
import { href, navigate } from '../router';
import { useStore } from '../store';

export function Home() {
  const { state, dispatch, announce } = useStore();
  const [creating, setCreating] = useState(false);

  return (
    <Layout
      title="Mes catégories"
      actions={
        <a className="icon-btn" href={href.settings}>
          <span aria-hidden="true">⚙</span>
          <span className="sr-only">Réglages et sauvegarde</span>
        </a>
      }
    >
      {state.categories.length === 0 ? (
        <div className="empty">
          <p>Aucune catégorie pour l’instant.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              const c = buildAustralia();
              dispatch({ type: 'category/insert', category: c });
              announce('Catégorie Australie ajoutée');
            }}
          >
            Ajouter le modèle Australie
          </button>
        </div>
      ) : (
        <ul className="cards">
          {state.categories.map((c) => {
            const p = categoryProgress(c);
            return (
              <li key={c.id}>
                <a className="card" href={href.category(c.id)}>
                  <span className="card-title">{c.name}</span>
                  <span className="card-meta">{progressLabel(p)}</span>
                  <progress max={p.total || 1} value={p.packed} aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <div className="bottom-bar">
        <button type="button" className="btn primary block" onClick={() => setCreating(true)}>
          <span aria-hidden="true">+ </span>Nouvelle catégorie
        </button>
      </div>
      <NameDialog
        open={creating}
        title="Nouvelle catégorie"
        label="Nom de la catégorie"
        placeholder="ex. Week-end à Lyon, Trail, Ski"
        submitLabel="Créer"
        onClose={() => setCreating(false)}
        onSubmit={(name) => {
          const id = newId();
          dispatch({ type: 'category/add', id, name });
          announce(`Catégorie ${name} créée`);
          navigate(href.category(id));
        }}
      />
    </Layout>
  );
}
