import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.maheshfabrinox.vehicle',
  appName: 'Mahesh Fabrinox',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    hostname: 'vehicle-management-app.pages.dev'
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: true
    },
    GoogleAuth: {
      scopes: ['profile', 'email'],
      serverClientId: '528446435084-dvdqi2emb7fu5er9f2g1n3fnf7eds47d.apps.googleusercontent.com',
      forceCodeForRefreshToken: true,
    }
  }
};

export default config;
