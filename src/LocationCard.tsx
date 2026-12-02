import React from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS } from './theme';
import { useSettings, useTheme, useToast } from './store';
import { useLocation } from './location';
import { Btn, Card } from './ui';

/**
 * In-screen prompt shown whenever there is no device location fix.
 *
 * Prayer times and qibla are computed only from the real device position, so
 * when permission is missing we ask for it instead of falling back to a city.
 */
export function LocationCard() {
  const { p } = useTheme();
  const { setSettings } = useSettings();
  const { show } = useToast();
  const geo = useLocation();

  const request = async () => {
    setSettings({ geo: true, geoAsked: true });
    const c = await geo.refresh();
    if (c) show('تم تحديد موقعك ✓');
  };

  const openSettings = () => {
    if (Platform.OS === 'web') {
      request();
      return;
    }
    Linking.openSettings().catch(() => {});
  };

  const denied = geo.status === 'denied';
  const busy = geo.status === 'checking' || geo.status === 'requesting';
  const title = denied ? 'إذن الموقع مرفوض' : 'نحتاج إذن الموقع';
  const body = denied
    ? 'فعّل إذن الموقع للتطبيق من إعدادات الجهاز حتى نحدد القبلة ومواقيت الصلاة من موقعك الحقيقي.'
    : 'اسمح للتطبيق بالوصول إلى موقعك الحقيقي لحساب اتجاه القبلة ومواقيت الصلاة بدقة. يُستخدم موقعك على جهازك فقط ولا يُرسل إلى أي خادم.';

  return (
    <Card style={{ borderColor: p.gold + '66' }}>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: p.goldBg, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="location-outline" size={21} color={p.goldD} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 15, color: p.ink, textAlign: 'right' }}>{title}</Text>
          <Text style={{ fontFamily: FONTS.ui, fontSize: 11.5, color: p.inkS, textAlign: 'right', marginTop: 4, lineHeight: 18 }}>{body}</Text>
        </View>
      </View>
      <View style={{ marginTop: 12 }}>
        {denied ? (
          <Btn label="فتح إعدادات التطبيق" icon="settings-outline" onPress={openSettings} />
        ) : (
          <Btn label={busy ? 'جارٍ تحديد موقعك…' : 'السماح بالموقع'} icon="navigate" onPress={request} loading={busy} />
        )}
      </View>
    </Card>
  );
}
