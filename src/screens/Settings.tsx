import { useId, useRef, useState, type ChangeEvent } from 'react';
import { ConfirmDialog } from '../components/Forms';
import { Layout } from '../components/Layout';
import type { State, Theme } from '../domain/schema';
import { buildAustralia } from '../domain/seed';
import { exportTextFile } from '../exportFile';
import { href } from '../router';
import { MAX_IMPORT_BYTES, parseBackup, toBackup } from '../storage';
import { useStore } from '../store';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'Comme le téléphone' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

export function Settings() {
  const { state, dispatch, announce } = useStore();
  const [pending, setPending] = useState<State | null>(null);
  const [importError, setImportError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const fileId = useId();

  const doExport = async () => {
    const day = new Date().toISOString().slice(0, 10);
    try {
      await exportTextFile(`paquetage-${day}.json`, JSON.stringify(toBackup(state), null, 2));
      announce('Sauvegarde exportée');
    } catch {
      announce('Export annulé ou impossible');
    }
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_IMPORT_BYTES) return setImportError('Fichier trop volumineux (1 Mo maximum).');
    const res = parseBackup(await file.text());
    if (!res.ok) return setImportError(res.error);
    setPending(res.state);
  };

  return (
    <Layout title="Réglages" back={{ href: href.home, label: 'Retour aux catégories' }}>
      <section aria-labelledby="h-backup" className="panel">
        <h2 id="h-backup">Sauvegarde</h2>
        <p>Vos listes sont enregistrées uniquement sur ce téléphone. Exportez-les pour les garder à l’abri ou les copier sur un autre appareil.</p>
        <button type="button" className="btn block" onClick={doExport}>
          Exporter mes listes (fichier .json)
        </button>
        <div className="field">
          <label htmlFor={fileId} className="btn block file-label">
            Importer une sauvegarde…
          </label>
          <input
            ref={fileRef}
            id={fileId}
            className="file-input"
            type="file"
            accept="application/json,.json"
            onChange={onFile}
            aria-describedby={importError ? `${fileId}-err` : `${fileId}-hint`}
            aria-invalid={importError ? true : undefined}
          />
          <p id={`${fileId}-hint`} className="hint">
            L’import remplace toutes les listes actuelles, après confirmation.
          </p>
          {importError && (
            <p id={`${fileId}-err`} className="error" role="alert">
              {importError}
            </p>
          )}
        </div>
      </section>

      <section aria-labelledby="h-display" className="panel">
        <h2 id="h-display">Affichage</h2>
        <fieldset>
          <legend>Thème</legend>
          {THEMES.map((t) => (
            <div className="field check" key={t.value}>
              <input
                id={`theme-${t.value}`}
                type="radio"
                name="theme"
                value={t.value}
                checked={state.settings.theme === t.value}
                onChange={() => dispatch({ type: 'settings/theme', theme: t.value })}
              />
              <label htmlFor={`theme-${t.value}`}>{t.label}</label>
            </div>
          ))}
        </fieldset>
      </section>

      <section aria-labelledby="h-models" className="panel">
        <h2 id="h-models">Modèles</h2>
        <button
          type="button"
          className="btn block"
          onClick={() => {
            dispatch({ type: 'category/insert', category: buildAustralia() });
            announce('Catégorie Australie ajoutée');
          }}
        >
          Ajouter la liste Australie
        </button>
      </section>

      <section aria-labelledby="h-about" className="panel">
        <h2 id="h-about">À propos</h2>
        <p>Paquetage {__APP_VERSION__}. Aucune donnée ne quitte votre téléphone sans action de votre part.</p>
        <p>
          <a href={href.accessibility}>Déclaration d’accessibilité</a>
        </p>
      </section>

      <ConfirmDialog
        open={pending !== null}
        title="Remplacer toutes vos listes ?"
        body={`Le fichier contient ${pending?.categories.length ?? 0} catégorie(s). Vos listes actuelles seront remplacées. Pensez à exporter d’abord si besoin.`}
        confirmLabel="Remplacer"
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) dispatch({ type: 'state/replace', state: pending });
          announce('Sauvegarde importée');
        }}
      />
    </Layout>
  );
}
