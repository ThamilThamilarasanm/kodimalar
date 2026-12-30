import type { ExpoConfig } from 'expo/config';

const isProduction = process.env.APP_VARIANT === 'production';

// The address is built into the app, so a wrong one would reach every customer.
if (isProduction) {
  const url = process.env.EXPO_PUBLIC_API_URL ?? '';
  if (!url.startsWith('https://') || url.includes('supabase.co')) {
    throw new Error(
      `A production app must use our own https address, but EXPO_PUBLIC_API_URL is "${url}".`,
    );
  }
  if (!process.env.EXPO_PUBLIC_SENTRY_DSN) {
    throw new Error('A production app needs EXPO_PUBLIC_SENTRY_DSN, or we would never hear about crashes.');
  }
  // The Play Store requires a privacy policy, and the About page links to it.
  if (!process.env.EXPO_PUBLIC_PRIVACY_URL?.startsWith('https://')) {
    throw new Error('A production app needs EXPO_PUBLIC_PRIVACY_URL, the https address of the privacy policy.');
  }
}

const projectId = 'e5322f38-ce2d-4143-9930-988486e9de2f';

const config: ExpoConfig = {
  owner: 'thamilthamilarasanm',
  name: isProduction ? 'Kodimalar' : 'Kodimalar Preview',
  slug: 'kodimalar',
  version: '1.2.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/logo/app-icon.png',
  backgroundColor: '#FBF8F3',
  android: {
    package: isProduction ? 'com.kodimalar.app' : 'com.kodimalar.app.preview',
    adaptiveIcon: {
      foregroundImage: './assets/logo/adaptive-foreground.png',
      backgroundColor: '#7A1E3A',
    },
  },
  // An update reaches only apps with the same version. Increase "version" for native changes.
  runtimeVersion: { policy: 'appVersion' },
  plugins: [
    ['expo-splash-screen', { image: './assets/logo/splash-mark.png', imageWidth: 200, backgroundColor: '#FBF8F3' }],
    'expo-font',
    'expo-image',
    'expo-localization',
    'expo-sqlite',
    // Uploads the list of file names for crash reports. The upload token is a secret on Expo, never in this repository.
    ['@sentry/react-native/expo', { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT }],
  ],
  updates: { url: `https://u.expo.dev/${projectId}` },
  extra: { eas: { projectId } },
};

export default config;
