import React from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { surah } from '../../data';
import { FONTS } from '../../theme';
import { ar } from '../../util';
import { InlineTafsirView } from './InlineTafsirView';
import { MUYASSAR_COPY } from './tafsirConstants';
import { useMuyassarSurah } from './useMuyassarTafsir';

const SCRIM = 'rgba(10, 16, 28, 0.45)';

export interface MuyassarTafsirModalProps {
  surahNo: number;
  ayahNo: number | null;
  onClose: () => void;
  paper: string;
  ink: string;
  accent: string;
  muted: string;
  border: string;
  tafsirBg: string;
}

/**
 * Centered modal displaying King Fahd Complex Tafsir Al-Muyassar for one ayah.
 * Only fetches/reads when `ayahNo` is non-null.
 */
export function MuyassarTafsirModal(props: MuyassarTafsirModalProps) {
  const { surahNo, ayahNo, onClose, paper, ink, accent, muted, border, tafsirBg } = props;
  if (ayahNo == null) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: SCRIM, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18 }}
      >
        <Pressable
          onPress={() => undefined}
          style={{
            width: '100%',
            maxWidth: 420,
            maxHeight: '78%',
            backgroundColor: paper,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: border,
            padding: 18,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.18,
            shadowRadius: 24,
            elevation: 10,
          }}
        >
          <MuyassarModalBody
            surahNo={surahNo}
            ayahNo={ayahNo}
            onClose={onClose}
            ink={ink}
            accent={accent}
            muted={muted}
            tafsirBg={tafsirBg}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function MuyassarModalBody(props: {
  surahNo: number;
  ayahNo: number;
  onClose: () => void;
  ink: string;
  accent: string;
  muted: string;
  tafsirBg: string;
}) {
  const { surahNo, ayahNo, onClose, ink, accent, muted, tafsirBg } = props;
  const meta = surah(surahNo);
  const ayahText = meta?.text[ayahNo - 1] ?? '';
  const tafsir = useMuyassarSurah(surahNo);
  const text = tafsir.passages[ayahNo] ?? null;

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="إغلاق">
          <Ionicons name="close" size={20} color={ink} />
        </Pressable>
        <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: accent }}>
          {meta?.ar} · الآية {ar(ayahNo)}
        </Text>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {ayahText ? (
          <Text
            style={{
              fontFamily: FONTS.quran,
              fontSize: 22,
              lineHeight: 40,
              color: ink,
              textAlign: 'right',
              writingDirection: 'rtl',
              marginBottom: 8,
            }}
          >
            {ayahText} <Text style={{ color: accent }}>{ar(ayahNo)}</Text>
          </Text>
        ) : null}
        <InlineTafsirView
          text={text}
          loading={tafsir.status === 'loading'}
          failed={tafsir.status === 'error'}
          onRetry={tafsir.retry}
          ink={ink}
          muted={muted}
          accent={accent}
          background={tafsirBg}
        />
        <Text
          style={{
            fontFamily: FONTS.ui,
            fontSize: 11,
            lineHeight: 20,
            color: muted,
            textAlign: 'center',
            marginTop: 10,
          }}
        >
          {MUYASSAR_COPY.source}
        </Text>
      </ScrollView>
    </>
  );
}
