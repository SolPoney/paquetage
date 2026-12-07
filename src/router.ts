import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'category'; id: string }
  | { name: 'settings' }
  | { name: 'accessibility' };

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  const cat = /^\/c\/([\w-]{1,64})$/.exec(path);
  if (cat?.[1]) return { name: 'category', id: cat[1] };
  if (path === '/reglages') return { name: 'settings' };
  if (path === '/accessibilite') return { name: 'accessibility' };
  return { name: 'home' };
}

export const href = {
  home: '#/',
  category: (id: string) => `#/c/${id}`,
  settings: '#/reglages',
  accessibility: '#/accessibilite',
};

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const navigate = (to: string) => {
  location.hash = to;
};
