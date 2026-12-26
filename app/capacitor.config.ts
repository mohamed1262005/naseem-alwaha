import type { CapacitorConfig } from '@capacitor/cli';

// Ready for a native build later (same as Celia): `npx cap add ios` / `npx cap add android`
// after `npm run build`. The web app is a plain SPA talking to Supabase, so no server code is needed.
const config: CapacitorConfig = {
  appId: 'ae.amlak.app',
  appName: 'الأملاك',
  webDir: 'dist',
  bundledWebRuntime: false,
  plugins: {
    SplashScreen: { backgroundColor: '#0F2B46', showSpinner: false },
  },
};

export default config;
