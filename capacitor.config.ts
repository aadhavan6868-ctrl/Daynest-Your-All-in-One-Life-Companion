import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.daynest.companion',
  appName: 'Daynest',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
