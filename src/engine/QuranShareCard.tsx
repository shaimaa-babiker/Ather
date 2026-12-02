import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS } from '../theme';
import { ar, copyText, shareText } from '../util';
import { quranImageUrl, quranRangeString } from './pngApi';

export interface ShareCardTheme {
  id: 'parchment' | 'navy' | 'emerald';
  label: string;
  bg: string;
  ink: string;
  accent: string;
  border: string;
}

export const SHARE_CARD_THEMES: ShareCardTheme[] = [
  { id: 'parchment', label: 'ورقي', bg: '#FBF8F1', ink: '#1E160D', accent: '#9B783E', border: '#D9C5A0' },
  { id: 'navy', label: 'كحلي', bg: '#0A1C38', ink: '#F5ECD7', accent: '#D8BE7E', border: 'rgba(216,190,126,0.35)' },
  { id: 'emerald', label: 'زمردي', bg: '#0D2B24', ink: '#F4F7F5', accent: '#6EC8A8', border: 'rgba(110,200,168,0.35)' },
];

/**
 * Non-interactive static ayah image composited over any background color via the Quran PNG API.
 * Falls back cleanly to local Quran text if offline or if the image fails to load.
 */
export function QuranStaticAyahCard({
  surah,
  startAyah,
  endAyah,
  fallbackText,
  surahName,
  theme,
}: {
  surah: number;
  startAyah: number;
  endAyah?: number;
  fallbackText: string;
  surahName: string;
  theme: ShareCardTheme;
}) {
  const rangeStr = quranRangeString(startAyah, endAyah);
  const uri = quranImageUrl(surah, rangeStr, {
    format: 'png',
    layout: 'fit',
    aspect: 'wide',
    width: 1400,
    color: theme.ink,
  });

  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setState('loading');
  }, [uri]);

  const citation =
    endAyah && endAyah > startAyah
      ? `سُورَةُ ${surahName} · الآيات ${ar(startAyah)}–${ar(endAyah)}`
      : `سُورَةُ ${surahName} · الآية ${ar(startAyah)}`;

  return (
    <View
      style={{
        backgroundColor: theme.bg,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: theme.border,
        padding: 18,
        alignItems: 'center',
        gap: 12,
      }}
    >
      <View style={{ width: '100%', minHeight: 130, alignItems: 'center', justifyContent: 'center' }}>
        {state !== 'error' ? (
          <Image
            source={{ uri }}
            resizeMode="contain"
            onLoad={() => setState('loaded')}
            onError={() => setState('error')}
            style={{ width: '100%', height: 140, opacity: state === 'loaded' ? 1 : 0 }}
          />
        ) : null}

        {state === 'loading' ? (
          <View style={{ position: 'absolute', alignItems: 'center', gap: 6 }}>
            <ActivityIndicator size="small" color={theme.accent} />
            <Text style={{ fontFamily: FONTS.ui, fontSize: 11, color: theme.ink, opacity: 0.6 }}>
              جارٍ تجهيز بطاقة الآية…
            </Text>
          </View>
        ) : null}

        {state === 'error' ? (
          <Text
            style={{
              fontFamily: FONTS.quran,
              fontSize: 22,
              lineHeight: 40,
              color: theme.ink,
              textAlign: 'center',
              writingDirection: 'rtl',
            }}
          >
            {fallbackText}
          </Text>
        ) : null}
      </View>

      <View style={{ width: '100%', flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 10 }}>
        <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11.5, color: theme.accent }}>{citation}</Text>
        <Text style={{ fontFamily: FONTS.ui, fontSize: 10.5, color: theme.ink, opacity: 0.65 }}>تطبيق أثر</Text>
      </View>
    </View>
  );
}

/** Modal sheet for previewing and sharing a themed Quran card. */
export function QuranShareSheet({
  visible,
  onClose,
  surah,
  startAyah,
  endAyah,
  surahName,
  fallbackText,
  initialDark,
  onToast,
}: {
  visible: boolean;
  onClose: () => void;
  surah: number;
  startAyah: number;
  endAyah?: number;
  surahName: string;
  fallbackText: string;
  initialDark: boolean;
  onToast: (msg: string) => void;
}) {
  const [themeId, setThemeId] = useState<ShareCardTheme['id']>(initialDark ? 'navy' : 'parchment');
  const activeTheme = SHARE_CARD_THEMES.find((t) => t.id === themeId) || SHARE_CARD_THEMES[0];
  const rangeStr = quranRangeString(startAyah, endAyah);
  const imageUrl = quranImageUrl(surah, rangeStr, {
    format: 'png',
    layout: 'fit',
    aspect: 'wide',
    width: 1400,
    color: activeTheme.ink,
  });

  const citation =
    endAyah && endAyah > startAyah
      ? `﴿${surahName} · الآيات ${ar(startAyah)}–${ar(endAyah)}﴾`
      : `﴿${surahName} · الآية ${ar(startAyah)}﴾`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: 'rgba(5, 16, 32, 0.68)', justifyContent: 'center', padding: 18 }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: initialDark ? '#0A1C38' : '#FFFFFF',
            borderRadius: 22,
            padding: 18,
            borderWidth: 1,
            borderColor: initialDark ? 'rgba(201,169,110,0.3)' : '#E8E2D8',
            gap: 14,
          }}
        >
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: initialDark ? '#FFFFFF' : '#0A1C38' }}>
              بطاقة مشاركة الآية
            </Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={20} color={initialDark ? '#CBD5E1' : '#64748B'} />
            </Pressable>
          </View>

          <QuranStaticAyahCard
            surah={surah}
            startAyah={startAyah}
            endAyah={endAyah}
            fallbackText={fallbackText}
            surahName={surahName}
            theme={activeTheme}
          />

          {/* Theme selector */}
          <View style={{ flexDirection: 'row-reverse', justifyContent: 'center', gap: 8 }}>
            {SHARE_CARD_THEMES.map((t) => {
              const on = t.id === themeId;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setThemeId(t.id)}
                  style={{
                    flexDirection: 'row-reverse',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: on ? '#C5A059' : initialDark ? 'rgba(255,255,255,0.14)' : '#E2E8F0',
                    backgroundColor: on ? 'rgba(197,160,89,0.16)' : 'transparent',
                  }}
                >
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: t.bg, borderWidth: 1, borderColor: t.border }} />
                  <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: initialDark ? '#F1F5F9' : '#1E293B' }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Actions */}
          <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
            <Pressable
              onPress={async () => {
                await shareText(`${fallbackText}\n\n${citation}\n${imageUrl}\n— تطبيق أثر`);
              }}
              style={{
                flex: 1,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 11,
                borderRadius: 12,
                backgroundColor: '#C5A059',
              }}
            >
              <Ionicons name="share-social-outline" size={16} color="#0A1C38" />
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: '#0A1C38' }}>مشاركة</Text>
            </Pressable>

            <Pressable
              onPress={async () => {
                const ok = await copyText(imageUrl);
                if (ok) onToast('تم نسخ رابط صورة الآية ✓');
              }}
              style={{
                flex: 1,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                paddingVertical: 11,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: initialDark ? 'rgba(201,169,110,0.35)' : '#D9C5A0',
              }}
            >
              <Ionicons name="image-outline" size={16} color={initialDark ? '#D8BE7E' : '#0A1C38'} />
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: initialDark ? '#D8BE7E' : '#0A1C38' }}>نسخ رابط PNG</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
