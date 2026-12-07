# 02 — UX : parcours et wireframes

![Wireframes](wireframes/wireframes.svg)

## Arborescence

```
Accueil (catégories)
├── Catégorie  ── dialogue Objet (ajout / modification)
│             └── dialogue Section, menu catégorie (renommer, dupliquer, refaire le sac, supprimer)
└── Réglages  ── export / import, thème, ajouter le modèle Australie, déclaration d'accessibilité
```

Navigation par **hash** (`#/`, `#/c/:id`, `#/reglages`) : le bouton « retour » d'Android
fonctionne nativement, chaque écran a son propre titre de page, et ça marche aussi bien
dans l'APK (WebView) que sur GitHub Pages sans configuration serveur.

## Choix d'interaction (et pourquoi)

| Choix | Raison |
|-------|--------|
| La ligne entière est le `<label>` de la case | Cible tactile maximale, et TalkBack lit « Passeport, case à cocher, cochée » sans rien inventer. |
| Pas de glisser-déposer | Inaccessible au lecteur d'écran et aux mains qui tremblent. Boutons « Monter / Descendre » à la place (RGAA 7.1, WCAG 2.5.7). |
| Pas de swipe pour supprimer | Geste caché, destructeur, non découvrable. Suppression via menu + bandeau « Annuler » 6 s. |
| Filtre « ce qui manque » en case à cocher | État persistant et explicite, pas un onglet ambigu. |
| `<dialog>` natif | Gestion du focus et de Échap fournie par le navigateur — moins de code, moins de bugs. |
| Progression textuelle **et** barre | La barre seule ne serait pas perçue par tous ; le texte « 23 sur 41 » est la source de vérité. |
| Annonces en zone `aria-live` polie | Confirmations (« Objet ajouté », « Sac refait ») sans voler le focus. |

## Design system minimal

- Police système, 16 px minimum pour le corps, unités `rem` (zoom 200 % sans perte).
- Couleurs : contrastes ≥ 4.5:1 texte, ≥ 3:1 composants (vérifiés, voir 06-accessibilite).
- Thème clair/sombre suivant le système, forçable dans les réglages.
- Cibles tactiles ≥ 44 × 44 px. Espacement 8 px.
- `prefers-reduced-motion` respecté (aucune animation essentielle).
