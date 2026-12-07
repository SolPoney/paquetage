# 06 — Accessibilité (RGAA 4.1.2)

L'app est une interface web dans une WebView : le **RGAA** (WCAG 2.1 AA) s'applique au contenu.
Le RAAM (référentiel mobile) est cité pour ce qui touche au conteneur natif (icône, orientation, taille de texte système).
Objectif : **conformité totale** sur les critères applicables. Statut actuel : **auto-évaluation**,
tests automatisés verts, tests manuels TalkBack à finaliser sur appareil (protocole plus bas).

## Grille par thématique

Légende : **C** conforme · **NA** non applicable · **À vérifier** = test manuel sur appareil requis.

| # | Thématique | Statut | Comment |
|---|------------|--------|---------|
| 1 | Images | C | Icônes décoratives en `aria-hidden` (⚙ ← ⋮ ⋯ ×) doublées d'un texte `sr-only`. Barres `<progress>` masquées : le texte « 23 sur 41 » porte l'information. Wireframe SVG : `role="img"` + `<title>`/`<desc>`. |
| 2 | Cadres | NA | Aucun iframe. |
| 3 | Couleurs | C | Aucune info par la couleur seule (objet coché = case + barré ; « à acheter » = texte). Contrastes mesurés ci-dessous. |
| 4 | Multimédia | NA | — |
| 5 | Tableaux | NA | Aucun tableau de données dans l'app. |
| 6 | Liens | C | Intitulés explicites ; carte de catégorie = un seul lien « Australie, 23 sur 41 dans le sac ». |
| 7 | Scripts | C | Composants natifs ; sections repliables = bouton de divulgation dans le `h2` (`aria-expanded`, `aria-controls`) ; cases rondes = `<input type=checkbox>` natif restylé (sémantique intacte, rendu système en contraste élevé) ; menus = boutons de divulgation (`aria-expanded`, `aria-controls`, Échap, retour du focus) ; changements de contexte uniquement à l'initiative de l'utilisateur ; messages de statut en `role="status"` (7.5). |
| 8 | Éléments obligatoires | C | `lang="fr"`, doctype, titre de page unique par écran (8.6) mis à jour à chaque navigation. |
| 9 | Structuration | C | Un `h1` par écran, `h2` par section, `<section aria-labelledby>`, listes `ul/li`, `<header>`/`<main>`. |
| 10 | Présentation | C / À vérifier | Focus visible 3 px contrasté (10.7), unités `rem`, zoom 200 % et texte système agrandi sans perte (10.4), reflow 320 px (10.11), `forced-colors` géré. **À vérifier** : police système Android à 200 %. |
| 11 | Formulaires | C | Chaque champ a un `<label for>` (11.1/11.2), obligatoires signalés (11.10 : astérisque + phrase d'explication), erreurs liées par `aria-describedby` + `aria-invalid`, focus sur le premier champ en erreur, format attendu indiqué (« entre 1 et 999 »), groupe de thème en `fieldset/legend` (11.5/11.6), confirmation avant import destructeur (11.12). |
| 12 | Navigation | C | Pas de piège clavier (`<dialog>` natif), ordre de tabulation logique, focus déplacé sur le `h1` au changement d'écran, focus préservé quand un objet disparaît du filtre ou est supprimé. Une seule page par vue → 12.1 (deux systèmes de navigation) NA pour une app à 3 écrans. |
| 13 | Consultation | C | Pas de limite de temps : le bandeau « Annuler » ne disparaît pas tout seul (13.1). Orientation portrait par défaut, sans blocage dans la WebView (13.9). Pas de mouvement automatique ; `prefers-reduced-motion` respecté. Aucun geste complexe : pas de swipe ni de glisser-déposer (13.10/13.11, WCAG 2.5.7). |

## Contrastes mesurés (WCAG 1.4.3 / 1.4.11)

| Paire | Clair | Sombre | Seuil |
|-------|------:|-------:|------:|
| Texte / fond | 15.7 | 15.3 | 4.5 |
| Texte secondaire / surface | 7.5 | 8.0 | 4.5 |
| Barre de titre | 12.3 | 10.2 | 4.5 |
| Étiquette « À acheter » | 9.7 | 9.1 | 4.5 |
| Message d'erreur | 7.8 | 7.0 | 4.5 |
| Bordures de champs | 4.2 | 5.3 | 3 |
| Indicateur de focus | 4.8 | 10.8 | 3 |

(Calcul : formule de luminance relative WCAG, script dans l'historique du projet.)

## Bonnes pratiques mobiles au-delà du RGAA
- Cibles tactiles ≥ 44 × 44 px (WCAG 2.5.8 AAA visé) ; la ligne entière d'un objet coche la case.
- Action principale en bas d'écran, accessible au pouce.
- Annonces sobres : TalkBack lit déjà l'état d'une case ; on n'annonce que les jalons (« Section complète », « Tout est dans le sac ! »).

## Tests automatisés (en CI, bloquants)
- `eslint-plugin-jsx-a11y` en mode **strict**.
- **axe-core** (WCAG 2.0/2.1/2.2 A & AA + bonnes pratiques) sur chaque écran, y compris dialogue ouvert (`tests/app.test.tsx`).
- Tests de comportement : nom accessible des cases, focus après filtrage, menu fermable par Échap, erreurs liées aux champs.

## Protocole de test manuel (à faire sur le Pixel avant de partir : 15 min)

1. **TalkBack** (Réglages › Accessibilité) : ouvrir Australie, parcourir au balayage ; chaque objet doit être lu
   « Nom, quantité N, À acheter, case à cocher, non cochée » puis la note.
2. Double-tap pour cocher : l'état change, la progression est à jour en revenant dessus.
3. Activer « seulement ce qui manque », cocher : le focus passe à l'objet suivant, pas en haut de page.
4. Ajouter un objet sans nom : l'erreur est annoncée et le focus revient dans le champ.
5. **Taille de police** Android au maximum + **zoom d'affichage** max : rien ne se chevauche ni ne se coupe.
6. **Clavier Bluetooth** (ou version web sur ordinateur) : tout est atteignable à Tab, Échap ferme menus et dialogues.
7. Thème sombre + « Couleurs inversées » / « Correction des couleurs » : tout reste lisible.

Toute anomalie → ticket « Défaut d'accessibilité » (gabarit GitHub fourni).

## Déclaration d'accessibilité
Intégrée à l'app (Réglages › Déclaration d'accessibilité) — statut « partiellement conforme » tant que
l'audit manuel complet n'est pas fait ; à passer « totalement conforme » ensuite.
