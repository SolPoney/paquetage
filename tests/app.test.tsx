import { describe, expect, it } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../src/App';
import { StoreProvider } from '../src/store';
import { axeViolations } from './axe';

const setup = () => {
  const user = userEvent.setup();
  const view = render(
    <StoreProvider>
      <App />
    </StoreProvider>,
  );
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
    await user.click(screen.getByRole('button', { name: 'Actions pour Passeport' }));
    await user.click(screen.getByRole('button', { name: 'Supprimer' }));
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

  it('le menu d’actions est un bouton de divulgation fermable avec Échap', async () => {
    const { user } = setup();
    await openAustralia(user);
    const btn = screen.getByRole('button', { name: 'Actions pour la liste Australie' });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await user.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    expect(btn).toHaveFocus();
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
