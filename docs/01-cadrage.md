# 01 — Cadrage produit

## Le problème

Trello fait tout, donc rien de simple pour ce cas précis : préparer un sac.
Sur téléphone, cocher un objet demande trop de gestes (ouvrir la carte, la checklist, revenir),
les listes ne se « remettent pas à zéro » pour le voyage suivant, et l'outil n'est
pas pensé pour être utilisé d'une main, debout devant un sac ouvert, sans réseau.

## Vision

> **Paquetage** : une app Android, hors ligne, qui range ce que j'emmène par voyage
> (ou par activité) et me dit en un coup d'œil ce qui manque.

Trois principes qui tranchent les débats :

1. **Un geste = une action.** Cocher un objet, c'est toucher sa ligne. Rien d'autre.
2. **Zéro réseau, zéro compte.** Les données restent sur le téléphone. Rien à pirater côté serveur parce qu'il n'y a pas de serveur.
3. **Accessible d'abord.** Lecteur d'écran (TalkBack), gros caractères, contraste, une main : c'est le cahier des charges, pas une option.

## Persona

**Thomas, 30 ans** — voyage en sac à dos uniquement, part 5 semaines en Australie,
fait aussi du trail/ultra. Deux téléphones (Pixel 6, Fairphone). Développeur en formation :
il veut aussi pouvoir lire et faire évoluer le code.

Situations d'usage :
- la veille du départ, devant le sac : cocher vite, voir ce qui manque ;
- dans le train / l'avion, sans réseau : ajouter une idée (« acheter de la crème solaire sur place ») ;
- au moment de refaire le sac pour le retour : tout décocher et recommencer ;
- avant un autre voyage : dupliquer une liste existante comme modèle.

## User stories (format INVEST, critères Gherkin)

### Épopée A — Organiser
| ID | Story | Priorité |
|----|-------|----------|
| US-01 | En tant que voyageur, je veux **créer une catégorie** (ex. « Australie », « Trail », « Week-end ») pour séparer mes préparations. | Must |
| US-02 | Je veux **découper une catégorie en sections** (Documents, Électronique, Vêtements…) pour retrouver un objet vite. | Must |
| US-03 | Je veux **ajouter un objet** avec une quantité et une note facultative. | Must |
| US-04 | Je veux **modifier ou supprimer** une catégorie, une section ou un objet, avec possibilité d'annuler une suppression. | Must |
| US-05 | Je veux **dupliquer une catégorie** pour m'en servir de modèle. | Should |
| US-06 | Je veux **réordonner** sections et objets sans glisser-déposer (boutons monter/descendre, accessibles au clavier et à TalkBack). | Could |

### Épopée B — Préparer le sac
| ID | Story | Priorité |
|----|-------|----------|
| US-10 | Je veux **cocher un objet** d'un seul toucher quand il est dans le sac. | Must |
| US-11 | Je veux voir la **progression** (ex. « 23 sur 41 ») par catégorie et par section. | Must |
| US-12 | Je veux **masquer ce qui est déjà dans le sac** pour ne voir que ce qui manque. | Must |
| US-13 | Je veux **tout décocher** (« refaire le sac ») pour le retour ou le voyage suivant. | Must |
| US-14 | Je veux **marquer un objet « à acheter »** pour distinguer ce que je dois me procurer. | Should |

### Épopée C — Mes données
| ID | Story | Priorité |
|----|-------|----------|
| US-20 | Je veux que tout **fonctionne sans réseau** et soit sauvegardé automatiquement. | Must |
| US-21 | Je veux **exporter** mes listes dans un fichier pour les sauvegarder ou les passer à l'autre téléphone. | Must |
| US-22 | Je veux **importer** ce fichier, avec un refus clair s'il est invalide. | Must |
| US-23 | Je veux retrouver une **catégorie « Australie » pré-remplie** au premier lancement. | Must (deadline jeudi) |

### Hors périmètre v1 (Won't)
Synchronisation cloud, partage multi-utilisateur, photos d'objets, rappels/notifications, poids des objets.
Chacun ajouterait un serveur, des permissions ou de la complexité sans servir la deadline.

### Critères d'acceptation — exemples

```gherkin
Fonctionnalité: Cocher un objet (US-10, US-11)
  Scénario: cocher met à jour la progression
    Étant donné la catégorie "Australie" avec 10 objets dont 0 cochés
    Quand je touche la ligne "Passeport"
    Alors "Passeport" est coché
    Et la progression affiche "1 sur 10"
    Et le lecteur d'écran annonce "Passeport, dans le sac"

Fonctionnalité: Masquer ce qui est prêt (US-12)
  Scénario: filtre "Ce qui manque"
    Étant donné 3 objets cochés sur 10
    Quand j'active "Afficher seulement ce qui manque"
    Alors je vois 7 objets
    Et une section entièrement cochée affiche "Section complète"

Fonctionnalité: Import (US-22)
  Scénario: fichier corrompu
    Quand j'importe un fichier qui n'est pas une sauvegarde Paquetage
    Alors mes données actuelles ne sont pas modifiées
    Et un message d'erreur explique pourquoi, et il est annoncé au lecteur d'écran
```

## Définition de « terminé » (DoD)

Une story est terminée quand :
- les critères d'acceptation sont couverts par un test automatisé ;
- `npm run lint`, `npm test`, `npm run build` passent en CI ;
- aucun défaut axe-core sur l'écran concerné ; parcours testé au clavier ;
- la PR est relue (auto-relecture avec la checklist du template si on est seul) ;
- le CHANGELOG est à jour.

## Planning (deadline : départ jeudi)

| Version | Contenu | Quand |
|---------|---------|-------|
| v1.0.0 | Toutes les « Must » + catégorie Australie | Avant jeudi |
| v1.1 | Duplication, « à acheter » (déjà livrés en v1.0 au final), réordonnancement | Pendant/après le voyage |
| v2 | Signature release Play-ready, widgets, partage | Plus tard |
