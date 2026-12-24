import React, { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONTS } from '../../theme';
import { MUYASSAR_COPY, TAFSIR_INLINE_LAYOUT } from './tafsirConstants';

export interface InlineTafsirViewProps {
  /** Commentary for this ayah once available; `null` while the surah is not loaded. */
  text: string | null;
  /** The surah request is still in flight. */
  loading: boolean;
  /** The surah request failed and this ayah has nothing cached. */
  failed: boolean;
  onRetry: () => void;
  ink: string;
  muted: string;
  accent: string;
  background: string;
}

/**
 * Commentary under a single ayah. Purely presentational: data and retry come from
 * {@link useMuyassarSurah}, so this view only maps the four display states.
 */
export const InlineTafsirView = memo(function InlineTafsirView(props: InlineTafsirViewProps) {
  const { text, loading, failed, ink, background } = props;
  return (
    <View style={panelStyle(background)}>
      {text ? <TafsirBody text={text} ink={ink} /> : null}
      {!text && failed ? <InlineError {...props} /> : null}
      {!text && !failed && loading ? <InlineSkeleton accent={props.accent} /> : null}
      {!text && !failed && !loading ? <InlineEmpty ink={props.muted} /> : null}
    </View>
  );
});

function panelStyle(background: string) {
  return {
    marginTop: TAFSIR_INLINE_LAYOUT.gap,
    padding: TAFSIR_INLINE_LAYOUT.padding,
    borderRadius: TAFSIR_INLINE_LAYOUT.radius,
    backgroundColor: background,
  } as const;
}

function TafsirBody({ text, ink }: { text: string; ink: string }) {
  return (
    <Text
      style={{
        fontFamily: FONTS.displayReg,
        fontSize: TAFSIR_INLINE_LAYOUT.fontSize,
        lineHeight: TAFSIR_INLINE_LAYOUT.lineHeight,
        color: ink,
        textAlign: 'right',
        writingDirection: 'rtl',
      }}
    >
      {text}
    </Text>
  );
}

function InlineEmpty({ ink }: { ink: string }) {
  return (
    <Text style={{ fontFamily: FONTS.ui, fontSize: 13, lineHeight: 22, color: ink, textAlign: 'right' }}>
      {MUYASSAR_COPY.empty}
    </Text>
  );
}

function InlineError(props: InlineTafsirViewProps) {
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Ionicons name="cloud-offline-outline" size={20} color={props.muted} />
      <Text style={{ fontFamily: FONTS.ui, fontSize: 12, lineHeight: 20, color: props.ink, textAlign: 'center' }}>
        {MUYASSAR_COPY.error}
      </Text>
      <Pressable
        onPress={props.onRetry}
        accessibilityRole="button"
        accessibilityLabel={MUYASSAR_COPY.retry}
        hitSlop={8}
        style={{ borderWidth: 1, borderColor: props.accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 5 }}
      >
        <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12, color: props.accent }}>{MUYASSAR_COPY.retry}</Text>
      </Pressable>
    </View>
  );
}

function InlineSkeleton({ accent }: { accent: string }) {
  const pulse = useRef(new Animated.Value(0.35)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View accessibilityLabel={MUYASSAR_COPY.loading}>
      {Array.from({ length: TAFSIR_INLINE_LAYOUT.skeletonLines }, (_, index) => (
        <Animated.View
          key={index}
          style={{
            height: TAFSIR_INLINE_LAYOUT.skeletonHeight,
            borderRadius: TAFSIR_INLINE_LAYOUT.skeletonHeight / 2,
            backgroundColor: accent,
            opacity: pulse,
            marginBottom: 8,
            width: index === TAFSIR_INLINE_LAYOUT.skeletonLines - 1 ? '62%' : '100%',
            alignSelf: 'flex-end',
          }}
        />
      ))}
    </View>
  );
}
