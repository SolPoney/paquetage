# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) · versions : [SemVer](https://semver.org/lang/fr/).

## [1.1.0] — 2026-12-08
### Modifié
- Refonte visuelle : cartes avec anneau de progression, sections en cartes **repliables** (« Tout replier »),
  sections complètes repliées et marquées « ✓ Prêt », cases rondes, menus plus discrets.
- Vocabulaire : « listes » (Australie, Check-list voyage…) qui contiennent des sections.
### Ajouté
- Import : choix entre **ajouter** les listes du fichier ou **tout remplacer**.

## [1.0.0] — 2026-12-08
### Ajouté
- Catégories, sections et objets (quantité, note, « à acheter »), avec modification, déplacement et suppression annulable.
- Case à cocher par objet, progression par catégorie et par section, filtre « seulement ce qui manque ».
- « Refaire le sac » (tout décocher) et duplication d'une catégorie comme modèle.
- Catégorie **Australie** pré-remplie au premier lancement.
- Export / import d'une sauvegarde JSON validée ; feuille de partage Android dans l'APK.
- Thème clair / sombre / système.
- APK Android (Capacitor), version web installable hors ligne (PWA).
### Sécurité
- CSP stricte, validation de schéma de toute donnée entrante, aucune permission Android hors INTERNET.
### Accessibilité
- Auto-évaluation RGAA 4.1.2, tests axe-core en CI, déclaration d'accessibilité dans l'app.
