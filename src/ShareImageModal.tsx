import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { captureRef } from 'react-native-view-shot';
import { FONTS } from './theme';
import { PatternBG, Ornament } from './art';
import { copyText, shareText } from './util';
import { isShareAvailable, shareFile } from './nativeShare';

export type ShareKind = 'ayah' | 'duaa' | 'zikr';

export interface ShareCardTheme {
  id: 'parchment' | 'navy' | 'charcoal';
  label: string;
  bg: string;
  ink: string;
  accent: string;
  muted: string;
  border: string;
  pillBg: string;
}

const THEMES: ShareCardTheme[] = [
  {
    id: 'parchment',
    label: 'ورقي',
    bg: '#FCFAF7',
    ink: '#0A1C38',
    accent: '#9B783E',
    muted: '#64748B',
    border: '#DDD3C2',
    pillBg: 'rgba(10,28,56,0.05)',
  },
  {
    id: 'navy',
    label: 'كحلي',
    bg: '#0A1C38',
    ink: '#F8FAFC',
    accent: '#C9A96E',
    muted: '#CBD5E1',
    border: 'rgba(201,169,110,0.34)',
    pillBg: 'rgba(255,255,255,0.08)',
  },
  {
    id: 'charcoal',
    label: 'فحمي',
    bg: '#1E1E24',
    ink: '#F1F0EE',
    accent: '#A8A0B4',
    muted: '#9C96A8',
    border: 'rgba(168,160,180,0.28)',
    pillBg: 'rgba(255,255,255,0.07)',
  },
];

const KIND_BADGE: Record<ShareKind, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  ayah: { label: 'آية كريمة', icon: 'book-outline' },
  duaa: { label: 'دعاء مبارك', icon: 'sparkles-outline' },
  zikr: { label: 'ذكر مبارك', icon: 'leaf-outline' },
};

export interface ShareImageModalProps {
  visible: boolean;
  onClose: () => void;
  kind: ShareKind;
  text: string;
  title?: string;
  reference?: string | null;
  initialDark?: boolean;
  onToast?: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export function ShareImageModal({
  visible,
  onClose,
  kind,
  text,
  title,
  reference,
  initialDark = false,
  onToast,
}: ShareImageModalProps) {
  const [themeId, setThemeId] = useState<ShareCardTheme['id']>(initialDark ? 'navy' : 'parchment');
  const [sharing, setSharing] = useState(false);
  const cardRef = useRef<any>(null);

  const activeTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];
  const badge = KIND_BADGE[kind];
  const cleanRef = reference?.trim() || '';
  const cleanTitle = title?.trim() || badge.label;

  // Scale font size gracefully for longer texts so the card stays well-proportioned
  const len = text.length;
  const fontSize = len > 340 ? 15.5 : len > 200 ? 17.5 : len > 110 ? 19.5 : 22;
  const lineHeight = Math.round(fontSize * 1.95);

  const plainShareText = `${text}${cleanRef ? `\n\n${cleanRef}` : ''}\n— تطبيق أثر`;

  const handleShareImage = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      if (Platform.OS === 'web') {
        const r = await shareText(plainShareText);
        if (r === 'copied') onToast?.('نُسخ النص للمشاركة', 'info');
        return;
      }
      const canShare = await isShareAvailable();
      if (!canShare || !cardRef.current) {
        const r = await shareText(plainShareText);
        if (r === 'copied') onToast?.('نُسخ النص للمشاركة', 'info');
        return;
      }

      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
        result: 'tmpfile',
      });

      await shareFile(uri, 'image/png', cleanTitle);
    } catch {
      // Fallback to text share if capture fails
      const r = await shareText(plainShareText);
      if (r === 'copied') onToast?.('نُسخ النص للمشاركة', 'info');
    } finally {
      setSharing(false);
    }
  };

  const handleShareText = async () => {
    const r = await shareText(plainShareText);
    if (r === 'copied') onToast?.('نُسخ النص للمشاركة', 'info');
  };

  const handleCopy = async () => {
    const ok = await copyText(plainShareText);
    onToast?.(ok ? 'تم النسخ بنجاح ✓' : 'تعذّر النسخ', ok ? 'success' : 'error');
  };

  const modalBg = initialDark ? '#0A1C38' : '#FFFFFF';
  const modalBorder = initialDark ? 'rgba(255,255,255,0.10)' : '#E8E2D8';
  const modalInk = initialDark ? '#FFFFFF' : '#0A1C38';
  const modalMuted = initialDark ? '#94A3B8' : '#64748B';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(5, 16, 32, 0.70)', justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />

        <View
          style={{
            backgroundColor: modalBg,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderTopWidth: 1,
            borderTopColor: modalBorder,
            maxHeight: '92%',
            paddingBottom: 22,
          }}
        >
          {/* Drag Handle */}
          <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}>
            <View
              style={{
                width: 44,
                height: 4.5,
                borderRadius: 3,
                backgroundColor: initialDark ? 'rgba(255,255,255,0.20)' : '#E2E8F0',
              }}
            />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 4, paddingBottom: 8, gap: 14 }}
          >
            {/* Header */}
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable
                hitSlop={10}
                onPress={onClose}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: initialDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="close" size={18} color={modalInk} />
              </Pressable>

              <Text style={{ fontFamily: FONTS.display, fontSize: 19, color: modalInk }}>
                مشاركة كبطاقة
              </Text>

              <View style={{ width: 36 }} />
            </View>

            {/* ── Captured Luxury Card ── */}
            <View
              ref={cardRef}
              collapsable={false}
              style={{
                backgroundColor: activeTheme.bg,
                borderRadius: 22,
                borderWidth: 1.2,
                borderColor: activeTheme.border,
                padding: 14,
                overflow: 'hidden',
              }}
            >
              <PatternBG color={activeTheme.accent} opacity={0.04} />

              {/* Inner Double Frame */}
              <View
                style={{
                  borderRadius: 16,
                  borderWidth: 0.8,
                  borderColor: activeTheme.border,
                  paddingHorizontal: 18,
                  paddingVertical: 20,
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                {/* Top Category Pill */}
                <View
                  style={{
                    flexDirection: 'row-reverse',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: activeTheme.pillBg,
                    borderRadius: 999,
                    borderWidth: 0.8,
                    borderColor: activeTheme.border,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <Ionicons name={badge.icon} size={13} color={activeTheme.accent} />
                  <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11, color: activeTheme.accent }}>
                    {cleanTitle}
                  </Text>
                </View>

                <Ornament width={120} color={activeTheme.accent} />

                {/* Main Arabic Content */}
                <Text
                  style={{
                    fontFamily: kind === 'ayah' ? FONTS.quran : FONTS.displayReg,
                    fontSize,
                    lineHeight,
                    color: activeTheme.ink,
                    textAlign: 'center',
                    writingDirection: 'rtl',
                    paddingVertical: 4,
                  }}
                >
                  {kind === 'ayah' ? `﴿ ${text} ﴾` : text}
                </Text>

                {/* Footer Citation + App Signature */}
                <View
                  style={{
                    width: '100%',
                    flexDirection: 'row-reverse',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    borderTopWidth: 0.8,
                    borderTopColor: activeTheme.border,
                    paddingTop: 12,
                    marginTop: 4,
                    gap: 10,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontFamily: FONTS.uiMed,
                      fontSize: 11,
                      color: activeTheme.muted,
                      textAlign: 'right',
                    }}
                  >
                    {cleanRef}
                  </Text>

                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="moon-outline" size={12} color={activeTheme.accent} />
                    <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11, color: activeTheme.accent }}>
                      تطبيق أثر
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Theme Selector */}
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'center', gap: 8 }}>
              {THEMES.map((t) => {
                const selected = t.id === themeId;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setThemeId(t.id)}
                    style={{
                      flexDirection: 'row-reverse',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 14,
                      paddingVertical: 7,
                      borderRadius: 999,
                      borderWidth: 1,
                      borderColor: selected ? '#C9A96E' : modalBorder,
                      backgroundColor: selected ? 'rgba(201,169,110,0.14)' : 'transparent',
                    }}
                  >
                    <View
                      style={{
                        width: 13,
                        height: 13,
                        borderRadius: 6.5,
                        backgroundColor: t.bg,
                        borderWidth: 1,
                        borderColor: t.border,
                      }}
                    />
                    <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12, color: modalInk }}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Primary Action: Share as Image */}
            <Pressable
              onPress={handleShareImage}
              disabled={sharing}
              style={({ pressed }) => ({
                height: 48,
                borderRadius: 14,
                backgroundColor: pressed ? '#142745' : '#0A1C38',
                borderWidth: 1,
                borderColor: 'rgba(201,169,110,0.35)',
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                opacity: sharing ? 0.75 : 1,
              })}
            >
              {sharing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="image-outline" size={18} color="#FFFFFF" />
              )}
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13.5, color: '#FFFFFF' }}>
                {sharing ? 'جارٍ تجهيز الصورة…' : 'مشاركة كصورة'}
              </Text>
            </Pressable>

            {/* Secondary Actions: Share as Text | Copy Text */}
            <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
              <Pressable
                onPress={handleShareText}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: pressed
                    ? initialDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0'
                    : initialDark ? 'rgba(255,255,255,0.07)' : '#F8FAFC',
                  borderWidth: 1,
                  borderColor: modalBorder,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}
              >
                <Ionicons name="share-social-outline" size={16} color={modalInk} />
                <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12.5, color: modalInk }}>
                  مشاركة كنص
                </Text>
              </Pressable>

              <Pressable
                onPress={handleCopy}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: pressed
                    ? initialDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0'
                    : initialDark ? 'rgba(255,255,255,0.07)' : '#F8FAFC',
                  borderWidth: 1,
                  borderColor: modalBorder,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}
              >
                <Ionicons name="copy-outline" size={16} color={modalInk} />
                <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12.5, color: modalInk }}>
                  نسخ النص
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
