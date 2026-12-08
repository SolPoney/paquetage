import { useEffect, useId, useRef, useState } from 'react';

export interface MenuAction {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** Action destructrice : en dernier, rouge ET icône + séparateur (pas la couleur seule, RGAA 3.1). */
  danger?: boolean;
}

/**
 * Feuille d'actions (bottom sheet) sur <dialog> natif : piège du focus, Échap et fond inerte
 * sont gérés par le navigateur. Elle est ancrée en bas de l'écran, hors de toute carte, et
 * défile si le contenu dépasse (petit écran, police système agrandie) : aucune action ne
 * peut être coupée, contrairement à l'ancien menu déroulant en position absolue.
 */
export function ActionsMenu({
  label,
  title,
  target,
  actions,
  icon = '⋯',
}: {
  /** Nom accessible du bouton déclencheur, ex. « Options pour Casquette ». */
  label: string;
  /** Titre visible de la feuille. */
  title: string;
  /** Complète le nom accessible de chaque action, ex. « Supprimer Casquette ». */
  target?: string;
  actions: MenuAction[];
  icon?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  // Toucher le fond ferme la feuille (« light dismiss » natif du <dialog>, WebView Chromium récente).
  // Le bouton « Fermer », Échap et le geste retour restent disponibles dans tous les cas.
  useEffect(() => {
    dialog.current?.setAttribute('closedby', 'any');
  }, []);

  const show = () => {
    setOpen(true);
    dialog.current?.showModal?.();
  };
  const hide = () => {
    if (dialog.current?.open) dialog.current.close();
  };
  const onClosed = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <>
      <button ref={button} type="button" className="icon-btn menu-btn" aria-haspopup="dialog" onClick={show}>
        <span aria-hidden="true">{icon}</span>
        <span className="sr-only">{label}</span>
      </button>
      <dialog
        ref={dialog}
        className="sheet"
        aria-labelledby={titleId}
        onClose={onClosed}
      >
        {open && (
          <div className="sheet-body">
            <div className="sheet-head">
              <h2 id={titleId}>{title}</h2>
              <button type="button" className="icon-btn" onClick={hide}>
                <span aria-hidden="true">×</span>
                <span className="sr-only">Fermer</span>
              </button>
            </div>
            <ul className="sheet-list">
              {actions.map((a) => (
                <li key={a.label} className={a.danger ? 'danger-row' : undefined}>
                  <button
                    type="button"
                    className={a.danger ? 'sheet-action danger-text' : 'sheet-action'}
                    disabled={a.disabled}
                    onClick={() => {
                      hide();
                      a.onSelect();
                    }}
                  >
                    {a.danger && <TrashIcon />}
                    <span>
                      {a.label}
                      {target && (
                        <>
                          {' '}
                          <span className="sr-only">{target}</span>
                        </>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </dialog>
    </>
  );
}

export function TrashIcon() {
  return (
    <svg className="sheet-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M9 3h6l1 2h4v2H4V5h4l1-2ZM6 9h12l-1 12H7L6 9Zm4 2v8h1.5v-8H10Zm3.5 0v8H15v-8h-1.5Z"
      />
    </svg>
  );
}
