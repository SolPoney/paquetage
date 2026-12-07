import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.thomassoret.paquetage',
  appName: 'Paquetage',
  webDir: 'dist',
  android: {
    // Pas de contenu HTTP en clair, pas de débogage WebView en release.
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
