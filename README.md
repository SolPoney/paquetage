# Paquetage

Listes de bagages par catégorie, pour Android. Hors ligne, sans compte, accessible (RGAA).
Une catégorie **Australie** est fournie au premier lancement.

<p align="center"><img src="docs/icon-1024.png" width="96" alt=""></p>

## Fonctionnalités
- Catégories › sections › objets (quantité, note, « à acheter »)
- Une touche pour cocher ; progression par catégorie et section ; « afficher seulement ce qui manque »
- « Refaire le sac » (tout décocher), dupliquer une catégorie comme modèle
- Suppression annulable, réorganisation par boutons (pas de glisser-déposer)
- Export / import d'une sauvegarde (feuille de partage Android → Drive, autre téléphone…)
- Thème clair / sombre, compatible TalkBack, gros caractères, clavier

## Installer sur le téléphone

**APK (Pixel, Fairphone)** — après la mise en place GitHub ([docs/04](docs/04-git-github.md)) :
1. Onglet *Releases* du dépôt → télécharger `paquetage-x.y.z.apk` sur le téléphone.
2. L'ouvrir ; Android demande d'autoriser l'installation depuis le navigateur/Fichiers → *Autoriser*.
3. Pour mettre à jour : installer le nouvel APK par-dessus (même clé de signature → listes conservées).

**Version web installable** : ouvrir `https://<utilisateur>.github.io/paquetage/` dans Chrome › menu ⋮ › *Installer l'application*.
Chrome génère une vraie app Android (WebAPK), utilisable hors ligne.

## Développer

```bash
npm ci
npm run dev          # http://localhost:5173
npm test             # tests unitaires, intégration, axe-core
npm run lint && npm run typecheck
npm run build        # build web (dist/)
npm run android:apk  # APK debug en local (nécessite Android SDK + JDK 21)
```

## Documentation
| | |
|---|---|
| [01 — Cadrage, user stories](docs/01-cadrage.md) | [04 — Flux Git / GitHub](docs/04-git-github.md) |
| [02 — UX & wireframes](docs/02-ux-wireframes.md) | [05 — Sécurité](docs/05-securite.md) |
| [03 — Architecture (ADR)](docs/03-architecture.md) | [06 — Accessibilité RGAA](docs/06-accessibilite-rgaa.md) |

Stack : React 19 · TypeScript (strict) · Vite · Zod · Capacitor 8 · Vitest + Testing Library + axe-core · GitHub Actions.

Licence MIT.
