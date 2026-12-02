import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { FONTS } from '../src/theme';
import { useData, useSettings, useTheme, useToast } from '../src/store';
import { ar, copyText, shareText, stripT } from '../src/util';
import { NAMES } from '../src/data';
import { Ornament, PatternBG } from '../src/art';
import { Empty, Sheet } from '../src/ui';
import { MOSQUE_IMAGES } from '../assets/images';

/* ─── Luxury Serene Design Tokens ───────────────────────────── */
const NAVY = '#0A1C38';
const GOLD = '#C9A96E';

/* ─── Luxury Number Medallion Component ─────────────────────── */
function NumberMedallion({
  n,
  size = 40,
  isFav = false,
  isDark = false,
}: {
  n: number;
  size?: number;
  isFav?: boolean;
  isDark?: boolean;
}) {
  const c = size / 2;
  const strokeColor = isFav ? GOLD : isDark ? 'rgba(201,169,110,0.50)' : 'rgba(201,169,110,0.55)';
  const fillColor = isFav
    ? isDark
      ? 'rgba(201,169,110,0.22)'
      : '#FAF5EB'
    : isDark
    ? 'rgba(201,169,110,0.10)'
    : '#FAF7F2';
  const textColor = isFav ? GOLD : isDark ? '#FFFFFF' : NAVY;
  const r1 = size * 0.44;
  const r2 = size * 0.38;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Outer circular medallion */}
        <Circle cx={c} cy={c} r={r1} stroke={strokeColor} strokeWidth={1} fill={fillColor} />
        {/* Inner delicate hairline dashed ring */}
        <Circle
          cx={c}
          cy={c}
          r={r2}
          stroke={strokeColor}
          strokeWidth={0.7}
          strokeDasharray="2.5 1.5"
          fill="none"
          opacity={0.65}
        />
        {/* Four cardinal micro-dots for authentic Islamic luxury feel */}
        <Circle cx={c} cy={c - r1} r={1.2} fill={strokeColor} />
        <Circle cx={c} cy={c + r1} r={1.2} fill={strokeColor} />
        <Circle cx={c - r1} cy={c} r={1.2} fill={strokeColor} />
        <Circle cx={c + r1} cy={c} r={1.2} fill={strokeColor} />
      </Svg>
      {/* Centered Arabic numeral */}
      <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
        <Text
          style={{
            fontFamily: FONTS.uiBold,
            fontSize: n >= 100 ? size * 0.28 : size * 0.32,
            color: textColor,
            textAlign: 'center',
          }}>
          {ar(n)}
        </Text>
      </View>
    </View>
  );
}

export default function Names() {
  const { data, fav, isFav } = useData();
  const { settings } = useSettings();
  const { qs } = useTheme();
  const { show } = useToast();
  const router = useRouter();
  const ins = useSafeAreaInsets();

  const isDark = settings.mode === 'dark';
  const BG_COLOR = isDark ? '#051020' : '#F8F9FA';
  const CARD_BG = isDark ? '#0A1C38' : '#FFFFFF';
  const BORDER_COLOR = isDark ? 'rgba(201,169,110,0.22)' : '#E8E2D8';
  const MUTED_COLOR = isDark ? '#94A3B8' : '#78716C';
  const PARCHMENT_BG = isDark ? '#071426' : '#FCFAF7';

  const [q, setQ] = useState('');
  const [fo, setFo] = useState(false);
  const [open, setOpen] = useState(0);

  const list = useMemo(() => {
    let l = fo ? NAMES.filter((x) => data.favN.indexOf(x.id) >= 0) : NAMES;
    const s = stripT(q.trim().toLowerCase());
    if (s) {
      l = l.filter(
        (x) =>
          stripT(x.ar).indexOf(s) >= 0 ||
          x.tr.toLowerCase().indexOf(s) >= 0 ||
          x.mean.indexOf(q.trim()) >= 0,
      );
    }
    return l;
  }, [q, fo, data.favN]);

  const cur = open ? NAMES[open - 1] : null;

  const toggle = (id: number) => {
    const r = fav('N', id);
    show(r ? 'أُزيل من المفضلة' : 'حُفظ الاسم في المفضلة ⭐', r ? 'info' : 'success', {
      label: 'تراجع',
      onPress: () => fav('N', id),
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: BG_COLOR }}>
      {/* ── Status bar spacer ── */}
      <View style={{ height: ins.top + 6 }} />

      {/* ── Symmetrical Serene Navigation Header ── */}
      <View
        style={{
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingBottom: 12,
        }}>
        {/* Back button */}
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: CARD_BG,
            borderWidth: 1,
            borderColor: BORDER_COLOR,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="chevron-forward" size={19} color={isDark ? '#FFFFFF' : NAVY} />
        </Pressable>

        {/* Title */}
        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 22,
              color: isDark ? '#FFFFFF' : NAVY,
              letterSpacing: 0.3,
            }}>
            أسماء الله الحسنى
          </Text>
          <Text
            style={{
              fontFamily: FONTS.uiMed,
              fontSize: 11.5,
              color: MUTED_COLOR,
              marginTop: 1,
            }}>
            {ar(99)} اسماً مباركاً · من أحصاها دخل الجنة
          </Text>
        </View>

        {/* Random Shuffle / Inspiration Button */}
        <Pressable
          onPress={() => setOpen(1 + Math.floor(Math.random() * 99))}
          hitSlop={8}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            backgroundColor: isDark ? 'rgba(201,169,110,0.15)' : '#FAF5EB',
            borderWidth: 1,
            borderColor: 'rgba(201,169,110,0.40)',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="sparkles" size={18} color={GOLD} />
        </Pressable>
      </View>

      {/* ── Main List ── */}
      <FlatList
        data={list}
        keyExtractor={(x) => String(x.id)}
        initialNumToRender={14}
        windowSize={9}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            {/* ── Segmented Filter Toggle ── */}
            <View
              style={{
                backgroundColor: CARD_BG,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: BORDER_COLOR,
                padding: 4,
                flexDirection: 'row-reverse',
              }}>
              <Pressable
                onPress={() => setFo(false)}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  alignItems: 'center',
                  borderRadius: 11,
                  flexDirection: 'row-reverse',
                  justifyContent: 'center',
                  gap: 7,
                  backgroundColor: !fo ? (isDark ? GOLD : NAVY) : 'transparent',
                }}>
                <Ionicons
                  name="grid-outline"
                  size={14}
                  color={!fo ? (isDark ? '#071224' : '#FFFFFF') : MUTED_COLOR}
                />
                <Text
                  style={{
                    fontFamily: FONTS.uiBold,
                    fontSize: 12.5,
                    color: !fo ? (isDark ? '#071224' : '#FFFFFF') : MUTED_COLOR,
                  }}>
                  كل الأسماء (٩٩)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setFo(true)}
                style={{
                  flex: 1,
                  paddingVertical: 9,
                  alignItems: 'center',
                  borderRadius: 11,
                  flexDirection: 'row-reverse',
                  justifyContent: 'center',
                  gap: 7,
                  backgroundColor: fo ? (isDark ? GOLD : NAVY) : 'transparent',
                }}>
                <Ionicons
                  name={fo ? 'star' : 'star-outline'}
                  size={14}
                  color={fo ? (isDark ? '#071224' : '#FFFFFF') : MUTED_COLOR}
                />
                <Text
                  style={{
                    fontFamily: FONTS.uiBold,
                    fontSize: 12.5,
                    color: fo ? (isDark ? '#071224' : '#FFFFFF') : MUTED_COLOR,
                  }}>
                  المفضلة ({ar(data.favN.length)})
                </Text>
              </Pressable>
            </View>

            {/* ── Hero Card ── */}
            {!q && (
              <View
                style={{
                  borderRadius: 22,
                  overflow: 'hidden',
                  height: 185,
                  borderWidth: 1,
                  borderColor: 'rgba(201,169,110,0.35)',
                  backgroundColor: '#070F1E',
                  shadowColor: '#0A1C38',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.18,
                  shadowRadius: 10,
                  elevation: 3,
                }}>
                {/* Mosque photo */}
                <Image
                  source={MOSQUE_IMAGES.night}
                  blurRadius={3}
                  style={{ position: 'absolute', width: '100%', height: '100%' }}
                  resizeMode="cover"
                />

                {/* Deep gradient overlay */}
                <LinearGradient
                  colors={['rgba(7,18,36,0.70)', 'rgba(7,18,36,0.25)', 'rgba(7,18,36,0.92)']}
                  locations={[0, 0.45, 1]}
                  style={{ position: 'absolute', width: '100%', height: '100%' }}
                />

                {/* Geometric SVG pattern overlay */}
                <PatternBG color={GOLD} opacity={0.06} />

                <View
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingHorizontal: 20,
                    gap: 8,
                  }}>
                  {/* Gold ornament above */}
                  <Ornament width={190} color={GOLD} />

                  {/* Quranic verse */}
                  <Text
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 21,
                      color: '#FFFFFF',
                      textAlign: 'center',
                      lineHeight: 34,
                      letterSpacing: 0.3,
                      textShadowColor: 'rgba(0,0,0,0.5)',
                      textShadowOffset: { width: 0, height: 1 },
                      textShadowRadius: 3,
                    }}>
                    وَلِلَّهِ الْأَسْمَاءُ الْحُسْنَى فَادْعُوهُ بِهَا
                  </Text>

                  {/* Gold ornament below */}
                  <Ornament width={190} color={GOLD} />

                  {/* Surah reference */}
                  <View
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      borderWidth: 1,
                      borderColor: 'rgba(201,169,110,0.35)',
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      marginTop: 2,
                    }}>
                    <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: GOLD }}>
                      سورة الأعراف · الآية ١٨٠
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {/* ── Search Bar ── */}
            <View
              style={{
                backgroundColor: CARD_BG,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(201,169,110,0.25)' : BORDER_COLOR,
                height: 48,
                paddingHorizontal: 14,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                gap: 10,
              }}>
              <Ionicons name="search-outline" size={19} color={GOLD} />
              <TextInput
                value={q}
                onChangeText={setQ}
                placeholder="ابحث عن اسم جليل أو معناه..."
                placeholderTextColor={MUTED_COLOR}
                style={{
                  flex: 1,
                  fontFamily: FONTS.ui,
                  fontSize: 13,
                  color: isDark ? '#FFFFFF' : NAVY,
                  textAlign: 'right',
                  paddingVertical: 0,
                }}
              />
              {q ? (
                <Pressable onPress={() => setQ('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={MUTED_COLOR} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const favorited = isFav('N', item.id);
          return (
            <Pressable
              onPress={() => setOpen(item.id)}
              style={({ pressed }) => ({
                backgroundColor: pressed
                  ? isDark
                    ? '#0F264A'
                    : '#FAF8F5'
                  : CARD_BG,
                borderRadius: 16,
                paddingHorizontal: 18,
                paddingVertical: 15,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderWidth: 1,
                borderColor: favorited
                  ? 'rgba(201,169,110,0.38)'
                  : isDark
                  ? 'rgba(255,255,255,0.07)'
                  : '#EDE7DC',
                marginBottom: 10,
              })}>
              {/* Right: Quiet Numeral + Name & Meaning */}
              <View
                style={{
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  gap: 14,
                  flex: 1,
                }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: favorited
                      ? isDark
                        ? 'rgba(201,169,110,0.16)'
                        : '#FAF4E8'
                      : isDark
                      ? 'rgba(255,255,255,0.04)'
                      : '#F7F4EE',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.uiBold,
                      fontSize: 14.5,
                      color: favorited ? GOLD : MUTED_COLOR,
                    }}>
                    {ar(item.id)}
                  </Text>
                </View>

                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 23,
                      lineHeight: 38,
                      paddingVertical: 2,
                      color: isDark ? '#FFFFFF' : NAVY,
                      textAlign: 'right',
                    }}>
                    {item.ar}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontFamily: FONTS.ui,
                      fontSize: 12.5,
                      lineHeight: 20,
                      color: MUTED_COLOR,
                      textAlign: 'right',
                      marginTop: 2,
                    }}>
                    {item.mean}
                  </Text>
                </View>
              </View>

              {/* Left: Quiet Favorite Star */}
              <Pressable
                onPress={() => toggle(item.id)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={favorited ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                style={{ paddingLeft: 4, paddingVertical: 6 }}>
                <Ionicons
                  name={favorited ? 'star' : 'star-outline'}
                  size={18}
                  color={favorited ? GOLD : isDark ? '#475569' : '#CBD5E1'}
                />
              </Pressable>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Empty
            icon="star-outline"
            title="لا توجد نتائج"
            desc="جرّب البحث بالاسم الجليل أو المعنى أو النطق اللاتيني."
          />
        }
        ListFooterComponent={
          <View
            style={{
              backgroundColor: isDark ? '#071224' : NAVY,
              borderRadius: 20,
              paddingHorizontal: 22,
              paddingVertical: 22,
              alignItems: 'center',
              marginTop: 10,
              gap: 10,
              borderWidth: 1,
              borderColor: 'rgba(201,169,110,0.35)',
              overflow: 'hidden',
              shadowColor: '#0A1C38',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.15,
              shadowRadius: 8,
              elevation: 2,
            }}>
            {/* Subtle geometric pattern in footer */}
            <PatternBG color={GOLD} opacity={0.06} />
            <Ornament width={180} color={GOLD} />
            <Text
              style={{
                fontFamily: FONTS.display,
                fontSize: 18,
                color: '#FFFFFF',
                textAlign: 'center',
                lineHeight: 32,
              }}>
              « إِنَّ لِلَّهِ تِسْعَةً وَتِسْعِينَ اسْمًا، مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ »
            </Text>
            <Ornament width={180} color={GOLD} />
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderWidth: 1,
                borderColor: 'rgba(201,169,110,0.30)',
              }}>
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: GOLD, textAlign: 'center' }}>
                متفق عليه
              </Text>
            </View>
          </View>
        }
      />

      {/* ── Name Detail Sheet ── */}
      <Sheet
        visible={!!cur}
        onClose={() => setOpen(0)}
        title={cur ? `الاسم ${ar(cur.id)} من ٩٩` : ''}>
        {cur ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24, paddingHorizontal: 4 }}>
            {/* ── Detail Sanctuary Card ── */}
            <View
              style={{
                borderRadius: 22,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: 'rgba(201,169,110,0.40)',
                backgroundColor: isDark ? '#071224' : NAVY,
                shadowColor: '#0A1C38',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.2,
                shadowRadius: 10,
                elevation: 4,
              }}>
              <PatternBG color={GOLD} opacity={0.08} />
              <View
                style={{
                  alignItems: 'center',
                  paddingTop: 26,
                  paddingBottom: 24,
                  paddingHorizontal: 20,
                  gap: 10,
                }}>
                {/* Grand Concentric Number Medallion */}
                <NumberMedallion
                  n={cur.id}
                  size={52}
                  isFav={isFav('N', cur.id)}
                  isDark={true}
                />

                {/* Gold ornament divider */}
                <Ornament width={160} color={GOLD} />

                {/* Arabic name in majestic calligraphy */}
                <Text
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 44,
                    color: '#FFFFFF',
                    textAlign: 'center',
                    lineHeight: 60,
                    letterSpacing: 1,
                  }}>
                  {cur.ar}
                </Text>

                {/* Transliteration */}
                <View
                  style={{
                    backgroundColor: 'rgba(201,169,110,0.18)',
                    borderWidth: 1,
                    borderColor: 'rgba(201,169,110,0.40)',
                    borderRadius: 999,
                    paddingHorizontal: 14,
                    paddingVertical: 4,
                  }}>
                  <Text
                    style={{
                      fontFamily: FONTS.uiMed,
                      fontSize: 12.5,
                      color: GOLD,
                      letterSpacing: 1.2,
                      textAlign: 'center',
                    }}>
                    {cur.tr}
                  </Text>
                </View>
              </View>
            </View>

            {/* ── Meaning Box ── */}
            <View
              style={{
                backgroundColor: PARCHMENT_BG,
                borderRadius: 18,
                borderWidth: 1,
                borderColor: isDark
                  ? 'rgba(201,169,110,0.25)'
                  : 'rgba(201,169,110,0.35)',
                paddingHorizontal: 20,
                paddingVertical: 20,
                marginTop: 14,
                alignItems: 'center',
                gap: 10,
                shadowColor: '#0A1C38',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isDark ? 0.2 : 0.04,
                shadowRadius: 6,
                elevation: 1,
              }}>
              <Ornament width={140} color={GOLD} />
              <Text
                style={{
                  fontFamily: FONTS.displayReg,
                  fontSize: 17,
                  lineHeight: 30,
                  color: isDark ? '#F8FAFC' : '#0B1E38',
                  textAlign: 'center',
                  writingDirection: 'rtl',
                }}>
                {cur.mean}
              </Text>
            </View>

            {/* ── Full Width Favorite Button ── */}
            <Pressable
              onPress={() => toggle(cur.id)}
              style={({ pressed }) => ({
                backgroundColor: isFav('N', cur.id)
                  ? pressed
                    ? '#E2C792'
                    : GOLD
                  : isDark
                  ? '#071224'
                  : NAVY,
                borderWidth: 1,
                borderColor: isFav('N', cur.id) ? GOLD : 'rgba(201,169,110,0.35)',
                borderRadius: 14,
                height: 48,
                paddingHorizontal: 16,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 14,
              })}>
              <Ionicons
                name={isFav('N', cur.id) ? 'star' : 'star-outline'}
                size={18}
                color={isFav('N', cur.id) ? '#071224' : '#FFFFFF'}
              />
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONTS.uiBold,
                  fontSize: 13,
                  color: isFav('N', cur.id) ? '#071224' : '#FFFFFF',
                  textAlign: 'center',
                }}>
                {isFav('N', cur.id) ? 'الاسم محفوظ في المفضلة' : 'إضافة إلى الأسماء المفضلة'}
              </Text>
            </Pressable>

            {/* ── Copy & Share ── */}
            <View style={{ flexDirection: 'row-reverse', gap: 10, marginTop: 10 }}>
              <Pressable
                onPress={async () => {
                  const ok = await copyText(cur.ar + ' — ' + cur.mean);
                  show(ok ? 'نُسخ الاسم المبارك' : 'تعذّر النسخ', ok ? 'success' : 'error');
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: pressed
                    ? isDark
                      ? 'rgba(255,255,255,0.12)'
                      : '#E2E8F0'
                    : isDark
                    ? 'rgba(255,255,255,0.08)'
                    : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: BORDER_COLOR,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}>
                <Ionicons name="copy-outline" size={16} color={isDark ? '#CBD5E1' : NAVY} />
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>
                  نسخ
                </Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  const r = await shareText(
                    cur.ar + ' — ' + cur.mean + '\n\nمن أسماء الله الحسنى · تطبيق أثر 🌙',
                  );
                  if (r === 'copied') show('نُسخ للمشاركة');
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: pressed
                    ? isDark
                      ? 'rgba(255,255,255,0.12)'
                      : '#E2E8F0'
                    : isDark
                    ? 'rgba(255,255,255,0.08)'
                    : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: BORDER_COLOR,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}>
                <Ionicons name="share-social-outline" size={16} color={isDark ? '#CBD5E1' : NAVY} />
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>
                  مشاركة
                </Text>
              </Pressable>
            </View>

            {/* ── Prev / Next navigation ── */}
            <View style={{ flexDirection: 'row-reverse', gap: 10, marginTop: 10 }}>
              <Pressable
                onPress={() => setOpen(((cur.id - 2 + 99) % 99) + 1)}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: pressed
                    ? isDark
                      ? 'rgba(255,255,255,0.12)'
                      : '#E2E8F0'
                    : CARD_BG,
                  borderWidth: 1,
                  borderColor: BORDER_COLOR,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}>
                <Ionicons name="chevron-forward" size={16} color={MUTED_COLOR} />
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONTS.uiMed, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>
                  الاسم السابق
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setOpen((cur.id % 99) + 1)}
                style={({ pressed }) => ({
                  flex: 1,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: pressed
                    ? isDark
                      ? 'rgba(255,255,255,0.12)'
                      : '#E2E8F0'
                    : CARD_BG,
                  borderWidth: 1,
                  borderColor: BORDER_COLOR,
                  flexDirection: 'row-reverse',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                })}>
                <Text
                  numberOfLines={1}
                  style={{ fontFamily: FONTS.uiMed, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>
                  الاسم التالي
                </Text>
                <Ionicons name="chevron-back" size={16} color={MUTED_COLOR} />
              </Pressable>
            </View>
          </ScrollView>
        ) : null}
      </Sheet>
    </View>
  );
}
