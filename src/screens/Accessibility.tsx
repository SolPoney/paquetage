import { Layout } from '../components/Layout';
import { href } from '../router';

export function Accessibility() {
  return (
    <Layout title="Déclaration d’accessibilité" back={{ href: href.settings, label: 'Retour aux réglages' }}>
      <div className="panel prose">
        <p>
          Paquetage s’engage à être accessible conformément au Référentiel général d’amélioration de l’accessibilité
          (RGAA 4.1.2), qui transpose les WCAG 2.1 niveau AA.
        </p>
        <h2>État de conformité</h2>
        <p>
          <strong>Partiellement conforme</strong> : auto-évaluation réalisée par le développeur (grille, tests
          automatisés axe-core et tests manuels avec TalkBack et au clavier). Aucun audit externe n’a encore été mené.
        </p>
        <h2>Technologies utilisées</h2>
        <p>HTML5, CSS, JavaScript (React), WAI-ARIA, encapsulé dans une application Android (WebView).</p>
        <h2>Limites connues</h2>
        <ul>
          <li>Pas de réorganisation par glisser-déposer : remplacée par des boutons « Monter » et « Descendre ».</li>
          <li>Audit externe à réaliser.</li>
        </ul>
        <h2>Retour d’information</h2>
        <p>Pour signaler un défaut d’accessibilité, ouvrez un ticket sur le dépôt GitHub du projet.</p>
      </div>
    </Layout>
  );
}
