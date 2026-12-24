import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS } from './theme';
import { useData, useSettings } from './store';
import { useLocation } from './location';
import { shouldShowLocationPrompt } from './locationPrompt';

const NAVY = '#0A1C38';
const GOLD = '#C9A96E';

/** One-time centered home prompt explaining location use before the OS dialog. */
export function LocationPermissionModal() {
  const { hydrated } = useData();
  const { settings, setSettings } = useSettings();
  const geo = useLocation();

  const visible = hydrated && shouldShowLocationPrompt(settings, geo.coords != null);
  const busy = geo.status === 'checking' || geo.status === 'requesting';

  const dismiss = () => setSettings({ geoPromptDismissed: true });

  const allow = () => {
    geo.refresh();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <Pressable
        onPress={dismiss}
        style={{ flex: 1, backgroundColor: 'rgba(10,28,56,0.60)', alignItems: 'center', justifyContent: 'center', padding: 24 }}
      >
        <Pressable
          onPress={() => {}}
          style={{ backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22, width: '100%', maxWidth: 340, alignItems: 'center' }}
        >
          <Pressable
            onPress={dismiss}
            hitSlop={10}
            accessibilityLabel="إغلاق"
            style={{ position: 'absolute', top: 12, left: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: '#F1F5F9', alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="close" size={18} color={NAVY} />
          </Pressable>

          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(201,169,110,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Ionicons name="location-outline" size={28} color={GOLD} />
          </View>

          <Text style={{ fontFamily: FONTS.display, fontSize: 19, color: NAVY, textAlign: 'center', marginBottom: 8 }}>
            الموقع للقبلة ومواقيت الصلاة
          </Text>

          <Text style={{ fontFamily: FONTS.ui, fontSize: 13, color: '#4B5563', lineHeight: 22, textAlign: 'center', marginBottom: 10 }}>
            اسمح بالوصول إلى موقعك لحساب اتجاه القبلة ومواقيت الصلاة بدقة. موقعك يُستخدم على جهازك فقط ولا يُرسل إلى أي خادم.
          </Text>

          <View style={{ backgroundColor: '#F8F6F1', borderRadius: 12, padding: 12, marginBottom: 16, flexDirection: 'row-reverse', gap: 8, alignItems: 'flex-start' }}>
            <Ionicons name="information-circle-outline" size={16} color={GOLD} style={{ marginTop: 2 }} />
            <Text style={{ flex: 1, fontFamily: FONTS.ui, fontSize: 11.5, color: '#6B7280', lineHeight: 19, textAlign: 'right' }}>
              بدون إذن الموقع تُعرض المواقيت بتوقيت مكة المكرمة افتراضياً، ويمكنك تفعيل الموقع لاحقاً من شاشتي القبلة أو مواقيت الصلاة.
            </Text>
          </View>

          <Pressable
            onPress={allow}
            disabled={busy}
            style={{ width: '100%', backgroundColor: NAVY, borderRadius: 14, paddingVertical: 13, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: busy ? 0.7 : 1 }}
          >
            <Ionicons name="navigate" size={17} color="#FFFFFF" />
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13.5, color: '#FFFFFF' }}>
              {busy ? 'جارٍ طلب الإذن…' : 'السماح بالموقع'}
            </Text>
          </Pressable>

          <Pressable onPress={dismiss} hitSlop={8} style={{ marginTop: 12, paddingVertical: 6, paddingHorizontal: 16 }}>
            <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12.5, color: '#64748B' }}>لاحقاً</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}