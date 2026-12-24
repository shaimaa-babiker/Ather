import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS } from '../theme';

const NAVY = '#0A1C38';
const TILE = '#F3F4F6';
const SCRIM = 'rgba(10, 16, 28, 0.45)';

type ActionKey = 'listen' | 'tilawa' | 'tafsir' | 'copy' | 'share';

const ACTIONS: { key: ActionKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'listen', label: 'الاستماع للآية', icon: 'volume-high-outline' },
  { key: 'tilawa', label: 'تشغيل التلاوة', icon: 'play-circle-outline' },
  { key: 'tafsir', label: 'تفسير الآية', icon: 'book-outline' },
  { key: 'copy', label: 'نسخ الآية', icon: 'copy-outline' },
  { key: 'share', label: 'مشاركة الآية', icon: 'share-social-outline' },
];

export interface AyahActionMenuProps {
  backgroundColor?: string;
  borderColor?: string;
  onListenAyah: () => void;
  onPlayTilawa: () => void;
  onTafsir: () => void;
  onCopy: () => void;
  onShare: () => void;
  onClose: () => void;
}

/** Centered modal with two-column actions shown when one ayah is selected. */
export function AyahActionMenu(props: AyahActionMenuProps) {
  const run: Record<ActionKey, () => void> = {
    listen: props.onListenAyah,
    tilawa: props.onPlayTilawa,
    tafsir: props.onTafsir,
    copy: props.onCopy,
    share: props.onShare,
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={props.onClose} statusBarTranslucent>
      <Pressable
        onPress={props.onClose}
        style={{ flex: 1, backgroundColor: SCRIM, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}
      >
        <Pressable
          onPress={() => undefined}
          style={{
            width: '100%',
            maxWidth: 380,
            backgroundColor: props.backgroundColor ?? '#FFFFFF',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: props.borderColor ?? 'rgba(0, 0, 0, 0.08)',
            padding: 16,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.18,
            shadowRadius: 24,
            elevation: 10,
          }}
        >
          <Pressable onPress={props.onClose} hitSlop={8} accessibilityLabel="إغلاق" style={{ alignSelf: 'flex-start', marginBottom: 10 }}>
            <Ionicons name="close" size={20} color={NAVY} />
          </Pressable>
          <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            {ACTIONS.map((action) => (
              <Pressable
                key={action.key}
                onPress={run[action.key]}
                accessibilityRole="button"
                accessibilityLabel={action.label}
                style={({ pressed }) => ({
                  width: '48.5%',
                  minHeight: 58,
                  borderRadius: 16,
                  backgroundColor: pressed ? '#E8EAED' : TILE,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  paddingHorizontal: 12,
                })}
              >
                <Ionicons name={action.icon} size={22} color={NAVY} />
                <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: '#1A1A1A' }}>{action.label}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
