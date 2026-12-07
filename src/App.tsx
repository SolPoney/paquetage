import { useEffect } from 'react';
import { useRoute } from './router';
import { Accessibility } from './screens/Accessibility';
import { CategoryView } from './screens/CategoryView';
import { Home } from './screens/Home';
import { Settings } from './screens/Settings';
import { useStore } from './store';

export function App() {
  const route = useRoute();
  const { state } = useStore();

  useEffect(() => {
    const t = state.settings.theme;
    if (t === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  }, [state.settings.theme]);

  switch (route.name) {
    case 'category':
      return <CategoryView key={route.id} id={route.id} />;
    case 'settings':
      return <Settings />;
    case 'accessibility':
      return <Accessibility />;
    case 'home':
      return <Home />;
  }
}
