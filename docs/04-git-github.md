# 04 — Flux Git / GitHub

## Modèle : GitHub Flow (et pas Git Flow)

Une seule branche longue, `main`, **toujours livrable**. Tout le reste passe par une branche courte + une PR.
Git Flow (`develop`, `release/*`, `hotfix/*`) sert des équipes qui maintiennent plusieurs versions en parallèle ;
pour un développeur seul avec une app qui se met à jour d'un tag, c'est de la cérémonie sans bénéfice.

```
main  ●──────●──────────●──────────●───────── (tag v1.0.0 → APK publié)
       \    /  \        /  \       /
        ●──●    ●──●──●     ●─────●
   chore/scaffold  feat/listes   feat/donnees …
```

## Conventions

**Branches** : `type/description-courte` — `feat/filtre-manquants`, `fix/focus-dialogue`, `docs/rgaa`, `chore/deps`.

**Commits** : [Conventional Commits](https://www.conventionalcommits.org/fr/)
```
feat(liste): masquer les objets déjà dans le sac
fix(a11y): rendre le focus après suppression d'un objet
docs: grille RGAA
chore(deps): bump vite
```
`feat` → version mineure, `fix` → corrective, `!` ou `BREAKING CHANGE:` → majeure.

**Versions** : SemVer, tag annoté `vX.Y.Z` sur `main`. Le tag déclenche la construction de l'APK et la release GitHub.

## Le cycle d'une fonctionnalité

```bash
git switch main && git pull
git switch -c feat/a-acheter              # 1. branche courte
# … code + tests …
git add -p                                 # 2. commits petits et relus
git commit -m "feat(objet): marquer un objet « à acheter »"
git push -u origin feat/a-acheter
gh pr create --fill                        # 3. PR : la CI tourne, checklist du gabarit
gh pr merge --squash --delete-branch       # 4. fusion quand tout est vert
git switch main && git pull
```

Livrer :
```bash
# mettre à jour CHANGELOG.md + "version" dans package.json, puis :
git commit -am "chore(release): v1.0.1"
git tag -a v1.0.1 -m "v1.0.1"
git push --follow-tags                      # → APK signé dans Releases
```

## Mise en place sur GitHub (une fois, ~10 min)

```bash
cd paquetage
gh auth login
gh repo create paquetage --public --source=. --push   # pousse main
git push origin --all && git push origin --tags        # branches de l'historique
```

Puis, dans **Settings** du dépôt :

| Réglage | Valeur |
|---------|--------|
| Pages › Source | **GitHub Actions** |
| Branches › Ruleset sur `main` | PR obligatoire, status check « Lint, types, tests, build » requis, pas de force-push, historique linéaire |
| General › Pull Requests | Autoriser uniquement *Squash merge*, supprimer la branche après fusion |
| Advanced Security | Dependabot alerts + security updates, Secret scanning + **Push protection**, CodeQL (déjà en workflow) |

**Public ou privé ?** Public : Actions et Pages gratuits, bon pour le portfolio. Le dépôt ne contient
**aucune donnée personnelle** (le modèle Australie est volontairement générique) ; vos vraies listes restent sur le téléphone.

## Clé de signature (indispensable avant d'installer pour de vrai)

Android refuse de mettre à jour une app signée avec une autre clé. Les APK *debug* de la CI changent de clé
à chaque build → il faudrait désinstaller (et perdre ses listes) à chaque mise à jour.

```bash
sudo apt install openjdk-21-jre-headless   # fournit keytool
./scripts/create-keystore.sh               # crée la clé chez vous + l'envoie en secrets GitHub
```

La clé ne quitte votre machine que chiffrée dans les *Secrets* GitHub ; elle n'est jamais dans le dépôt
(`.gitignore` bloque `*.jks`). Sauvegardez le fichier `.jks` et son mot de passe (Bitwarden).

## Workflows

| Fichier | Déclencheur | Rôle |
|---------|-------------|------|
| `ci.yml` | PR + push `main` | lint, types, tests (dont axe), build, `npm audit` (prod) |
| `android.yml` | push `main`, tag `v*`, manuel | APK signé (si clé) ou debug ; release GitHub sur tag |
| `pages.yml` | push `main` | version web installable sur GitHub Pages |
| `codeql.yml` | PR, `main`, hebdo | analyse statique de sécurité (JS/TS + workflows) |
| `dependabot.yml` | hebdo / mensuel | mises à jour npm, actions, Gradle |

Durcissement suivant (v1.1) : épingler chaque action par SHA de commit plutôt que par tag `@v4`.
