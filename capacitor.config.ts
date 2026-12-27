// Configuration prête pour un empaquetage Android autonome via Capacitor (optionnel).
// Aucun frais serveur : l'application embarque directement le dossier `dist/`.
const config = {
  appId: 'online.barbeiroorganizado.vtcplanning',
  appName: 'VTC-PLANNING',
  webDir: 'dist',
  bundledWebRuntime: false,
  android: {
    backgroundColor: '#050E24',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
