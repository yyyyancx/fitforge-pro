import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.fitforge.pro',
  appName: 'FitForge Pro',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#060916',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 300,
      launchAutoHide: true,
      backgroundColor: '#F8FAFC',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
      backgroundColor: '#060916',
    },
  },
};

export default config;
