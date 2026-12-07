import { useEffect, useRef, type ReactNode } from 'react';
import { useStore } from '../store';

interface Props {
  title: string;
  back?: { href: string; label: string };
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Gabarit commun : titre de page unique (RGAA 8.6), h1 focalisé au changement
 * d'écran pour que TalkBack annonce la nouvelle vue, zone d'annonces, bandeau d'annulation.
 */
export function Layout({ title, back, actions, children }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const { message, undo, runUndo, dismissUndo } = useStore();

  useEffect(() => {
    document.title = `${title} — Paquetage`;
    h1.current?.focus({ preventScroll: false });
  }, [title]);

  return (
    <>
      <header className="topbar">
        {back && (
          <a className="icon-btn back" href={back.href}>
            <span aria-hidden="true">←</span>
            <span className="sr-only">{back.label}</span>
          </a>
        )}
        <h1 ref={h1} tabIndex={-1}>
          {title}
        </h1>
        {actions}
      </header>
      <main>{children}</main>
      {undo && (
        <div className="undo" role="region" aria-label="Annulation">
          <p>{undo.label}</p>
          <button type="button" className="btn" onClick={runUndo}>
            Annuler
          </button>
          <button type="button" className="icon-btn" onClick={dismissUndo}>
            <span aria-hidden="true">×</span>
            <span className="sr-only">Fermer le bandeau d’annulation</span>
          </button>
        </div>
      )}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </>
  );
}
