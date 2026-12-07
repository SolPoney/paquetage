import type { Category } from './schema';
import { newId } from './reducer';

type SeedItem = string | [name: string, opts: { qty?: number; note?: string; toBuy?: boolean }];

/**
 * Modèle « Australie » : été austral (déc.–janv.), voyage en sac à dos uniquement,
 * pratique de la course à pied. Volontairement générique : aucune donnée personnelle
 * (dates, numéros, banque) n'est versionnée dans le dépôt.
 */
const AUSTRALIE: Record<string, SeedItem[]> = {
  'Documents & argent': [
    ['Passeport', { note: 'Valide pendant tout le séjour' }],
    ['eVisitor', { note: 'Lié au passeport ; garder la confirmation hors ligne' }],
    ['Attestation d’assurance voyage', { note: 'Version anglaise + numéro d’assistance 24/24' }],
    ['Carte d’alerte médicale en anglais', {}],
    ['Copies des documents', { note: 'Papier + hors ligne sur le téléphone' }],
    ['Cartes bancaires', { qty: 2, note: 'Paiement hors Europe activé, rangées séparément' }],
    ['Billets et réservations hors ligne', {}],
    ['Stylo', { note: 'Pour la carte d’arrivée (Incoming Passenger Card)' }],
  ],
  Électronique: [
    'Téléphone principal + chargeur',
    ['Deuxième téléphone', { note: 'eSIM installée et testée avant le départ' }],
    ['Câbles USB-C', { qty: 2 }],
    ['Adaptateur prise type I', { qty: 2, note: 'Prises australiennes, 230 V', toBuy: true }],
    ['Batterie externe', { note: 'En cabine uniquement' }],
    'Écouteurs',
    'Montre GPS + câble',
    'Liseuse + câble',
  ],
  'Vêtements (été austral)': [
    ['T-shirts respirants', { qty: 4 }],
    ['Shorts', { qty: 2 }],
    'Pantalon léger',
    ['Sous-vêtements', { qty: 5 }],
    ['Chaussettes', { qty: 5 }],
    ['Polaire', { note: 'Avion, soirées fraîches, côtes venteuses' }],
    'Veste coupe-vent / pluie',
    'Maillot de bain',
    ['Tenue un peu habillée', { note: 'Noël, Nouvel An' }],
    'Sandales ou tongs',
  ],
  'Soleil & santé': [
    ['Chapeau à bord large', { note: 'UV très forts en été' }],
    'Lunettes de soleil',
    ['Crème solaire SPF 50+', { toBuy: true, note: 'Facile à trouver sur place' }],
    ['Répulsif anti-insectes', { toBuy: true }],
    ['Traitements personnels + ordonnance en anglais', { note: 'Dans l’emballage d’origine, en cabine' }],
    ['Trousse de secours', { note: 'Pansements, ampoules, antidouleur' }],
    'Trousse de toilette',
    ['Gourde', { note: 'Vide au passage de la sécurité' }],
  ],
  'Course à pied': [
    ['Chaussures de trail', { note: 'Nettoyées : aucune terre (contrôle biosécurité à l’arrivée)' }],
    'Tenues de course',
    'Casquette',
    'Ceinture ou gilet d’hydratation',
    'Lampe frontale',
  ],
  'Sac & confort': [
    'Sac à dos',
    'Sac de jour pliable',
    'Cadenas',
    'Serviette microfibre',
    ['Sacs étanches / zip', { qty: 3 }],
    ['Bouchons d’oreilles + masque', { note: 'Avion, train de nuit, auberges' }],
  ],
  'Avant de partir': [
    'Télécharger les cartes hors ligne',
    'Enregistrer contact d’urgence et numéro d’assistance',
    ['Ne pas emporter de nourriture', { note: 'Sinon la déclarer : biosécurité très stricte' }],
    ['Exporter une sauvegarde Paquetage', { note: 'Réglages › Exporter, puis l’envoyer sur l’autre téléphone' }],
  ],
};

export function buildAustralia(): Category {
  return {
    id: newId(),
    name: 'Australie',
    hidePacked: false,
    updatedAt: Date.now(),
    sections: Object.entries(AUSTRALIE).map(([name, items]) => ({
      id: newId(),
      name,
      items: items.map((raw) => {
        const [itemName, opts] = typeof raw === 'string' ? [raw, {}] : raw;
        return {
          id: newId(),
          name: itemName,
          qty: opts.qty ?? 1,
          note: opts.note ?? '',
          packed: false,
          toBuy: opts.toBuy ?? false,
        };
      }),
    })),
  };
}
