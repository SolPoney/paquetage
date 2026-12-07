# 05 — Sécurité

## Ce qu'on protège, contre qui

| Actif | Sensibilité | Remarque |
|-------|-------------|----------|
| Listes de bagages | Faible à moyenne | Peut révéler un voyage (dates d'absence du domicile). **Ne jamais y noter** de numéro de passeport, de carte ou de code. |
| Clé de signature Android | **Critique** | Qui la possède peut publier une « mise à jour » piégée de l'app. |
| Chaîne de build (dépendances, CI) | Élevée | Une dépendance compromise s'exécute dans l'app. |

Pas de serveur, pas de compte, pas de mot de passe utilisateur : les attaques classiques
(fuite de base, vol de session, injection SQL) n'ont tout simplement pas de cible.

## Modèle de menace (STRIDE, version courte)

| Menace | Scénario | Mesure |
|--------|----------|--------|
| **S**poofing | Fausse « mise à jour » de l'APK | Signature release avec clé privée hors dépôt ; Android refuse une signature différente. |
| **T**ampering | Fichier de sauvegarde forgé (JSON géant, script, `__proto__`) | Taille max 1 Mo, `JSON.parse` + **schéma zod strict** (longueurs, types, bornes, clés inconnues retirées) ; rien n'est appliqué si invalide ; confirmation avant remplacement. Testé (`tests/storage.test.ts`). |
| **T**ampering | XSS via un nom d'objet | Rendu React (échappement automatique) ; `innerHTML` / `dangerouslySetInnerHTML` / `eval` **interdits par ESLint** ; CSP sans `unsafe-inline`. |
| **R**epudiation | — | Sans objet (mono-utilisateur, local). |
| **I**nformation disclosure | Téléphone perdu | Verrouillage d'écran Android + chiffrement natif du stockage. Sauvegarde Android chiffrée (allowBackup assumé, cf. ci-dessous). |
| **I**nformation disclosure | Exfiltration par une dépendance | CSP `connect-src 'self'` : le code web ne peut joindre aucun serveur ; `npm audit` + Dependabot + CodeQL. |
| **D**enial of service | Données locales corrompues | Données illisibles mises de côté, jamais écrasées ; l'app redémarre sur une liste saine et le signale. |
| **E**levation of privilege | Plugin natif abusé | 2 plugins seulement (Filesystem limité au cache, Share) ; aucune permission Android hors INTERNET. |

## Mesures en place

### Application web
- **Content-Security-Policy** injectée au build (`vite.config.ts`) :
  `default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'`.
  Conséquence : aucun style inline dans le code (barres de progression = `<progress>` natif).
- `referrer` désactivé, aucune police ou image externe, aucun traceur, aucune analytics.
- Validation à la frontière (`src/domain/schema.ts`), types dérivés du schéma.

### Android (`android/`)
- `usesCleartextTraffic="false"`, `allowMixedContent: false`, débogage WebView désactivé.
- Aucune permission hors `INTERNET` (exigée par la WebView Capacitor pour servir les fichiers locaux ; neutralisée par la CSP).
- `FileProvider` non exporté ; export écrit dans le **cache privé** puis partagé explicitement par l'utilisateur.
- `allowBackup="true"` **assumé** : pour un voyage de 5 semaines, perdre ses listes avec le téléphone est un risque
  plus probable qu'une attaque sur une sauvegarde Google chiffrée. Décision réversible.
- Signature : variables d'environnement uniquement ; `*.jks`, `keystore.properties` dans `.gitignore`.

### Chaîne d'approvisionnement
- Versions **exactes** dans `package.json` + `package-lock.json` (`npm ci` en CI).
- `npm audit --omit=dev --audit-level=high` bloquant en CI : **0 vulnérabilité** dans le code livré.
- `overrides` : `tar` forcé en 8.1.5 (vulnérabilités de la 7.x tirée par `@capacitor/cli`).
- Risque accepté et suivi : 4 alertes *modérées* sur `glob`/`minimatch` via `workbox-build` — outil de build uniquement,
  qui ne lit que nos propres fichiers `dist/` ; non embarqué dans l'APK. À lever dès que Workbox publie un correctif (Dependabot).
- CodeQL (JS/TS + workflows), Secret scanning + Push protection, permissions minimales par workflow
  (`contents: read`, `write` seulement pour le job de release).

## Correspondance OWASP MASVS (niveau L1)

| Contrôle | Statut |
|----------|--------|
| MASVS-STORAGE-1 (données sensibles) | Pas de donnée sensible par conception ; avertissement dans la doc |
| MASVS-STORAGE-2 (fuites) | Pas de logs, pas de presse-papiers, export uniquement sur action explicite |
| MASVS-CRYPTO | Sans objet (pas de secret applicatif) |
| MASVS-AUTH | Sans objet (pas de compte) |
| MASVS-NETWORK-1 | Aucun trafic ; cleartext interdit |
| MASVS-PLATFORM-1/2 | Pas d'IPC exposée ; WebView sans contenu distant, sans débogage |
| MASVS-CODE-3 (dépendances) | Audit, Dependabot, versions figées |
| MASVS-CODE-4 (entrées) | Schéma strict + limite de taille sur l'import |
| MASVS-RESILIENCE | Hors périmètre (pas d'enjeu anti-rétro-ingénierie) |

## À faire (v1.1)
- Épingler les actions GitHub par SHA.
- Tester le retrait de la permission `INTERNET` sur appareil réel (gain symbolique, à valider).
- `dataExtractionRules` (Android 12+) pour exclure le cache de la sauvegarde.
