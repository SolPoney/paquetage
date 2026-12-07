import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { reducer, type Action } from './domain/reducer';
import type { State } from './domain/schema';
import { load, save } from './storage';

interface Undo {
  label: string;
  snapshot: State;
}

interface Store {
  state: State;
  dispatch: (a: Action) => void;
  /** Message lu par les lecteurs d'écran (zone aria-live). */
  announce: (msg: string) => void;
  message: string;
  /** Exécute une action destructrice en gardant de quoi l'annuler. */
  destructive: (a: Action, label: string) => void;
  undo: Undo | null;
  runUndo: () => void;
  dismissUndo: () => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, storage }: { children: ReactNode; storage?: Storage }) {
  const [initial] = useState(() => load(storage));
  const [state, dispatch] = useReducer(reducer, initial.state);
  const [message, setMessage] = useState(initial.warning ?? '');
  const [undo, setUndo] = useState<Undo | null>(null);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Sauvegarde automatique à chaque changement (US-20).
  useEffect(() => {
    if (!save(state, storage)) {
      requestAnimationFrame(() => setMessage('Échec de la sauvegarde locale. Exportez vos données par sécurité.'));
    }
  }, [state, storage]);

  const announce = useCallback((msg: string) => {
    // Vider puis remplir force la relecture d'un message identique.
    setMessage('');
    requestAnimationFrame(() => setMessage(msg));
  }, []);

  const destructive = useCallback((a: Action, label: string) => {
    setUndo({ label, snapshot: stateRef.current });
    dispatch(a);
    announce(`${label}. Bouton Annuler disponible.`);
  }, [announce]);

  const runUndo = useCallback(() => {
    if (!undo) return;
    dispatch({ type: 'state/replace', state: undo.snapshot });
    setUndo(null);
    announce('Suppression annulée');
  }, [undo, announce]);

  const dismissUndo = useCallback(() => setUndo(null), []);

  const value = useMemo(
    () => ({ state, dispatch, announce, message, destructive, undo, runUndo, dismissUndo }),
    [state, announce, message, destructive, undo, runUndo, dismissUndo],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore doit être utilisé dans <StoreProvider>');
  return s;
}
