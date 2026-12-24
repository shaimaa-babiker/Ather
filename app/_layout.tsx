import React, { useEffect, type ReactNode } from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import { Tajawal_400Regular, Tajawal_500Medium, Tajawal_700Bold, Tajawal_800ExtraBold } from '@expo-google-fonts/tajawal';
import { StoreProvider, useData, useSettings, useTheme } from '../src/store';
import { LocationProvider, usePrayerLocation } from '../src/location';
import { useAzkarNotifications, requestNotificationPermission } from '../src/notifications';
import { LocationPermissionModal } from '../src/LocationPermissionModal';
import { PlayerProvider, MiniPlayer } from '../src/player';
import { FONTS } from '../src/theme';
import { Crescent, Ornament, PatternBG } from '../src/art';
import { ToastHost } from '../src/ui';

SplashScreen.preventAutoHideAsync().catch(() => { });

function WebChrome() {
  const { p, dark } = useTheme();
  // Cache printed Quran.ws pages only; recitation is stored only by explicit Download taps.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => { });
  }, []);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.lang = 'ar'; document.documentElement.dir = 'rtl';
    document.title = 'أثر — أثرٌ باقٍ ونورٌ للقلوب';
    if (!document.getElementById('noor-css')) {
      const s = document.createElement('style'); s.id = 'noor-css';
      s.textContent = 'html,body,#root{height:100%;}'
        + 'body{margin:0;background:var(--app-bg,#051020);overscroll-behavior-y:none;-webkit-font-smoothing:antialiased;}'
        + '*{scrollbar-width:thin;scrollbar-color:var(--sb,#0A1C38) var(--sbt,#F1F4F9);}'
        + '*::-webkit-scrollbar{width:8px;height:8px}'
        + '*::-webkit-scrollbar-track{background:var(--sbt,#F1F4F9)}'
        + '*::-webkit-scrollbar-thumb{background:#0A1C38;border-radius:8px;border:2px solid var(--sbt,#F1F4F9)}'
        + '*::-webkit-scrollbar-thumb:hover{background:#153466}'
        + '::selection{background:#0A1C38;color:#FFFFFF}'
        + ':focus-visible{outline:2px solid #0A1C38;outline-offset:2px}';
      document.head.appendChild(s);
    }
    if (!document.getElementById('noor-ico')) {
      const l = document.createElement('link'); l.id = 'noor-ico'; l.rel = 'icon'; l.type = 'image/svg+xml';
      l.href = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0A1C38"/><path d="M40 12a20 20 0 1 0 0 40 16 16 0 1 1 0-40z" fill="#FFFFFF"/></svg>');
      document.head.appendChild(l);
    }
    const r = document.documentElement.style;
    r.setProperty('--app-bg', p.bg); r.setProperty('--sbt', dark ? p.bgSoft : '#F1F4F9'); r.setProperty('--sb', dark ? '#FFFFFF' : '#0A1C38');
  }, [p, dark]);
  return null;
}

function Frame({ children }: { children: ReactNode }) {
  const { p } = useTheme(); const { width } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 920) return <View style={{ flex: 1, backgroundColor: p.bg }}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: '#051020', flexDirection: 'row-reverse', justifyContent: 'center' }}>
      <PatternBG color="#C0C0C0" opacity={0.03} />
      {width >= 1150 ? (
        <View style={{ width: 300, justifyContent: 'center', paddingHorizontal: 24, gap: 12 }}>
          <Crescent size={54} color="#FFFFFF" glow />
          <Text style={{ fontFamily: FONTS.display, fontSize: 44, color: '#FFFFFF', textAlign: 'right' }}>أَثَـر</Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 13, color: '#E0B86C', letterSpacing: 4, textAlign: 'right' }}>A T H A R</Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 14, color: '#C0C0C0', textAlign: 'right' }}>أثرٌ باقٍ ونورٌ للقلوب</Text>
          <Ornament width={220} color="#C0C0C0" />
          <Text style={{ fontFamily: FONTS.ui, fontSize: 13, color: '#A0B0C4', textAlign: 'right', lineHeight: 24 }}>
            ١١٤ سورة بصوت العفاسي{'\n'}٩٩ اسماً من أسماء الله الحسنى{'\n'}أذكار بعدّاد تفاعلي{'\n'}القبلة ومواقيت الصلاة
          </Text>
        </View>) : null}
      <View style={[{ width: 430, backgroundColor: p.bg, borderLeftWidth: 1, borderRightWidth: 1, borderColor: 'rgba(192,192,192,0.22)', overflow: 'hidden' }, Platform.select({ web: { boxShadow: '0 0 80px rgba(0,0,0,0.5)' }, default: {} })]}>{children}</View>
      {width >= 1150 ? <View style={{ width: 300 }} /> : null}
    </View>
  );
}

function Inner() {
  const { hydrated } = useData();
  const { settings, setSettings } = useSettings();
  const prayerLoc = usePrayerLocation();
  useAzkarNotifications(prayerLoc, settings);
  const pathname = usePathname();

  // Ask for OS notification permission once, after the location question is answered.
  useEffect(() => {
    if (!hydrated) return;
    if (!settings.notifAzkar || settings.notifPromptAsked) return;
    if (!settings.geoAsked && !settings.geoPromptDismissed) return;
    let active = true;
    requestNotificationPermission()
      .then((perm) => {
        if (!active) return;
        setSettings(perm.status === 'denied' ? { notifPromptAsked: true, notifAzkar: false } : { notifPromptAsked: true });
      })
      .catch(() => { if (active) setSettings({ notifPromptAsked: true }); });
    return () => { active = false; };
  }, [hydrated, settings.notifAzkar, settings.notifPromptAsked, settings.geoAsked, settings.geoPromptDismissed, setSettings]);
  const [fonts] = useFonts({
    Amiri_400Regular,
    Amiri_700Bold,
    // خط مجمع الملك فهد لطباعة المصحف الشريف — الرسم العثماني (حفص)، نسخة 2.0
    UthmanicHafs: require('../assets/fonts/uthmanic_hafs_v20.ttf'),
    Tajawal_400Regular,
    Tajawal_500Medium,
    Tajawal_700Bold,
    Tajawal_800ExtraBold,
  });
  const ready = hydrated && fonts;
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => { }); }, [ready]);
  const { p, dark } = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: '#050E1E' }} />;
  return (
    <PlayerProvider>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <WebChrome />
      <Frame>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg }, animation: 'none' }}>
          <Stack.Screen name="(tabs)" /><Stack.Screen name="surah/[id]" /><Stack.Screen name="engine/[id]" /><Stack.Screen name="adhkar/[id]" />
          <Stack.Screen name="names" /><Stack.Screen name="qibla" /><Stack.Screen name="prayer" /><Stack.Screen name="settings" /><Stack.Screen name="favorites" />
        </Stack>
        <MiniPlayer /><ToastHost />
        {pathname === '/' ? <LocationPermissionModal /> : null}
      </Frame>
    </PlayerProvider>
  );
}

export default function Root() {
  return <SafeAreaProvider><StoreProvider><LocationProvider><Inner /></LocationProvider></StoreProvider></SafeAreaProvider>;
}