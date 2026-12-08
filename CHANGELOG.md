# Changelog

Format : [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) · versions : [SemVer](https://semver.org/lang/fr/).

## [1.3.0] — 2026-12-08
### Ajouté
- **Recherche dans une liste** : filtre au fil de la frappe (nom, note, section), sans tenir compte
  des majuscules, accents ni apostrophes ; nombre de résultats annoncé ; « Effacer » et Échap.
### Modifié
- **Import « Compléter mes listes »** (remplace « Ajouter à mes listes ») : fusion par nom normalisé.
  Une liste du même nom est complétée au lieu d'être dupliquée ; seuls les sections et objets absents
  sont ajoutés, à la suite, dans l'ordre du fichier ; rien n'est supprimé, modifié ni décoché.
  Réimporter le même fichier ne change plus rien. Résumé annoncé (« Ajouté : 1 liste, 14 sections, 85 objets. »).

## [1.2.0] — 2026-12-08
### Corrigé
- **Impossible de supprimer un objet** : le menu d'actions, en position absolue dans une carte de section
  en `overflow: hidden` (refonte 1.1.0), était coupé ; « Supprimer » (4ᵉ action) devenait inatteignable
  sur les derniers objets d'une section. Même défaut sur le menu des sections.
- Le bouton d'options de la liste, dans l'en-tête, n'impose plus ses couleurs au contenu de la feuille.
### Modifié
- Les menus d'actions deviennent une **feuille en bas d'écran** (`<dialog>` natif) : toutes les actions
  visibles, défilement si la police système est agrandie, « Supprimer » en dernier avec icône et séparateur.
- Libellés TalkBack explicites : « Options pour Casquette », « Supprimer Casquette ».
- Cibles tactiles portées à 48 px (48 dp).
### Ajouté
- **Glisser un objet vers la gauche** pour le supprimer (raccourci ; bandeau « Annuler » identique).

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
