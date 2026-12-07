import { z } from 'zod';

/**
 * Schéma unique : sert à typer l'état ET à valider tout ce qui vient de l'extérieur
 * (localStorage, fichier importé). Une donnée non conforme n'entre jamais dans l'app.
 */
const id = z.string().min(1).max(64);
const label = z.string().trim().min(1).max(120);

export const ItemSchema = z.object({
  id,
  name: label,
  qty: z.number().int().min(1).max(999),
  note: z.string().max(500),
  packed: z.boolean(),
  toBuy: z.boolean(),
});

export const SectionSchema = z.object({
  id,
  name: label,
  items: z.array(ItemSchema).max(500),
});

export const CategorySchema = z.object({
  id,
  name: label,
  hidePacked: z.boolean(),
  sections: z.array(SectionSchema).max(100),
  updatedAt: z.number().int().nonnegative(),
});

export const ThemeSchema = z.enum(['system', 'light', 'dark']);

export const StateSchema = z.object({
  version: z.literal(1),
  categories: z.array(CategorySchema).max(200),
  settings: z.object({ theme: ThemeSchema }),
});

/** Enveloppe du fichier d'export : identifie clairement une sauvegarde Paquetage. */
export const BackupSchema = z.object({
  app: z.literal('paquetage'),
  exportedAt: z.string().max(40),
  data: StateSchema,
});

export type Item = z.infer<typeof ItemSchema>;
export type Section = z.infer<typeof SectionSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type State = z.infer<typeof StateSchema>;
export type Backup = z.infer<typeof BackupSchema>;
