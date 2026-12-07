# 03 — Architecture et décisions (ADR)

## Vue d'ensemble

```
┌──────────────── APK Android (Capacitor) ────────────────┐
│  WebView  https://localhost  (fichiers embarqués)        │
│  ┌──────────────── App React ─────────────────────────┐  │
│  │ screens/  Home · CategoryView · Settings · A11y     │  │
│  │ components/  Dialog · Forms · ActionsMenu · Layout  │  │
│  │ store.tsx  (useReducer + annonces + annulation)     │  │
│  │ domain/  schema (zod) · reducer (pur) · progress    │  │
│  │ storage.ts  localStorage ⇄ validation schéma        │  │
│  └─────────────────────────────────────────────────────┘  │
│  Plugins natifs : Filesystem (cache) + Share (export)    │
└──────────────────────────────────────────────────────────┘
   Même build → GitHub Pages (PWA hors ligne, service worker)
```

Le cœur métier (`src/domain`) ne connaît ni React ni Android : il est testé seul, en millisecondes.

---

### ADR-001 — Capacitor + React plutôt que Kotlin natif ou React Native
- **Contexte** : APK demandé, deadline de 3 jours, développeur formé au web (React) à la Wild Code School.
- **Décision** : app web React + TypeScript, encapsulée en APK par **Capacitor**.
- **Pourquoi** : réutilise les compétences existantes ; le même code donne une version web installable ;
  l'accessibilité web (RGAA) est maîtrisée et outillée (axe-core), là où l'accessibilité native demanderait
  d'apprendre un autre référentiel (RAAM) et d'autres outils.
- **Prix à payer** : APK plus lourd qu'en Kotlin (~4 Mo), rendu WebView. Acceptable pour une liste.

### ADR-002 — Pas de backend, stockage local
- **Décision** : `localStorage` dans la WebView, sauvegarde automatique, export/import JSON manuel.
- **Pourquoi** : zéro serveur = zéro fuite côté serveur, zéro coût, fonctionne en avion.
  Volume minuscule (quelques Ko).
- **Limite assumée** : pas de synchro entre le Pixel et le Fairphone → export/import (feuille de partage Android).
  Synchro réelle = v2, et seulement chiffrée de bout en bout.
- **Évolution prévue** : passer au plugin `@capacitor/preferences` (stockage natif) si la WebView venait à être purgée.

### ADR-003 — Schéma zod unique comme frontière de confiance
- Tout ce qui entre (localStorage, fichier importé) passe par `StateSchema.safeParse`.
  Les types TypeScript en sont dérivés : impossible que le type et la validation divergent.
- Données illisibles : **mises de côté** (`paquetage:corrupt`), jamais écrasées en silence.

### ADR-004 — Reducer pur + actions typées
- Union discriminée `Action`, `switch` exhaustif vérifié par TypeScript.
- Annulation triviale : on garde l'instantané précédent (`destructive()` dans le store).

### ADR-005 — Routage par hash
- `#/c/:id` : fonctionne sans configuration serveur (Pages) et dans la WebView ; le bouton retour Android suit l'historique.

### ADR-006 — Pas de bibliothèque de composants
- Éléments HTML natifs (`<dialog>`, `<input type=checkbox>`, `<progress>`, `<fieldset>`) :
  accessibles par défaut, rien à surcharger, et compatibles avec une CSP sans `unsafe-inline`.

## Arborescence

```
src/
  domain/        schéma, reducer, progression, modèle Australie (aucune dépendance UI)
  components/    briques d'interface accessibles
  screens/       un fichier par écran
  store.tsx      état global, persistance, annonces aria-live, annulation
  storage.ts     lecture/écriture/validation, import/export
  exportFile.ts  export web (téléchargement) ou natif (partage Android)
tests/           unitaires (domaine, stockage) + intégration UI + axe-core
android/         projet natif généré par Capacitor (versionné, durci)
docs/            ce dossier
.github/         CI, APK, Pages, CodeQL, Dependabot, gabarits
```
