import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CatalogProvider } from './src/catalog/CatalogProvider';
import { LanguageProvider } from './src/i18n/LanguageProvider';
import { Navigation } from './src/navigation/Navigation';
import { startCrashReports } from './src/crash/crashReports';
import { fontFiles } from './src/theme';
import { UpdateGate } from './src/update/UpdateGate';

startCrashReports();
void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ ...fontFiles, ...Ionicons.font });
  const ready = fontsLoaded || fontError !== null; // without our fonts, the phone's own are used

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <LanguageProvider>
        <CatalogProvider>{ready && <UpdateGate><Navigation /></UpdateGate>}</CatalogProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
