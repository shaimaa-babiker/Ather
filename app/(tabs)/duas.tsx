import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS } from '../../src/theme';
import { useData, useSettings, useTheme, useToast } from '../../src/store';
import { ar, copyText, shareText, stripT } from '../../src/util';
import { Ornament, PatternBG } from '../../src/art';
import { MOSQUE_IMAGES } from '../../assets/images';
import { dbGetDuaaStage, type DuaaStageRow } from '../../src/db';
import { ShareImageModal } from '../../src/ShareImageModal';

/* ─── Design Tokens ───────────────────────────────────────────── */
const NAVY = '#0A1C38';
const GOLD = '#C9A96E';

export default function Duas() {
  const { data, fav, isFav } = useData();
  const { settings } = useSettings();
  const { qs } = useTheme();
  const { show } = useToast();
  const router = useRouter();
  const ins = useSafeAreaInsets();

  const isDark = settings.mode === 'dark';
  const BG_COLOR = isDark ? '#051020' : '#F8F9FA';
  const CARD_BG = isDark ? '#0A1C38' : '#FFFFFF';
  const BORDER_COLOR = isDark ? 'rgba(255,255,255,0.08)' : '#E8E2D8';
  const MUTED_COLOR = isDark ? '#94A3B8' : '#78716C';
  const PARCHMENT_BG = isDark ? '#071426' : '#FCFAF7';

  type DuaTab = 'all' | 'quran' | 'prophetic' | 'general' | 'fav';
  const [tab, setTab] = useState<DuaTab>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [counter, setCounter] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);

  const [allDuas, setAllDuas] = useState<DuaaStageRow[]>(() => dbGetDuaaStage());
  useEffect(() => {
    const rows = dbGetDuaaStage();
    if (rows && rows.length) setAllDuas(rows);
  }, []);

  const featuredDua = useMemo(
    () => allDuas.find((d) => d.type === 'quran') ?? allDuas[0] ?? null,
    [allDuas],
  );

  const list = useMemo(() => {
    let l = allDuas;
    if (tab === 'quran') l = l.filter((d) => d.type === 'quran');
    else if (tab === 'prophetic') l = l.filter((d) => d.type === 'prophetic');
    else if (tab === 'general') l = l.filter((d) => d.type === 'general');
    else if (tab === 'fav') l = l.filter((d) => isFav('D', String(d.id)));

    const query = stripT(q.trim().toLowerCase());
    if (query) {
      l = l.filter((d) =>
        stripT(d.text).toLowerCase().includes(query),
      );
    }
    return l;
  }, [tab, q, data.favD, allDuas]);

  const cur = useMemo(() => allDuas.find((d) => d.id === open) ?? null, [open, allDuas]);

  const toggleFav = (d: DuaaStageRow) => {
    const r = fav('D', String(d.id));
    show(
      r ? 'أُزيل الدعاء من المفضلة' : 'حُفظ الدعاء في المفضلة ⭐',
      r ? 'info' : 'success',
      { label: 'تراجع', onPress: () => fav('D', String(d.id)) },
    );
  };

  const openDuaModal = (id: number) => {
    setCounter(0);
    setOpen(id);
  };

  const pickRandomDua = () => {
    if (!allDuas.length) return;
    const randomIndex = Math.floor(Math.random() * allDuas.length);
    openDuaModal(allDuas[randomIndex].id);
    show('اخترنا لك دعاءً مباركاً 🌿', 'info');
  };

  /* ── 1. Dua Card Row ── */
  const renderDuaCard = ({ item: d }: { item: DuaaStageRow }) => {
    const isSaved = isFav('D', String(d.id));
    const isQuranic = d.type === 'quran';

    return (
      <Pressable
        onPress={() => openDuaModal(d.id)}
        onLongPress={() => toggleFav(d)}
        delayLongPress={350}
        style={({ pressed }) => ({
          backgroundColor: pressed ? (isDark ? '#0F264A' : '#FAF8F5') : CARD_BG,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: isSaved
            ? 'rgba(201,169,110,0.45)'
            : BORDER_COLOR,
          paddingHorizontal: 16,
          paddingVertical: 14,
          marginBottom: 10,
        })}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 12 }}>
          {/* Icon Medallion — calm Navy tones like Adhkar screen */}
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 13,
              backgroundColor: isDark
                ? 'rgba(255,255,255,0.06)'
                : isQuranic
                ? 'rgba(10,28,56,0.05)'
                : '#F8FAFC',
              borderWidth: 1,
              borderColor: isDark
                ? 'rgba(255,255,255,0.10)'
                : isQuranic
                ? 'rgba(10,28,56,0.10)'
                : BORDER_COLOR,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 2,
            }}>
            <Ionicons
              name={isQuranic ? 'book-outline' : 'sparkles-outline'}
              size={20}
              color={isDark ? '#F8FAFC' : NAVY}
            />
          </View>

          {/* Middle: Arabic text + meta */}
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={3}
              ellipsizeMode="tail"
              style={{
                fontFamily: FONTS.displayReg,
                fontSize: 15.5,
                lineHeight: 27,
                color: isDark ? '#F8FAFC' : NAVY,
                textAlign: 'right',
                writingDirection: 'rtl',
                letterSpacing: 0.1,
              }}>
              « {d.text} »
            </Text>

            <View
              style={{
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'flex-end',
                marginTop: 8,
                paddingTop: 8,
                borderTopWidth: 1,
                borderTopColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
              }}>
              {/* Type pill */}
              <View
                style={{
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.06)'
                    : isQuranic
                    ? 'rgba(10,28,56,0.04)'
                    : '#F1F5F9',
                  paddingHorizontal: 8,
                  paddingVertical: 2.5,
                  borderRadius: 6,
                  borderWidth: 0.8,
                  borderColor: isDark
                    ? 'rgba(255,255,255,0.10)'
                    : isQuranic
                    ? 'rgba(10,28,56,0.10)'
                    : '#E2E8F0',
                  marginRight: 6,
                }}>
                <Text
                  style={{
                    fontFamily: FONTS.uiMed,
                    fontSize: 10,
                    color: isDark ? '#CBD5E1' : isQuranic ? NAVY : MUTED_COLOR,
                  }}>
                  {d.type === 'quran' ? 'من الكتاب' : d.type === 'prophetic' ? 'من السنة' : 'مأثور'}
                </Text>
              </View>
            </View>
          </View>

          {/* Star — Gold only when saved */}
          <View style={{ alignItems: 'center', paddingLeft: 2, marginTop: 4 }}>
            <Pressable
              hitSlop={10}
              onPress={() => toggleFav(d)}
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: isSaved
                  ? isDark
                    ? 'rgba(201,169,110,0.20)'
                    : '#FAF5EB'
                  : 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Ionicons
                name={isSaved ? 'star' : 'star-outline'}
                size={17}
                color={isSaved ? GOLD : isDark ? '#64748B' : '#A8A29E'}
              />
            </Pressable>
          </View>
        </View>
      </Pressable>
    );
  };

  /* ── 2. Header ── */
  const renderHeader = () => (
    <View style={{ marginBottom: 8 }}>
      {/* Top Bar */}
      <View
        style={{
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 10,
          marginBottom: 16,
        }}>
        {/* Back */}
        <Pressable
          onPress={() => { if (router.canGoBack()) router.back(); else router.navigate('/(tabs)'); }}
          hitSlop={8}
          style={{
            width: 40, height: 40, borderRadius: 20,
            backgroundColor: CARD_BG,
            borderWidth: 1, borderColor: BORDER_COLOR,
            alignItems: 'center', justifyContent: 'center',
          }}>
          <Ionicons name="chevron-forward" size={20} color={isDark ? '#FFFFFF' : NAVY} />
        </Pressable>

        {/* Title */}
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.display, fontSize: 23, color: isDark ? '#FFFFFF' : NAVY, letterSpacing: 0.3 }}>
            جوامع الدعاء
          </Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: MUTED_COLOR, marginTop: 1 }}>
            من الكتاب والسنة · في كل وقت وحين
          </Text>
        </View>

        {/* Left Icon: Favorite Filter Button */}
        <Pressable
          onPress={() => setTab(tab === 'fav' ? 'all' : 'fav')}
          hitSlop={8}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: tab === 'fav' ? (isDark ? '#2A2415' : '#FEF3C7') : CARD_BG,
            borderWidth: 1,
            borderColor: tab === 'fav' ? '#F59E0B' : BORDER_COLOR,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <Ionicons
            name={tab === 'fav' ? 'star' : 'star-outline'}
            size={19}
            color={tab === 'fav' ? '#D97706' : (data.favD?.length ? '#F59E0B' : (isDark ? '#FFFFFF' : NAVY))}
          />
          {Boolean(data.favD?.length) && (
            <View
              style={{
                position: 'absolute',
                top: -3,
                right: -3,
                backgroundColor: '#D97706',
                borderRadius: 9,
                minWidth: 17,
                height: 17,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 3,
                borderWidth: 1.5,
                borderColor: BG_COLOR,
              }}>
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 9.5, color: '#FFFFFF', lineHeight: 12 }}>
                {data.favD?.length ?? 0}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Hero Card */}
      {featuredDua && (
        <Pressable
          onPress={() => openDuaModal(featuredDua.id)}
          style={{
            borderRadius: 22,
            overflow: 'hidden',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.12)',
            backgroundColor: '#071224',
            marginBottom: 16,
          }}>
          <Image
            source={MOSQUE_IMAGES.night}
            blurRadius={5}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
            resizeMode="cover"
          />
          <LinearGradient
            colors={['rgba(7,18,36,0.58)', 'rgba(7,18,36,0.42)', 'rgba(7,18,36,0.72)']}
            locations={[0, 0.5, 1]}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
          <PatternBG color="#FFFFFF" opacity={0.03} />

          <View style={{ minHeight: 150, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 24 }}>
            <Text
              numberOfLines={3}
              style={{
                fontFamily: FONTS.displayReg, fontSize: 19, lineHeight: 34,
                color: '#FFFFFF', textAlign: 'center', writingDirection: 'rtl',
                textShadowColor: 'rgba(0,0,0,0.45)',
                textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
              }}>
              {featuredDua.text}
            </Text>
          </View>
        </Pressable>
      )}

      {/* Category Tabs: Visible, non-scrollable row */}
      <View style={{ flexDirection: 'row-reverse', gap: 6, marginBottom: 14 }}>
        {([
          { key: 'all' as DuaTab, label: 'الكل' },
          { key: 'quran' as DuaTab, label: 'من الكتاب' },
          { key: 'prophetic' as DuaTab, label: 'من السنة' },
          { key: 'general' as DuaTab, label: 'أدعية مأثورة' },
        ] as { key: DuaTab; label: string }[]).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              style={{
                flex: 1,
                paddingVertical: 9,
                paddingHorizontal: 2,
                borderRadius: 12,
                backgroundColor: active ? (isDark ? '#162C4E' : NAVY) : CARD_BG,
                borderWidth: 1,
                borderColor: active ? (isDark ? '#254373' : NAVY) : BORDER_COLOR,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{
                  fontFamily: FONTS.uiBold,
                  fontSize: 11,
                  textAlign: 'center',
                  color: active ? '#FFFFFF' : (isDark ? '#CBD5E1' : NAVY),
                }}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Search Bar */}
      <View
        style={{
          flexDirection: 'row-reverse', alignItems: 'center',
          backgroundColor: CARD_BG, borderRadius: 16,
          borderWidth: 1, borderColor: BORDER_COLOR,
          paddingHorizontal: 14, height: 48, marginBottom: 14,
        }}>
        <Ionicons name="search-outline" size={19} color={MUTED_COLOR} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="ابحث في نصوص الأدعية…"
          placeholderTextColor={MUTED_COLOR}
          style={{
            flex: 1, fontFamily: FONTS.ui, fontSize: 13,
            color: isDark ? '#FFFFFF' : NAVY,
            textAlign: 'right', paddingHorizontal: 10,
          }}
        />
        {q.trim() ? (
          <Pressable hitSlop={8} onPress={() => setQ('')}>
            <Ionicons name="close-circle" size={17} color={MUTED_COLOR} />
          </Pressable>
        ) : null}
      </View>

      {/* Summary */}
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 6 }}>
        <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#FFFFFF' : NAVY }}>
          {tab === 'all' ? 'جميع الأدعية المباركة'
            : tab === 'quran' ? 'الأدعية القرآنية الكريمة'
            : tab === 'prophetic' ? 'الأدعية المأثورة عن النبي ﷺ'
            : 'أدعيتك المفضلة'}
        </Text>
        <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: MUTED_COLOR }}>
          {ar(list.length)} دعاء
        </Text>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: BG_COLOR }}>
      <FlatList
        data={list}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderDuaCard}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={{
          paddingTop: ins.top + 6,
          paddingHorizontal: 16,
          paddingBottom: Math.max(ins.bottom, 20) + 70,
        }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View
            style={{
              paddingVertical: 45, alignItems: 'center',
              backgroundColor: CARD_BG, borderRadius: 20,
              borderWidth: 1, borderColor: BORDER_COLOR, marginTop: 10,
            }}>
            <View
              style={{
                width: 56, height: 56, borderRadius: 28,
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(10,28,56,0.05)',
                alignItems: 'center', justifyContent: 'center', marginBottom: 12,
              }}>
              <Ionicons
                name={tab === 'fav' ? 'star-outline' : 'search-outline'}
                size={26}
                color={isDark ? '#CBD5E1' : NAVY}
              />
            </View>
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: isDark ? '#FFFFFF' : NAVY, marginBottom: 4 }}>
              {tab === 'fav' ? 'لا توجد أدعية في المفضلة بعد' : 'لا توجد نتائج مطابقة'}
            </Text>
            <Text style={{ fontFamily: FONTS.ui, fontSize: 12, color: MUTED_COLOR, textAlign: 'center', paddingHorizontal: 30 }}>
              {tab === 'fav'
                ? 'انقر على النجمة بجانب أي دعاء لحفظه هنا.'
                : 'جرّب البحث بكلمة أخرى من نص الدعاء.'}
            </Text>
          </View>
        }
      />

      {/* Reading Modal */}
      <Modal
        visible={!!cur}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setOpen(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(7,18,36,0.68)', justifyContent: 'flex-end' }}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(null)} />

          <View
            style={{
              backgroundColor: CARD_BG,
              borderTopLeftRadius: 28, borderTopRightRadius: 28,
              borderTopWidth: 1, borderTopColor: BORDER_COLOR,
              maxHeight: '90%',
              paddingBottom: Math.max(ins.bottom, 16),
            }}>
            {/* Drag Handle */}
            <View style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 6 }}>
              <View style={{ width: 44, height: 4.5, borderRadius: 3, backgroundColor: isDark ? 'rgba(255,255,255,0.20)' : '#E2E8F0' }} />
            </View>

            {cur ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 16 }}>

                {/* Modal Top Row */}
                <View
                  style={{
                    flexDirection: 'row-reverse', alignItems: 'center',
                    justifyContent: 'space-between', marginBottom: 16,
                  }}>
                  <Pressable
                    hitSlop={8}
                    onPress={() => setOpen(null)}
                    style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                      borderWidth: 1, borderColor: BORDER_COLOR,
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                    <Ionicons name="close" size={18} color={isDark ? '#FFFFFF' : NAVY} />
                  </Pressable>

                  <View style={{ alignItems: 'center', flex: 1, paddingHorizontal: 10 }}>
                    <Text
                      style={{ fontFamily: FONTS.display, fontSize: 20, color: isDark ? '#FFFFFF' : NAVY, textAlign: 'center' }}>
                      {cur.type === 'quran' ? 'دعاء من الكتاب الكريم' : cur.type === 'prophetic' ? 'دعاء من السنة النبوية' : 'دعاء مبارك'}
                    </Text>
                  </View>

                  <Pressable
                    hitSlop={8}
                    onPress={() => toggleFav(cur)}
                    style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: isFav('D', String(cur.id))
                        ? isDark ? 'rgba(201,169,110,0.22)' : '#FAF5EB'
                        : isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                      borderWidth: 1,
                      borderColor: isFav('D', String(cur.id)) ? GOLD : BORDER_COLOR,
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                    <Ionicons
                      name={isFav('D', String(cur.id)) ? 'star' : 'star-outline'}
                      size={18}
                      color={isFav('D', String(cur.id)) ? GOLD : MUTED_COLOR}
                    />
                  </Pressable>
                </View>

                {/* Calligraphy Parchment */}
                <View
                  style={{
                    backgroundColor: PARCHMENT_BG, borderRadius: 22,
                    borderWidth: 1, borderColor: BORDER_COLOR,
                    paddingHorizontal: 20, paddingVertical: 22, alignItems: 'center',
                  }}>
                  <PatternBG color={isDark ? '#FFFFFF' : NAVY} opacity={0.02} />
                  <Ornament width={160} color={GOLD} />

                  <Text
                    style={{
                      fontFamily: FONTS.displayReg,
                      fontSize: Math.max(qs + 1, 21),
                      lineHeight: Math.round(Math.max(qs + 1, 21) * 2.2),
                      color: isDark ? '#F8FAFC' : NAVY,
                      textAlign: 'center', writingDirection: 'rtl',
                      marginTop: 16, marginBottom: 16, letterSpacing: 0.2,
                    }}>
                    {cur.text}
                  </Text>

                  <Ornament width={160} color={GOLD} />
                </View>

                {/* Counter */}
                <View
                  style={{
                    marginTop: 14, backgroundColor: CARD_BG,
                    borderRadius: 16, borderWidth: 1, borderColor: BORDER_COLOR,
                    paddingHorizontal: 16, paddingVertical: 12,
                    flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between',
                  }}>
                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                    <Ionicons name="repeat-outline" size={18} color={isDark ? '#CBD5E1' : NAVY} />
                    <View>
                      <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#FFFFFF' : NAVY, textAlign: 'right' }}>
                        تكرار الدعاء
                      </Text>
                      <Text style={{ fontFamily: FONTS.uiMed, fontSize: 10.5, color: MUTED_COLOR, textAlign: 'right' }}>
                        يُستحب: {ar(cur.occurrences)} {cur.occurrences === 1 ? 'مرة' : 'مرات'}
                      </Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8 }}>
                    <Pressable
                      onPress={() => setCounter((c) => c + 1)}
                      style={({ pressed }) => ({
                        height: 38, paddingHorizontal: 16, borderRadius: 19,
                        backgroundColor: pressed ? '#0F264A' : (isDark ? '#162C4E' : NAVY),
                        alignItems: 'center', justifyContent: 'center',
                      })}>
                      <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: '#FFFFFF' }}>
                        كُرّر {ar(counter)} {counter === 1 ? 'مرة' : 'مرات'}
                      </Text>
                    </Pressable>

                    {counter > 0 ? (
                      <Pressable
                        hitSlop={8}
                        onPress={() => setCounter(0)}
                        style={{
                          width: 32, height: 32, borderRadius: 16,
                          backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                        <Ionicons name="refresh" size={15} color={MUTED_COLOR} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={{ marginTop: 16 }}>
                  <Pressable
                    onPress={() => toggleFav(cur)}
                    style={({ pressed }) => ({
                      height: 48, borderRadius: 14,
                      backgroundColor: isFav('D', String(cur.id))
                        ? isDark ? 'rgba(201,169,110,0.18)' : '#FAF5EB'
                        : isDark ? '#162C4E' : NAVY,
                      borderWidth: 1,
                      borderColor: isFav('D', String(cur.id)) ? 'rgba(201,169,110,0.40)' : isDark ? '#254373' : NAVY,
                      flexDirection: 'row-reverse', alignItems: 'center',
                      justifyContent: 'center', paddingHorizontal: 16, marginBottom: 10,
                    })}>
                    <Text
                      style={{
                        fontFamily: FONTS.uiBold, fontSize: 13,
                        color: isFav('D', String(cur.id))
                          ? isDark ? '#E2C792' : '#8A6020'
                          : '#FFFFFF',
                        textAlign: 'center',
                      }}>
                      {isFav('D', String(cur.id)) ? 'الدعاء محفوظ في المفضلة ★' : 'إضافة إلى الأدعية المفضلة'}
                    </Text>
                  </Pressable>

                  <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
                    <Pressable
                      onPress={async () => {
                        const ok = await copyText(`${cur.text}\n\nمن تطبيق أثر 🌙`);
                        show(ok ? 'نُسخ الدعاء المبارك' : 'تعذّر النسخ', ok ? 'success' : 'error');
                      }}
                      style={({ pressed }) => ({
                        flex: 1, height: 44, borderRadius: 14,
                        backgroundColor: pressed ? (isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0') : isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                        borderWidth: 1, borderColor: BORDER_COLOR,
                        flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6,
                      })}>
                      <Ionicons name="copy-outline" size={16} color={isDark ? '#CBD5E1' : NAVY} />
                      <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>نسخ</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setShareOpen(true)}
                      style={({ pressed }) => ({
                        flex: 1, height: 44, borderRadius: 14,
                        backgroundColor: pressed ? (isDark ? 'rgba(255,255,255,0.12)' : '#E2E8F0') : isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                        borderWidth: 1, borderColor: BORDER_COLOR,
                        flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'center', gap: 6,
                      })}>
                      <Ionicons name="share-social-outline" size={16} color={isDark ? '#CBD5E1' : NAVY} />
                      <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: isDark ? '#CBD5E1' : NAVY }}>مشاركة</Text>
                    </Pressable>
                  </View>
                </View>
              </ScrollView>
            ) : null}
          </View>
        </View>
      </Modal>

      {cur ? (
        <ShareImageModal
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          kind="duaa"
          title={cur.type === 'quran' ? 'دعاء من الكتاب الكريم' : cur.type === 'prophetic' ? 'دعاء من السنة النبوية' : 'دعاء مبارك'}
          text={cur.text}
          initialDark={isDark}
          onToast={(m, t) => show(m, t)}
        />
      ) : null}
    </View>
  );
}
