import { useId, useState, type FormEvent } from 'react';
import type { ItemDraft } from '../domain/reducer';
import { Dialog } from './Dialog';

const MAX = 120;

function useField(initial: string) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  return { value, setValue, error, setError };
}

interface NameDialogProps {
  open: boolean;
  title: string;
  label: string;
  submitLabel: string;
  initial?: string;
  placeholder?: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

/** Saisie d'un nom (catégorie, section). */
export function NameDialog(props: NameDialogProps) {
  return (
    <Dialog open={props.open} title={props.title} onClose={props.onClose}>
      {props.open && <NameForm {...props} />}
    </Dialog>
  );
}

function NameForm({ label, submitLabel, initial = '', placeholder, onSubmit, onClose }: NameDialogProps) {
  const f = useField(initial);
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = f.value.trim();
    if (!name) return f.setError('Le nom est obligatoire.');
    onSubmit(name.slice(0, MAX));
    onClose();
  };
  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">Les champs marqués d’un astérisque (*) sont obligatoires.</p>
      <div className="field">
        <label htmlFor={id}>{label} *</label>
        <input
          id={id}
          value={f.value}
          onChange={(e) => f.setValue(e.target.value)}
          maxLength={MAX}
          autoComplete="off"
          placeholder={placeholder}
          aria-invalid={f.error ? true : undefined}
          aria-describedby={f.error ? `${id}-err` : undefined}
          required
          // eslint-disable-next-line jsx-a11y/no-autofocus -- focus attendu à l'ouverture d'une modale
          autoFocus
        />
        {f.error && <p id={`${id}-err`} className="error">{f.error}</p>}
      </div>
      <DialogButtons submitLabel={submitLabel} onCancel={onClose} />
    </form>
  );
}

interface ItemDialogProps {
  open: boolean;
  title: string;
  submitLabel: string;
  initial?: ItemDraft;
  onSubmit: (d: ItemDraft) => void;
  onClose: () => void;
}

export function ItemDialog(props: ItemDialogProps) {
  return (
    <Dialog open={props.open} title={props.title} onClose={props.onClose}>
      {props.open && <ItemForm {...props} />}
    </Dialog>
  );
}

function ItemForm({ submitLabel, initial, onSubmit, onClose }: ItemDialogProps) {
  const name = useField(initial?.name ?? '');
  const qty = useField(String(initial?.qty ?? 1));
  const [note, setNote] = useState(initial?.note ?? '');
  const [toBuy, setToBuy] = useState(initial?.toBuy ?? false);
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.value.trim();
    const q = Number(qty.value);
    let ok = true;
    name.setError('');
    qty.setError('');
    if (!n) {
      name.setError('Le nom est obligatoire.');
      ok = false;
    }
    if (!Number.isInteger(q) || q < 1 || q > 999) {
      qty.setError('La quantité doit être un nombre entier entre 1 et 999.');
      ok = false;
    }
    if (!ok) {
      // Focus sur le premier champ en erreur (RGAA 11.10/11.11).
      document.getElementById(n ? `${id}-qty` : `${id}-name`)?.focus();
      return;
    }
    onSubmit({ name: n.slice(0, MAX), qty: q, note: note.trim().slice(0, 500), toBuy });
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate>
      <p className="hint">Les champs marqués d’un astérisque (*) sont obligatoires.</p>
      <div className="field">
        <label htmlFor={`${id}-name`}>Nom de l’objet *</label>
        <input
          id={`${id}-name`}
          value={name.value}
          onChange={(e) => name.setValue(e.target.value)}
          maxLength={MAX}
          autoComplete="off"
          placeholder="ex. Crème solaire"
          aria-invalid={name.error ? true : undefined}
          aria-describedby={name.error ? `${id}-name-err` : undefined}
          required
          // eslint-disable-next-line jsx-a11y/no-autofocus -- focus attendu à l'ouverture d'une modale
          autoFocus
        />
        {name.error && <p id={`${id}-name-err`} className="error">{name.error}</p>}
      </div>
      <div className="field">
        <label htmlFor={`${id}-qty`}>Quantité (entre 1 et 999)</label>
        <input
          id={`${id}-qty`}
          className="qty"
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          step={1}
          value={qty.value}
          onChange={(e) => qty.setValue(e.target.value)}
          aria-invalid={qty.error ? true : undefined}
          aria-describedby={qty.error ? `${id}-qty-err` : undefined}
        />
        {qty.error && <p id={`${id}-qty-err`} className="error">{qty.error}</p>}
      </div>
      <div className="field">
        <label htmlFor={`${id}-note`}>Note (facultatif)</label>
        <textarea id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} />
      </div>
      <div className="field check">
        <input id={`${id}-buy`} type="checkbox" checked={toBuy} onChange={(e) => setToBuy(e.target.checked)} />
        <label htmlFor={`${id}-buy`}>À acheter</label>
      </div>
      <DialogButtons submitLabel={submitLabel} onCancel={onClose} />
    </form>
  );
}

function DialogButtons({ submitLabel, onCancel }: { submitLabel: string; onCancel: () => void }) {
  return (
    <div className="dialog-actions">
      <button type="button" className="btn" onClick={onCancel}>
        Annuler
      </button>
      <button type="submit" className="btn primary">
        {submitLabel}
      </button>
    </div>
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, body, confirmLabel, onConfirm, onClose }: ConfirmProps) {
  return (
    <Dialog open={open} title={title} onClose={onClose}>
      <p>{body}</p>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onClose}>
          Annuler
        </button>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
