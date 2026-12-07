import { useState } from 'react';
import { NameDialog } from '../components/Forms';
import { Layout } from '../components/Layout';
import { Ring } from '../components/Ring';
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
      title="Mes listes"
      actions={
        <a className="icon-btn" href={href.settings}>
          <span aria-hidden="true">⚙</span>
          <span className="sr-only">Réglages et sauvegarde</span>
        </a>
      }
    >
      {state.categories.length === 0 ? (
        <div className="empty">
          <p>Aucune liste pour l’instant.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              dispatch({ type: 'category/insert', category: buildAustralia() });
              announce('Liste Australie ajoutée');
            }}
          >
            Ajouter le modèle Australie
          </button>
        </div>
      ) : (
        <ul className="cards">
          {state.categories.map((c) => {
            const p = categoryProgress(c);
            const left = p.total - p.packed;
            return (
              <li key={c.id}>
                <a className="card" href={href.category(c.id)}>
                  <Ring {...p} />
                  <span className="card-body">
                    <span className="card-title">{c.name}</span>
                    <span className="card-meta">{progressLabel(p)}</span>
                    <span className="card-sub">
                      {c.sections.length} section{c.sections.length > 1 ? 's' : ''}
                      {left > 0 && p.packed > 0 ? ` · encore ${left}` : ''}
                    </span>
                  </span>
                  <span className="chevron" aria-hidden="true">›</span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
      <div className="bottom-bar">
        <button type="button" className="btn primary block" onClick={() => setCreating(true)}>
          <span aria-hidden="true">+ </span>Nouvelle liste
        </button>
      </div>
      <NameDialog
        open={creating}
        title="Nouvelle liste"
        label="Nom de la liste"
        placeholder="ex. Week-end à Lyon, Trail, Ski"
        submitLabel="Créer"
        onClose={() => setCreating(false)}
        onSubmit={(name) => {
          const id = newId();
          dispatch({ type: 'category/add', id, name });
          announce(`Liste ${name} créée`);
          navigate(href.category(id));
        }}
      />
    </Layout>
  );
}
