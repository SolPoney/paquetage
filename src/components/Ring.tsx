import type { Progress } from '../domain/progress';

const R = 20;
const C = 2 * Math.PI * R;

/** Anneau de progression purement visuel : l'information est toujours donnée en texte à côté. */
export function Ring({ packed, total, size = 56 }: Progress & { size?: number }) {
  const pct = total ? packed / total : 0;
  const done = total > 0 && packed === total;
  return (
    <svg className={done ? 'ring done' : 'ring'} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
      <circle className="ring-bg" cx="24" cy="24" r={R} />
      <circle
        className="ring-fg"
        cx="24"
        cy="24"
        r={R}
        strokeDasharray={C}
        strokeDashoffset={C * (1 - pct)}
        transform="rotate(-90 24 24)"
      />
      <text className="ring-txt" x="24" y="24" textAnchor="middle" dominantBaseline="central">
        {done ? '✓' : `${Math.round(pct * 100)}%`}
      </text>
    </svg>
  );
}
