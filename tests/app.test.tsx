import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { StoreProvider } from '../src/store';
import { axeViolations } from './axe';

const tree = () => (
  <StoreProvider>
    <App />
  </StoreProvider>
);

const setup = () => {
  const user = userEvent.setup();
  const view = render(tree());
  return { user, ...view };
};

const go = async (hash: string) => {
  await act(async () => {
    location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
};

const openAustralia = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('link', { name: /Australie/ }));
  await go(location.hash); // jsdom ne déclenche pas toujours hashchange au clic
  return screen.getByRole('heading', { level: 1, name: 'Australie' });
};

describe('parcours principal', () => {
  it('accueil : la catégorie Australie est là, avec sa progression lisible', async () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Mes listes' })).toHaveFocus();
    expect(screen.getByRole('link', { name: /Australie.*0 sur \d+ dans le sac/ })).toBeInTheDocument();
    expect(document.title).toBe('Mes listes — Paquetage');
  });

  it('cocher un objet met à jour la progression (US-10/11)', async () => {
    const { user } = setup();
    await openAustralia(user);
    const passeport = screen.getByRole('checkbox', { name: /^Passeport/ });
    await user.click(passeport);
    expect(passeport).toBeChecked();
    expect(screen.getByText(/^1 sur \d+ dans le sac$/)).toBeInTheDocument();
  });

  it('« seulement ce qui manque » masque les objets cochés et garde le focus (US-12)', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('checkbox', { name: 'Seulement ce qui manque' }));
    await user.click(screen.getByRole('checkbox', { name: /^Passeport/ }));
    expect(screen.queryByRole('checkbox', { name: /^Passeport/ })).not.toBeInTheDocument();
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(screen.getByRole('checkbox', { name: /^eVisitor/ })).toHaveFocus();
  });

  it('ajouter un objet via le formulaire, avec erreur si le nom est vide (US-03)', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter un objet dans Électronique' }));
    const dialog = screen.getByRole('dialog', { name: /Ajouter dans « Électronique »/ });
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    const name = within(dialog).getByRole('textbox', { name: /Nom de l’objet/ });
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Le nom est obligatoire.');
    await user.type(name, 'Clé USB');
    await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }));
    expect(screen.getByRole('checkbox', { name: /^Clé USB/ })).toBeInTheDocument();
  });

  it('supprimer puis annuler (US-04)', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Options pour Passeport' }));
    await user.click(screen.getByRole('button', { name: 'Supprimer Passeport' }));
    expect(screen.getByRole('region', { name: 'Annulation' })).toHaveTextContent('Passeport supprimé');
    expect(screen.queryByRole('checkbox', { name: /^Passeport/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByRole('checkbox', { name: /^Passeport/ })).toBeInTheDocument();
  });

  it('une section se replie et se déplie (bouton de divulgation)', async () => {
    const { user } = setup();
    await openAustralia(user);
    const toggle = screen.getByRole('button', { name: /^Électronique, 0 sur \d+ dans le sac$/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('checkbox', { name: /^Écouteurs/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tout replier' }));
    expect(screen.queryAllByRole('checkbox', { name: /^(?!Seulement)/ })).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Tout déplier' }));
    expect(screen.getByRole('checkbox', { name: /^Écouteurs/ })).toBeVisible();
  });

  it('la feuille d’options d’un objet montre toutes les actions, « Supprimer » en dernier', async () => {
    const { user } = setup();
    await openAustralia(user);
    // Dernier objet d'une section : c'est là que l'ancien menu était coupé par la carte.
    const sections = screen.getAllByRole('region').filter((r) => r.tagName === 'SECTION');
    const last = within(sections.at(-1)!).getAllByRole('button', { name: /^Options pour / }).at(-1)!;
    const name = last.textContent!.replace(/^.*Options pour /, '');
    await user.click(last);
    const sheet = screen.getByRole('dialog', { name });
    const actions = within(sheet).getAllByRole('button').filter((b) => !/Fermer/.test(b.textContent ?? ''));
    expect(actions.map((b) => b.textContent)).toEqual([
      `Modifier ${name}`,
      `Monter ${name}`,
      `Descendre ${name}`,
      `Supprimer ${name}`,
    ]);
    expect(actions.at(-1)).toBeEnabled();
    await user.click(within(sheet).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(last).toHaveFocus();
  });

  it('la feuille d’options de la liste s’ouvre et se ferme en rendant le focus', async () => {
    const { user } = setup();
    await openAustralia(user);
    const btn = screen.getByRole('button', { name: 'Options pour la liste Australie' });
    expect(btn).toHaveAttribute('aria-haspopup', 'dialog');
    await user.click(btn);
    const sheet = screen.getByRole('dialog', { name: 'Liste « Australie »' });
    expect(within(sheet).getByRole('button', { name: 'Supprimer la liste' })).toBeInTheDocument();
    await user.click(within(sheet).getByRole('button', { name: 'Fermer' }));
    expect(btn).toHaveFocus();
  });

  const swipe = (row: Element, dx: number) => {
    fireEvent.pointerDown(row, { clientX: 300, clientY: 100, pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerMove(row, { clientX: 300 + dx / 2, clientY: 101, pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerMove(row, { clientX: 300 + dx, clientY: 102, pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerUp(row, { clientX: 300 + dx, clientY: 102, pointerId: 1, pointerType: 'touch' });
  };

  it('glisser un objet vers la gauche le supprime, avec annulation', async () => {
    const { user } = setup();
    await openAustralia(user);
    const row = screen.getByRole('checkbox', { name: /^Passeport/ }).closest('li')!;
    swipe(row, -40); // trop court : rien ne se passe
    expect(screen.getByRole('checkbox', { name: /^Passeport/ })).not.toBeChecked();
    swipe(row, -200);
    expect(screen.queryByRole('checkbox', { name: /^Passeport/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.getByRole('checkbox', { name: /^Passeport/ })).toBeInTheDocument();
  });

  it('un défilement vertical ne supprime rien', async () => {
    const { user } = setup();
    await openAustralia(user);
    const row = screen.getByRole('checkbox', { name: /^Passeport/ }).closest('li')!;
    fireEvent.pointerDown(row, { clientX: 300, clientY: 100, pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerMove(row, { clientX: 200, clientY: 300, pointerId: 1, pointerType: 'touch' });
    fireEvent.pointerUp(row, { clientX: 200, clientY: 300, pointerId: 1, pointerType: 'touch' });
    expect(screen.getByRole('checkbox', { name: /^Passeport/ })).toBeInTheDocument();
  });

  it('la suppression persiste après redémarrage de l’app', async () => {
    const { user, unmount } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Options pour Passeport' }));
    await user.click(screen.getByRole('button', { name: 'Supprimer Passeport' }));
    unmount();
    render(tree()); // même localStorage : équivalent d'un redémarrage
    await go(location.hash);
    expect(screen.getByRole('heading', { level: 1, name: 'Australie' })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /^Passeport/ })).not.toBeInTheDocument();
  });
});

describe('recherche dans une liste', () => {
  const search = () => screen.getByRole('searchbox', { name: 'Rechercher un objet dans Australie' });

  it('filtre sans accents ni majuscules, annonce le nombre et garde les objets cochés', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('checkbox', { name: 'Seulement ce qui manque' }));
    await user.click(screen.getByRole('checkbox', { name: /^Passeport/ }));
    await user.type(search(), 'PASSEPORT');
    expect(screen.getByRole('checkbox', { name: /^Passeport/ })).toBeChecked();
    // eVisitor sort aussi : sa note dit « Lié au passeport ».
    expect(screen.getByRole('checkbox', { name: /^eVisitor/ })).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: /^Cadenas/ })).not.toBeInTheDocument();
    expect(screen.getByText('2 objets trouvés')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('checkbox', { name: 'Seulement ce qui manque' })).not.toBeInTheDocument();
    // Seules les sections qui contiennent un résultat restent affichées.
    expect(screen.getAllByRole('region')).toHaveLength(1);
  });

  it('cherche aussi dans les notes et dans les sections repliées', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Tout replier' }));
    await user.type(search(), 'creme');
    const box = screen.getByRole('checkbox', { name: /^Crème solaire/ });
    expect(box).toBeVisible();
    await user.click(box);
    expect(box).toBeChecked();
  });

  it('aucun résultat : message clair ; « Effacer » et Échap rendent toute la liste', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.type(search(), 'parapluie');
    expect(screen.getByText('Aucun objet ne correspond à « parapluie ».')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Effacer la recherche' }));
    expect(search()).toHaveValue('');
    expect(search()).toHaveFocus();
    expect(screen.getByRole('checkbox', { name: /^eVisitor/ })).toBeInTheDocument();
    await user.type(search(), 'xyz{Escape}');
    expect(search()).toHaveValue('');
  });

  it('un résultat se modifie et se supprime depuis la recherche', async () => {
    const { user } = setup();
    await openAustralia(user);
    await user.type(search(), 'cadenas');
    await user.click(screen.getByRole('button', { name: 'Options pour Cadenas' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Cadenas' })).getByRole('button', { name: /Supprimer/ }));
    expect(screen.queryByRole('checkbox', { name: /^Cadenas/ })).not.toBeInTheDocument();
    expect(screen.getByText('Aucun objet ne correspond à « cadenas ».')).toBeInTheDocument();
    await act(() => new Promise((r) => requestAnimationFrame(() => r(null))));
    expect(search()).toHaveFocus();
  });
});

describe('accessibilité automatisée (axe-core, WCAG 2.2 AA)', () => {
  it('accueil', async () => {
    const { container } = setup();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('catégorie', async () => {
    const { user, container } = setup();
    await openAustralia(user);
    expect(await axeViolations(container)).toEqual([]);
  });

  it('catégorie en cours de recherche', async () => {
    const { user, container } = setup();
    await openAustralia(user);
    await user.type(screen.getByRole('searchbox'), 'passeport');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('feuille d’options ouverte', async () => {
    const { user, container } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Options pour Passeport' }));
    expect(screen.getByRole('dialog', { name: 'Passeport' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it('catégorie avec menu et dialogue ouverts', async () => {
    const { user, container } = setup();
    await openAustralia(user);
    await user.click(screen.getByRole('button', { name: 'Ajouter un objet dans Documents & argent' }));
    expect(await axeViolations(container)).toEqual([]);
  });

  it('réglages', async () => {
    const { container } = setup();
    await go('#/reglages');
    expect(screen.getByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });
});
