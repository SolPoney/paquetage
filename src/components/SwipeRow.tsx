import { useRef, useState, type ReactNode } from 'react';
import { TrashIcon } from './ActionsMenu';

/**
 * Ligne d'objet qu'on peut glisser vers la gauche pour la supprimer.
 * C'est un RACCOURCI : la même action reste disponible dans la feuille d'options,
 * seule voie utilisable au clavier et avec TalkBack (RGAA 7.1, WCAG 2.5.1).
 */
export function SwipeRow({ className, onSwipe, children }: { className: string; onSwipe: () => void; children: ReactNode }) {
  const li = useRef<HTMLLIElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const axis = useRef<'h' | 'v' | null>(null);
  const offset = useRef(0);
  const swallowClick = useRef(false);
  const [dx, setDx] = useState(0);
  const [armed, setArmed] = useState(false);

  const threshold = () => Math.max(80, (li.current?.offsetWidth ?? 0) * 0.35);
  const reset = () => {
    start.current = null;
    axis.current = null;
    offset.current = 0;
    setDx(0);
    setArmed(false);
  };

  const classes = [className, dx ? 'swiping' : '', armed ? 'armed' : ''].filter(Boolean).join(' ');

  return (
    <li
      ref={li}
      className={classes}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        start.current = { x: e.clientX, y: e.clientY };
        axis.current = null;
        swallowClick.current = false;
      }}
      onPointerMove={(e) => {
        if (!start.current) return;
        const ddx = e.clientX - start.current.x;
        const ddy = e.clientY - start.current.y;
        if (!axis.current) {
          if (Math.abs(ddx) > 10 && Math.abs(ddx) > Math.abs(ddy) * 1.5) {
            axis.current = 'h';
            try {
              li.current?.setPointerCapture?.(e.pointerId);
            } catch {
              // Pointeur déjà relâché : le glissé continue sans capture.
            }
          } else if (Math.abs(ddy) > 10) {
            axis.current = 'v'; // défilement vertical : on laisse faire la page
          }
        }
        if (axis.current === 'h') {
          swallowClick.current = true;
          offset.current = Math.min(0, ddx);
          setDx(offset.current);
          setArmed(-offset.current >= threshold());
        }
      }}
      onPointerUp={() => {
        const swiped = axis.current === 'h' && -offset.current >= threshold();
        reset();
        if (swiped) onSwipe();
      }}
      onPointerCancel={reset}
      // Un glissé ne doit pas cocher la case par le clic qui le termine.
      onClickCapture={(e) => {
        if (swallowClick.current) {
          e.preventDefault();
          e.stopPropagation();
          swallowClick.current = false;
        }
      }}
    >
      <div className="swipe-bg" aria-hidden="true">
        <TrashIcon />
        Supprimer
      </div>
      <div className="item-row" style={dx ? { transform: `translateX(${dx}px)` } : undefined}>
        {children}
      </div>
    </li>
  );
}
