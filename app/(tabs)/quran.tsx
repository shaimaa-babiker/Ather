import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS } from '../../src/theme';
import { useData, useTheme } from '../../src/store';
import { ar, stripT } from '../../src/util';
import { SURAHS, type Surah, surah } from '../../src/data';
import { PatternBG } from '../../src/art';
import { MOSQUE_IMAGES } from '../../assets/images';
import { printedPageLocation } from '../../src/engine/pageLocation';

/* ─── Tab Types ─────────────────────────────────────────────────── */
type IndexTab = 'surah' | 'juz' | 'page';

/* ─── Static Juz Data (Medina Mushaf Standard) ──────────────────── */
const JUZ_NAMES = [
  'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس',
  'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر',
  'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر',
  'السادس عشر', 'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرون',
  'الحادي والعشرون', 'الثاني والعشرون', 'الثالث والعشرون', 'الرابع والعشرون', 'الخامس والعشرون',
  'السادس والعشرون', 'السابع والعشرون', 'الثامن والعشرون', 'التاسع والعشرون', 'الثلاثون',
];

export interface JuzItem {
  juz: number;
  name: string;
  surah: number;
  surahName: string;
  ayah: number;
  page: number;
  hizb: number;
}

const JUZ_ITEMS: JuzItem[] = [
  { juz: 1, name: 'الأول', surah: 1, surahName: 'الفاتحة', ayah: 1, page: 1, hizb: 1 },
  { juz: 2, name: 'الثاني', surah: 2, surahName: 'البقرة', ayah: 142, page: 22, hizb: 3 },
  { juz: 3, name: 'الثالث', surah: 2, surahName: 'البقرة', ayah: 253, page: 42, hizb: 5 },
  { juz: 4, name: 'الرابع', surah: 3, surahName: 'آل عمران', ayah: 93, page: 62, hizb: 7 },
  { juz: 5, name: 'الخامس', surah: 4, surahName: 'النساء', ayah: 24, page: 82, hizb: 9 },
  { juz: 6, name: 'السادس', surah: 4, surahName: 'النساء', ayah: 148, page: 102, hizb: 11 },
  { juz: 7, name: 'السابع', surah: 5, surahName: 'المائدة', ayah: 82, page: 121, hizb: 13 },
  { juz: 8, name: 'الثامن', surah: 6, surahName: 'الأنعام', ayah: 111, page: 142, hizb: 15 },
  { juz: 9, name: 'التاسع', surah: 7, surahName: 'الأعراف', ayah: 88, page: 162, hizb: 17 },
  { juz: 10, name: 'العاشر', surah: 8, surahName: 'الأنفال', ayah: 41, page: 182, hizb: 19 },
  { juz: 11, name: 'الحادي عشر', surah: 9, surahName: 'التوبة', ayah: 93, page: 201, hizb: 21 },
  { juz: 12, name: 'الثاني عشر', surah: 11, surahName: 'هود', ayah: 6, page: 222, hizb: 23 },
  { juz: 13, name: 'الثالث عشر', surah: 12, surahName: 'يوسف', ayah: 53, page: 242, hizb: 25 },
  { juz: 14, name: 'الرابع عشر', surah: 15, surahName: 'الحجر', ayah: 1, page: 262, hizb: 27 },
  { juz: 15, name: 'الخامس عشر', surah: 17, surahName: 'الإسراء', ayah: 1, page: 282, hizb: 29 },
  { juz: 16, name: 'السادس عشر', surah: 18, surahName: 'الكهف', ayah: 75, page: 302, hizb: 31 },
  { juz: 17, name: 'السابع عشر', surah: 21, surahName: 'الأنبياء', ayah: 1, page: 322, hizb: 33 },
  { juz: 18, name: 'الثامن عشر', surah: 23, surahName: 'المؤمنون', ayah: 1, page: 342, hizb: 35 },
  { juz: 19, name: 'التاسع عشر', surah: 25, surahName: 'الفرقان', ayah: 21, page: 362, hizb: 37 },
  { juz: 20, name: 'العشرون', surah: 27, surahName: 'النمل', ayah: 56, page: 382, hizb: 39 },
  { juz: 21, name: 'الحادي والعشرون', surah: 29, surahName: 'العنكبوت', ayah: 46, page: 402, hizb: 41 },
  { juz: 22, name: 'الثاني والعشرون', surah: 33, surahName: 'الأحزاب', ayah: 31, page: 422, hizb: 43 },
  { juz: 23, name: 'الثالث والعشرون', surah: 36, surahName: 'يس', ayah: 28, page: 442, hizb: 45 },
  { juz: 24, name: 'الرابع والعشرون', surah: 39, surahName: 'الزمر', ayah: 32, page: 462, hizb: 47 },
  { juz: 25, name: 'الخامس والعشرون', surah: 41, surahName: 'فصلت', ayah: 47, page: 482, hizb: 49 },
  { juz: 26, name: 'السادس والعشرون', surah: 46, surahName: 'الأحقاف', ayah: 1, page: 502, hizb: 51 },
  { juz: 27, name: 'السابع والعشرون', surah: 51, surahName: 'الذاريات', ayah: 31, page: 522, hizb: 53 },
  { juz: 28, name: 'الثامن والعشرون', surah: 58, surahName: 'المجادلة', ayah: 1, page: 542, hizb: 55 },
  { juz: 29, name: 'التاسع والعشرون', surah: 67, surahName: 'الملك', ayah: 1, page: 562, hizb: 57 },
  { juz: 30, name: 'الثلاثون', surah: 78, surahName: 'النبإ', ayah: 1, page: 582, hizb: 59 },
];

/* ─── Static Pages Data (604 Pages) ─────────────────────────────── */
export interface PageItem {
  page: number;
  surah: number;
  surahName: string;
  juz: number;
  hizb: number;
}

const PAGE_ITEMS: PageItem[] = Array.from({ length: 604 }, (_, i) => {
  const p = i + 1;
  const loc = printedPageLocation(p);
  const s = surah(loc.surah);
  return {
    page: p,
    surah: loc.surah,
    surahName: s ? s.ar : '',
    juz: loc.juz,
    hizb: loc.hizb,
  };
});

export default function Quran() {
  const router = useRouter();
  const ins = useSafeAreaInsets();
  const { data } = useData();
  const { dark } = useTheme();

  const [tab, setTab] = useState<IndexTab>('surah');
  const [q, setQ] = useState('');

  const last = data.last && surah(data.last.s);

  /* ─── Serene Eye-Comfort Palette ────────────────────────────────── */
  const BG = dark ? '#071422' : '#F8F9FA';
  const CARD = dark ? '#0A1C38' : '#FFFFFF';
  const CARD_PRESSED = dark ? '#102848' : '#F4F6F8';
  const BORDER = dark ? 'rgba(255,255,255,0.08)' : '#E8E2D8';
  const NAVY = dark ? '#F8F9FA' : '#0A1C38';
  const MUTED = dark ? '#94A3B8' : '#78716C';
  const GOLD = '#C9A96E';
  const SEARCH_BG = dark ? '#0A1C38' : '#FFFFFF';
  const TAB_BG = dark ? '#0A1C38' : '#F1F3F5';
  const TAB_ACTIVE_BG = dark ? '#102848' : '#FFFFFF';

  /* ─── Filtered Surah List ─────────────────────────────────────── */
  const filteredSurahs = useMemo(() => {
    const x = stripT(q.trim().toLowerCase());
    if (!x) return SURAHS;
    return SURAHS.filter((s) => {
      return (
        stripT(s.ar).toLowerCase().includes(x) ||
        s.en.toLowerCase().includes(x) ||
        String(s.n) === x ||
        ar(s.n) === x ||
        `سورة ${stripT(s.ar)}`.toLowerCase().includes(x)
      );
    });
  }, [q]);

  /* ─── Filtered Juz List ───────────────────────────────────────── */
  const filteredJuz = useMemo(() => {
    const x = stripT(q.trim().toLowerCase());
    if (!x) return JUZ_ITEMS;
    return JUZ_ITEMS.filter((j) => {
      return (
        String(j.juz) === x ||
        ar(j.juz) === x ||
        stripT(j.name).toLowerCase().includes(x) ||
        stripT(j.surahName).toLowerCase().includes(x) ||
        `جزء ${stripT(j.name)}`.toLowerCase().includes(x) ||
        `الجزء ${stripT(j.name)}`.toLowerCase().includes(x) ||
        `جزء ${j.juz}`.includes(x) ||
        `الجزء ${j.juz}`.includes(x)
      );
    });
  }, [q]);

  /* ─── Filtered Page List ──────────────────────────────────────── */
  const filteredPages = useMemo(() => {
    const x = stripT(q.trim().toLowerCase());
    if (!x) return PAGE_ITEMS;
    return PAGE_ITEMS.filter((item) => {
      return (
        String(item.page) === x ||
        ar(item.page) === x ||
        stripT(item.surahName).toLowerCase().includes(x) ||
        `صفحة ${item.page}`.includes(x) ||
        `صفحة ${ar(item.page)}`.includes(x) ||
        `الصفحة ${item.page}`.includes(x)
      );
    });
  }, [q]);

  const resumedSurah = data.last?.s;
  const rowSkin = (pressed: boolean) => ({
    backgroundColor: pressed ? CARD_PRESSED : CARD,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    paddingVertical: 15,
    paddingHorizontal: 16,
    marginBottom: 10,
    flexDirection: 'row-reverse' as const,
    alignItems: 'center' as const,
    gap: 14,
  });

  /* Surah index: warm paper, one quiet number, Arabic name with room for the marks. */
  const renderSurahItem = ({ item: s }: { item: Surah }) => {
    const marked = resumedSurah === s.n;
    return (
      <Pressable
        onPress={() => router.push(`/surah/${s.n}`)}
        accessibilityRole="button"
        accessibilityLabel={`سورة ${s.ar}`}
        style={({ pressed }) => rowSkin(pressed)}>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 22,
              lineHeight: 42,
              paddingVertical: 2,
              color: NAVY,
              textAlign: 'right',
            }}>
            {s.ar}
          </Text>
          <Text style={{ fontFamily: FONTS.ui, fontSize: 13, lineHeight: 20, color: MUTED, marginTop: 2, textAlign: 'right' }}>
            {marked ? 'آخر قراءة · ' : ''}{s.place} · {ar(s.ayat)} آيات · ص {ar(s.page)}
          </Text>
        </View>
      </Pressable>
    );
  };

  /* ─── 2. Juz Item Renderer (Clean, Minimalist, Luxury, No Numbers, No Shapes) ──── */
  const renderJuzItem = ({ item: j }: { item: JuzItem }) => (
    <Pressable
      onPress={() => router.push(`/engine/${j.surah}?page=${j.page}`)}
      style={({ pressed }) => rowSkin(pressed)}>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: FONTS.display,
            fontSize: 22,
            lineHeight: 42,
            paddingVertical: 2,
            color: NAVY,
            textAlign: 'right',
          }}>
          الجزء {j.name}
        </Text>

        <Text
          style={{
            fontFamily: FONTS.uiMed,
            fontSize: 13,
            lineHeight: 20,
            color: MUTED,
            marginTop: 2,
            textAlign: 'right',
          }}>
          يبدأ من سورة {j.surahName} · الحزب {ar(j.hizb)} · ص {ar(j.page)}
        </Text>
      </View>
    </Pressable>
  );

  /* ─── 3. Page Item Renderer (Clean, Minimalist, Luxury, No Numbers, No Shapes) ─── */
  const renderPageItem = ({ item: p }: { item: PageItem }) => (
    <Pressable
      onPress={() => router.push(`/engine/${p.surah}?page=${p.page}`)}
      style={({ pressed }) => rowSkin(pressed)}>
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontFamily: FONTS.display,
            fontSize: 22,
            lineHeight: 42,
            paddingVertical: 2,
            color: NAVY,
            textAlign: 'right',
          }}>
          الصفحة {ar(p.page)}
        </Text>

        <Text
          style={{
            fontFamily: FONTS.uiMed,
            fontSize: 13,
            lineHeight: 20,
            color: MUTED,
            marginTop: 2,
            textAlign: 'right',
          }}>
          سورة {p.surahName} · الجزء {ar(p.juz)} · الحزب {ar(p.hizb)}
        </Text>
      </View>
    </Pressable>
  );

  /* ─── Search Placeholder based on active Tab ──────────────────── */
  const searchPlaceholder = useMemo(() => {
    switch (tab) {
      case 'surah':
        return 'ابحث باسم السورة أو رقمها…';
      case 'juz':
        return 'ابحث برقم الجزء أو اسمه…';
      case 'page':
        return 'ابحث برقم الصفحة أو السورة…';
    }
  }, [tab]);

  /* ─── Header Component ─────────────────────────────────────────── */
  const renderListHeader = () => (
    <View style={{ marginBottom: 12 }}>
      {/* ── 1. Symmetrical Top Header (Matches Home & Adhkar) ── */}
      <View
        style={{
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 10,
          marginBottom: 14,
        }}>
        {/* Back / Navigation button */}
        <Pressable
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.navigate('/(tabs)');
          }}
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: CARD,
            borderWidth: 1,
            borderColor: BORDER,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="chevron-forward" size={20} color={NAVY} />
        </Pressable>

        {/* Center Title & Subtitle */}
        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 22,
              color: NAVY,
              letterSpacing: 0.3,
            }}>
            القرآن الكريم
          </Text>
          <Text
            style={{
              fontFamily: FONTS.uiMed,
              fontSize: 11.5,
              color: MUTED,
              marginTop: 1,
            }}>
            ١١٤ سورة
          </Text>
        </View>

        {/* Left Action: Quick Jump to Last Read */}
        <Pressable
          onPress={() =>
            router.push(data.last ? `/engine/${data.last.s}?page=${data.last.page + 1}` : '/engine/1?page=1')
          }
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: CARD,
            borderWidth: 1,
            borderColor: BORDER,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons name="bookmark-outline" size={19} color={NAVY} />
        </Pressable>
      </View>

      {/* ── 2. Luminous Holy Quran Sanctuary Hero Card ── */}
      <Pressable
        onPress={() =>
          router.push(data.last ? `/engine/${data.last.s}?page=${data.last.page + 1}` : '/engine/1?page=1')
        }
        style={({ pressed }) => ({
          borderRadius: 22,
          overflow: 'hidden',
          minHeight: 185,
          borderWidth: 1,
          borderColor: 'rgba(201,169,110,0.30)',
          backgroundColor: '#071224',
          marginBottom: 16,
          opacity: pressed ? 0.95 : 1,
        })}>
        {/* Real Sanctuary Holy Quran Photograph (Warm, Golden, Sacred) */}
        <Image
          source={MOSQUE_IMAGES.heroQuran}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
          resizeMode="cover"
        />

        {/* Balanced Luminous Vignette Gradient (Gentle on the eyes, high text legibility) */}
        <LinearGradient
          colors={['rgba(7,18,36,0.68)', 'rgba(7,18,36,0.20)', 'rgba(7,18,36,0.85)']}
          locations={[0, 0.45, 1]}
          style={{ position: 'absolute', width: '100%', height: '100%' }}
        />

        {/* Subtle geometric pattern overlay */}
        <PatternBG color="#C9A96E" opacity={0.05} />

        <View style={{ flex: 1, padding: 18, justifyContent: 'space-between', minHeight: 185 }}>
          {/* Top Row: Clean Bookmark Status & Resume Button */}
          <View
            style={{
              flexDirection: 'row-reverse',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
              <Ionicons name="bookmark" size={13} color={GOLD} />
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: '#F1F5F9' }}>
                {last ? `آخر قراءة: ${last.ar} · ص ${ar(data.last.page + 1)}` : 'ابدأ القراءة · الفاتحة'}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row-reverse',
                alignItems: 'center',
                gap: 5,
                backgroundColor: 'rgba(7,18,36,0.72)',
                borderWidth: 1,
                borderColor: 'rgba(201,169,110,0.35)',
                borderRadius: 999,
                paddingHorizontal: 11,
                paddingVertical: 4,
              }}>
              <Ionicons name="play-circle" size={14} color={GOLD} />
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11, color: '#FFFFFF' }}>
                متابعة
              </Text>
            </View>
          </View>

          {/* Center Verse: Single, Spacious, Elegant Calligraphy */}
          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 19,
              color: '#FFFFFF',
              textAlign: 'center',
              letterSpacing: 0.3,
              lineHeight: 34,
              paddingTop: 12,
              paddingBottom: 4,
            }}>
            « إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ »
          </Text>
        </View>
      </Pressable>

      {/* ── Index Tabs (السور / الأجزاء / الصفحات) (Serene Segmented Capsule) ── */}
      <View
        style={{
          flexDirection: 'row-reverse',
          backgroundColor: TAB_BG,
          borderRadius: 14,
          padding: 4,
          marginBottom: 12,
          borderWidth: 1,
          borderColor: BORDER,
        }}>
        {([
          { key: 'surah', label: 'السور' },
          { key: 'juz', label: 'الأجزاء' },
          { key: 'page', label: 'الصفحات' },
        ] as const).map((t) => {
          const active = tab === t.key;
          return (
            <Pressable
              key={t.key}
              onPress={() => {
                setTab(t.key);
                setQ('');
              }}
              style={{
                flex: 1,
                paddingVertical: 9,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 10,
                backgroundColor: active ? TAB_ACTIVE_BG : 'transparent',
                borderWidth: active ? 1 : 0,
                borderColor: active ? BORDER : 'transparent',
              }}>
              <Text
                style={{
                  fontFamily: active ? FONTS.uiBold : FONTS.uiMed,
                  fontSize: 13.5,
                  color: active ? (dark ? '#FFFFFF' : NAVY) : MUTED,
                }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* ── Search Input Bar (Flat, Zero Shadow) ── */}
      <View
        style={{
          backgroundColor: SEARCH_BG,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: BORDER,
          height: 48,
          paddingLeft: 8,
          paddingRight: 14,
          flexDirection: 'row-reverse',
          alignItems: 'center',
        }}>
        {/* Right Input Area */}
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={searchPlaceholder}
          placeholderTextColor={dark ? '#64748B' : '#A0988E'}
          autoCorrect={false}
          style={{
            flex: 1,
            fontFamily: FONTS.uiMed,
            fontSize: 13.5,
            color: NAVY,
            textAlign: 'right',
            paddingVertical: 0,
          }}
        />

        {/* Clear Button */}
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={8} style={{ paddingHorizontal: 6 }}>
            <Ionicons name="close-circle" size={18} color={MUTED} />
          </Pressable>
        ) : null}

        {/* Left Search Icon Badge */}
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(10,28,56,0.05)',
            alignItems: 'center',
            justifyContent: 'center',
            marginLeft: 6,
          }}>
          <Ionicons name="search" size={17} color={NAVY} />
        </View>
      </View>
    </View>
  );

  /* ─── Empty State ──────────────────────────────────────────────── */
  const renderEmpty = () => (
    <View
      style={{
        backgroundColor: CARD,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: BORDER,
        paddingHorizontal: 20,
        paddingVertical: 32,
        alignItems: 'center',
        gap: 8,
        marginTop: 6,
      }}>
      <Ionicons name="search-outline" size={32} color={MUTED} style={{ opacity: 0.6 }} />
      <Text
        style={{
          fontFamily: FONTS.display,
          fontSize: 18,
          color: NAVY,
          textAlign: 'center',
          marginTop: 4,
        }}>
        لم نجد نتائج مطابقة للبحث
      </Text>
      <Text
        style={{
          fontFamily: FONTS.uiMed,
          fontSize: 12.5,
          color: MUTED,
          textAlign: 'center',
        }}>
        تأكد من كتابة الاسم أو الرقم بصورة صحيحة
      </Text>
      {q ? (
        <Pressable
          onPress={() => setQ('')}
          style={{
            marginTop: 8,
            paddingHorizontal: 16,
            paddingVertical: 7,
            borderRadius: 8,
            backgroundColor: dark ? 'rgba(255,255,255,0.08)' : BORDER,
          }}>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 12, color: NAVY }}>
            مسح البحث
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: BG, paddingTop: ins.top + 6, paddingHorizontal: 16 }}>
      {tab === 'surah' ? (
        <FlatList
          data={filteredSurahs}
          keyExtractor={(s) => `surah-${s.n}`}
          renderItem={renderSurahItem}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmpty}
          initialNumToRender={14}
          maxToRenderPerBatch={16}
          windowSize={11}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: Math.max(ins.bottom, 24) + 80,
          }}
          keyboardShouldPersistTaps="handled"
        />
      ) : tab === 'juz' ? (
        <FlatList
          data={filteredJuz}
          keyExtractor={(j) => `juz-${j.juz}`}
          renderItem={renderJuzItem}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmpty}
          initialNumToRender={15}
          maxToRenderPerBatch={15}
          windowSize={11}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: Math.max(ins.bottom, 24) + 80,
          }}
          keyboardShouldPersistTaps="handled"
        />
      ) : (
        <FlatList
          data={filteredPages}
          keyExtractor={(p) => `page-${p.page}`}
          renderItem={renderPageItem}
          ListHeaderComponent={renderListHeader}
          ListEmptyComponent={renderEmpty}
          initialNumToRender={20}
          maxToRenderPerBatch={25}
          windowSize={11}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingBottom: Math.max(ins.bottom, 24) + 80,
          }}
          keyboardShouldPersistTaps="handled"
        />
      )}
    </View>
  );
}
