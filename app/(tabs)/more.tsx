import React, { useMemo, useState } from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { FONTS, palette } from '../../src/theme';
import { useData, useSettings, useTheme, useToast } from '../../src/store';
import { ar, shareText, streak } from '../../src/util';
import { DuaIcon, Ornament, PatternBG } from '../../src/art';
import { Btn, Reveal, Screen, Sheet } from '../../src/ui';

const FAQ = [
  {
    q: 'ما مصادر النصوص والتلاوة والبيانات؟',
    a: '• القرآن الكريم: النص بالرسم العثماني (رواية حفص عن عاصم) من مجمع الملك فهد لطباعة المصحف الشريف — منصة مطوري برمجيات القرآن الكريم (الإصدار 13.0)، وصفحات المصحف والتفسير من Quran.ws.\n• التلاوات الصوتية: عبر Islamic Network و EveryAyah.\n• الأذكار: من كتاب «حصن المسلم من أذكار الكتاب والسنة» للشيخ سعيد بن علي بن وهف القحطاني (hisnmuslim.com).\n• الأدعية وأسماء الله الحسنى: أدعية قرآنية ونبوية ومأثورة موثّقة.',
  },
  { q: 'هل يعمل دون اتصال؟', a: 'نعم: التطبيق يعمل أوفلاين بالكامل ١٠٠٪ دون الحاجة لإنترنت عبر قاعدة بيانات SQLite محلية (Expo SQLite) تضم نص القرآن الكريم كاملاً برسم المصحف الشريف (١١٤ سورة و٦٢٣٦ آية)، وأذكار حصن المسلم، والأدعية وأسماء الله الحسنى، مع حفظ المفضلة والتقدم محلياً على جهازك. التلاوة الصوتية فقط تتطلب إنترنت عند الاستماع.' },
  { q: 'كيف تعمل القبلة والمواقيت؟', a: 'بعد السماح بالوصول إلى الموقع، تُحسب القبلة ومواقيت الصلاة من إحداثيات جهازك مباشرة، مع بوصلة الجهاز. في حال عدم منح إذن الموقع، تُعرض مواقيت الصلاة افتراضياً حسب توقيت مكة المكرمة. المواقيت محسوبة فلكياً بست طرق وقد تختلف دقائق عن تقويم بلدك.' },
  { q: 'أين تُحفظ بياناتي؟', a: 'كل شيء محفوظ محلياً على جهازك: لا حسابات ولا خوادم ولا تتبع.' },
];

export default function More() {
  const { settings, setSettings } = useSettings();
  const dp = useMemo(() => palette('dark', settings.accent), [settings.accent]);
  const { data } = useData(); const { show } = useToast(); const { p } = useTheme();
  const router = useRouter();
  const [about, setAbout] = useState(false);
  const [faq, setFaq] = useState(-1);
  const st = streak(data.daily);
  const favs = data.favS.length + data.favN.length + data.favA.length + data.favD.length;
  const items = [
    { i: 'home-outline', l: 'الصفحة الرئيسية', g: () => router.navigate('/') },
    { i: 'time-outline', l: 'مواقيت الصلاة', g: () => router.push('/prayer') },
    { i: 'compass-outline', l: 'اتجاه القبلة', g: () => router.push('/qibla') },
    { i: 'book-outline', l: 'القرآن الكريم', g: () => router.navigate('/quran') },
    { i: 'sparkles', l: 'أسماء الله الحسنى', g: () => router.push('/names') },
    { i: 'leaf-outline', l: 'الأذكار', g: () => router.navigate('/adhkar') },
    { i: 'flame-outline', custom: <DuaIcon size={24} color="#FFFFFF" />, l: 'الأدعية', g: () => router.navigate('/duas') },
    { i: 'bookmark-outline', l: 'المفضلة', g: () => router.push('/favorites') },
    { i: 'settings-outline', l: 'الإعدادات', g: () => router.push('/settings') },
    { i: 'help-circle-outline', l: 'المساعدة والدعم', g: () => setAbout(true) },
  ];
  return (
    <Screen bg={dp.bg} pad={150} under={<PatternBG color="#C0C0C0" opacity={0.04} />}>
      <Reveal>
        <LinearGradient colors={[dp.n1, dp.n0]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ borderRadius: 22, borderWidth: 1, borderColor: dp.dLine, padding: 18, alignItems: 'center', marginTop: 6 }}>
          <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: dp.n2, borderWidth: 1.5, borderColor: '#C0C0C0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', padding: 6 }}>
            <Image source={require('../../assets/adaptive-icon.png')} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
          </View>
          <Text style={{ fontFamily: FONTS.displayReg, fontSize: 15, color: '#C0C0C0', marginTop: 10 }}>اللهم بارك لنا في وقتنا</Text>
          <Ornament width={190} color="#C0C0C0" />
          <View style={{ flexDirection: 'row-reverse', gap: 10 }}>
            {[{ v: ar(st), l: 'يوم مواظبة' }, { v: ar(favs), l: 'محفوظة' }, { v: ar(data.total.wards), l: 'ورد مكتمل' }].map((s, i) => (
              <View key={i} style={{ backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: dp.dLine, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, alignItems: 'center' }}>
                <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 16, color: '#FFFFFF' }}>{s.v}</Text>
                <Text style={{ fontFamily: FONTS.ui, fontSize: 9.5, color: dp.onDarkF }}>{s.l}</Text>
              </View>))}
          </View>
        </LinearGradient>
      </Reveal>
      <View style={{ marginTop: 16, backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 18, borderWidth: 1, borderColor: dp.dLine, paddingHorizontal: 14 }}>
        {items.map((it, i) => (
          <Reveal key={it.l} delay={70 + i * 40}>
            <Pressable onPress={it.g} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: i === items.length - 1 ? 0 : 1, borderBottomColor: 'rgba(255,255,255,0.08)' }}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
                {(it as any).custom ? (it as any).custom : <Ionicons name={it.i as any} size={17} color="#FFFFFF" />}</View>
              <Text style={{ flex: 1, fontFamily: FONTS.uiBold, fontSize: 14.5, color: dp.onDark, textAlign: 'right' }}>{it.l}</Text>
              <Ionicons name="chevron-back" size={15} color={dp.onDarkF} />
            </Pressable>
          </Reveal>))}
      </View>
      <Text style={{ fontFamily: FONTS.displayReg, fontSize: 17, color: '#FFFFFF', textAlign: 'center', marginTop: 20 }}>«وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ»</Text>
      <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: dp.onDarkF, textAlign: 'center', marginTop: 4 }}>أثر · الإصدار ١.٠.٠</Text>

      <Sheet visible={about} onClose={() => setAbout(false)} title="المساعدة والدعم">
        <ScrollView style={{ maxHeight: 420 }}>
          {FAQ.map((f, i) => (
            <View key={i} style={{ borderBottomWidth: 1, borderBottomColor: p.line }}>
              <Pressable onPress={() => setFaq(faq === i ? -1 : i)} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingVertical: 12 }}>
                <Text style={{ flex: 1, fontFamily: FONTS.uiBold, fontSize: 13.5, color: p.ink, textAlign: 'right' }}>{f.q}</Text>
                <Ionicons name={faq === i ? 'chevron-up' : 'chevron-down'} size={16} color={p.goldD} />
              </Pressable>
              {faq === i ? <Text style={{ fontFamily: FONTS.ui, fontSize: 12.5, color: p.inkS, textAlign: 'right', lineHeight: 22, paddingBottom: 12 }}>{f.a}</Text> : null}
            </View>))}
          <View style={{ gap: 8, marginTop: 14 }}>
            <Btn small icon="book-outline" label="مجمع الملك فهد — مصدر نص القرآن" onPress={() => Linking.openURL('https://qurancomplex.gov.sa')} />
            <Btn small icon="leaf-outline" label="حصن المسلم — مصدر الأذكار" onPress={() => Linking.openURL('https://www.hisnmuslim.com')} />
            <Btn small icon="musical-notes-outline" label="Islamic Network — التلاوات" onPress={() => Linking.openURL('https://islamic.network')} />
            <Btn small icon="mail-outline" label="راسلنا" onPress={() => Linking.openURL('mailto:shaimaa@smoedesign.com?subject=تطبيق أثر')} />
            <Btn small icon="share-outline" label="شارك التطبيق" onPress={async () => { const r = await shareText('تطبيق «أثر» — مصحف مرتّل، أذكار بعدّاد تفاعلي، وقبلة ومواقيت الصلاة 🌙'); if (r === 'copied') show('نُسخ نص المشاركة'); }} />
          </View>
        </ScrollView>
      </Sheet>
    </Screen>
  );
}