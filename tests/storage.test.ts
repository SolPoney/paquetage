import { describe, expect, it } from 'vitest';
import { load, parseBackup, save, toBackup, MAX_IMPORT_BYTES } from '../src/storage';

describe('stockage local (US-20)', () => {
  it('premier lancement : catégorie Australie présente', () => {
    const { state, warning } = load(localStorage);
    expect(warning).toBeUndefined();
    expect(state.categories.map((c) => c.name)).toEqual(['Australie']);
  });

  it('aller-retour sauvegarde / chargement', () => {
    const { state } = load(localStorage);
    save(state, localStorage);
    expect(load(localStorage).state).toEqual(state);
  });

  it('données corrompues : mises de côté, jamais écrasées silencieusement', () => {
    localStorage.setItem('paquetage:v1', '{"version":1,"categories":"<script>"}');
    const { state, warning } = load(localStorage);
    expect(warning).toMatch(/illisibles/);
    expect(localStorage.getItem('paquetage:corrupt')).toContain('<script>');
    expect(state.categories).toHaveLength(1);
  });
});

describe('import (US-22)', () => {
  it('accepte une sauvegarde valide', () => {
    const { state } = load(localStorage);
    const res = parseBackup(JSON.stringify(toBackup(state)));
    expect(res.ok).toBe(true);
  });

  it.each([
    ['JSON invalide', '{pas du json', /JSON/],
    ['autre application', JSON.stringify({ app: 'trello', data: {} }), /pas une sauvegarde/],
    ['champ inattendu dangereux', JSON.stringify({ app: 'paquetage', exportedAt: 'x', data: { version: 1, categories: [{ id: 'a', name: '', sections: [], hidePacked: false, updatedAt: 0 }], settings: { theme: 'system' } } }), /pas une sauvegarde/],
    ['fichier trop gros', ' '.repeat(MAX_IMPORT_BYTES + 1), /volumineux/],
  ])('refuse : %s', (_, text, msg) => {
    const res = parseBackup(text);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(msg);
  });

  it('ignore les propriétés inconnues (pas de pollution de prototype)', () => {
    const { state } = load(localStorage);
    const evil = JSON.parse(JSON.stringify(toBackup(state)));
    evil.data.__proto__ = { polluted: true };
    evil.data.categories[0].extra = 'x';
    const res = parseBackup(JSON.stringify(evil));
    expect(res.ok).toBe(true);
    if (res.ok) expect(JSON.stringify(res.state)).not.toContain('extra');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});
