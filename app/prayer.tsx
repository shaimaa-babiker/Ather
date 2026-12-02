import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { FONTS } from '../src/theme';
import { useSettings, useTheme, useToast } from '../src/store';
import { ar, addDays, clamp, fClock, fGreg, fHijri, hijri, METHODS, pad2, prayers, type PK } from '../src/util';
import { useLocation, usePrayerLocation } from '../src/location';
import { LocationCard } from '../src/LocationCard';
import { Badge, Card, Reveal, Screen, Section, SelectRow, Segmented, useBack } from '../src/ui';
import { PatternBG } from '../src/art';

export default function Prayer() {
  const { p } = useTheme();
  const { settings, setSettings } = useSettings();
  const { show } = useToast();
  const goBack = useBack();
  const { width } = useWindowDimensions();
  const geo = useLocation();
  const [dd, setDd] = useState(0);
  const [tick, setTick] = useState(Date.now());

  const now = new Date(tick);
  const vd = addDays(now, dd);
  const loc = usePrayerLocation(vd);
  const tz = loc.tz;
  const ram = hijri(vd).month === 9;
  const ds = vd.getFullYear() + '-' + vd.getMonth() + '-' + vd.getDate();
  const method = loc.method;
  const times = useMemo(() => prayers(vd, loc.lat, loc.lng, tz, method, settings.asr === 'hanafi' ? 2 : 1, ram), [ds, loc.lat, loc.lng, settings.asr, tz, ram]);
  const rows: { k: PK; l: string; i: string }[] = [
    { k: 'fajr', l: 'الفجر', i: 'cloudy-night-outline' },
    { k: 'sunrise', l: 'الشروق', i: 'partly-sunny-outline' },
    { k: 'dhuhr', l: 'الظهر', i: 'sunny-outline' },
    { k: 'asr', l: 'العصر', i: 'partly-sunny' },
    { k: 'maghrib', l: 'المغرب', i: 'moon-outline' },
    { k: 'isha', l: 'العشاء', i: 'cloudy-night' },
  ];
  const cityNow = ((tick / 3600000 + tz) % 24 + 24) % 24;
  const next = dd === 0 ? rows.find((r) => times[r.k] != null && (times[r.k] as number) > cityNow) : undefined;
  const passed = rows.filter((r) => times[r.k] != null && (times[r.k] as number) <= cityNow);
  const prevT = passed.length ? (times[passed[passed.length - 1].k] as number) : (times.isha != null ? (times.isha as number) - 24 : 0);
  const nextT = next ? (times[next.k] as number) : null;
  const rem = nextT != null ? Math.max(0, nextT - cityNow) : null;
  const remS = rem != null ? pad2(Math.floor(rem)) + ':' + pad2(Math.floor((rem % 1) * 60)) + ':' + pad2(Math.floor(((rem * 60) % 1) * 60)) : null;
  const prog = nextT != null && nextT > prevT ? clamp((cityNow - prevT) / (nextT - prevT), 0, 1) : 0;

  const refreshGeo = async () => {
    setSettings({ geo: true, geoAsked: true });
    const c = await geo.refresh();
    if (c) show('تم تحديث الموقع ✓');
  };

  useFocusEffect(
    useCallback(() => {
      const iv = setInterval(() => setTick(Date.now()), 1000);
      return () => clearInterval(iv);
    }, [])
  );

  const askedThisVisitRef = useRef(false);
  useFocusEffect(
    useCallback(() => {
      const c = geo.coords;
      if (!c) {
        if (!askedThisVisitRef.current) {
          askedThisVisitRef.current = true;
          setSettings({ geo: true, geoAsked: true });
          geo.refresh(true);
        }
      } else if (Date.now() - c.at > 2 * 60 * 1000) {
        geo.refresh(true);
      }
      return () => {
        askedThisVisitRef.current = false;
      };
    }, [geo.coords, geo.refresh, setSettings])
  );

  return (
    <Screen pad={50} under={<PatternBG color={p.gold} opacity={0.035} />}>
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
        <Pressable onPress={goBack} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="chevron-forward" size={18} color={p.ink} />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontFamily: FONTS.display, fontSize: 30, letterSpacing: 5, color: p.ink }}>مواقيت الصلاة</Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 9.5, letterSpacing: 2, color: p.inkF, marginTop: 3 }}>
            {loc.isGeo ? 'بالتوقيت المحلي لموقعك' : `حسب التوقيت الافتراضي (${loc.label})`}
          </Text>
        </View>
        <Pressable onPress={refreshGeo} hitSlop={8} style={{ width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="refresh-outline" size={18} color={p.ink} />
        </Pressable>
      </View>

      {!loc.isGeo ? (
        <View
          style={{
            marginTop: 14,
            backgroundColor: p.surface,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: p.line,
            paddingHorizontal: 14,
            paddingVertical: 10,
            flexDirection: 'row-reverse',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 8, flex: 1 }}>
            <Ionicons name="location-outline" size={17} color={p.goldD} />
            <Text style={{ fontFamily: FONTS.ui, fontSize: 11.5, color: p.inkS, flex: 1, textAlign: 'right', lineHeight: 18 }}>
              لم تمنح إذن الموقع — تُعرض المواقيت بتوقيت {loc.label} افتراضياً. اسمح بالموقع لعرض مواقيت موقعك الحالي.
            </Text>
          </View>
          <Pressable
            onPress={refreshGeo}
            hitSlop={6}
            style={{
              backgroundColor: p.goldBg,
              borderRadius: 10,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderWidth: 1,
              borderColor: p.gold + '55',
            }}>
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11, color: p.goldD }}>تحديد موقعي</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6, marginTop: 12 }}>
        <Ionicons name="location" size={13} color={p.goldD} />
        <Text style={{ fontFamily: FONTS.uiBold, fontSize: 12.5, color: p.ink }}>
          {loc.isGeo
            ? loc.accuracy != null
              ? 'موقعك الحالي · ±' + ar(Math.round(loc.accuracy)) + ' م'
              : 'موقعك الحالي'
            : `الموقع الافتراضي · ${loc.label}`}
        </Text>
      </View>

      <Section title="مواقيت الصلاة" action={dd !== 0 ? 'اليوم' : undefined} onAction={() => setDd(0)} />
      <Reveal delay={100}>
        <Card style={{ paddingVertical: 6, borderRadius: 18, shadowColor: '#0A1C38', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: p.line }}>
            <Pressable onPress={() => setDd((x) => x - 1)} hitSlop={8} style={{ padding: 4 }}>
              <Ionicons name="chevron-forward" size={18} color={p.goldD} />
            </Pressable>
            <View style={{ alignItems: 'center' }}>
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: p.ink }}>{dd === 0 ? 'اليوم' : fGreg(vd)}</Text>
              <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: p.inkF }}>{fHijri(vd, settings.hijriOff)}</Text>
            </View>
            <Pressable onPress={() => setDd((x) => x + 1)} hitSlop={8} style={{ padding: 4 }}>
              <Ionicons name="chevron-back" size={18} color={p.goldD} />
            </Pressable>
          </View>
          {rows.map((r, i) => {
            const isNext = dd === 0 && next && next.k === r.k;
            return (
              <View key={r.k} style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 6, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: p.line, backgroundColor: isNext ? p.goldBg : 'transparent', borderRadius: 10 }}>
                <Badge size={34} icon={r.i} bg={isNext ? p.gold + '33' : p.bgSoft} color={isNext ? p.goldD : p.inkS} />
                <Text style={{ flex: 1, fontFamily: FONTS.uiBold, fontSize: 14.5, color: p.ink, textAlign: 'right' }}>{r.l}</Text>
                {isNext && remS ? <Text style={{ fontFamily: FONTS.uiBold, fontSize: 10, color: p.goldD }}>القادم · بعد {ar(remS)}</Text> : null}
                <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 15, color: isNext ? p.goldD : p.ink }}>{fClock(times[r.k], settings.f24)}</Text>
              </View>
            );
          })}
          {dd === 0 ? (
            <View style={{ paddingVertical: 10 }}>
              <View style={{ height: 5, borderRadius: 3, backgroundColor: p.bgSoft, overflow: 'hidden' }}>
                <View style={{ width: (prog * 100) + '%', height: '100%', backgroundColor: p.gold }} />
              </View>
            </View>
          ) : null}
          <Text style={{ fontFamily: FONTS.ui, fontSize: 10, color: p.inkF, textAlign: 'center', paddingBottom: 8 }}>
            الحساب: {method.label} · العصر: {settings.asr === 'hanafi' ? 'الحنفي' : 'الجمهور'} · {loc.isGeo ? 'بتوقيت موقعك الحالي' : `بتوقيت ${loc.label}`}
          </Text>
        </Card>
      </Reveal>

      <Section title="إعدادات مواقيت الصلاة" />
      <Reveal delay={150}>
        <Card style={{ borderRadius: 18, shadowColor: '#0A1C38', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 2 }}>
          <SelectRow icon="calculator-outline" label="طريقة الحساب" valueLabel={settings.method === 'auto' ? 'تلقائي (' + loc.method.label + ')' : method.label}
            value={settings.method} options={[{ key: 'auto', label: 'تلقائي حسب الموقع' }].concat(Object.keys(METHODS).map((k: string) => ({ key: k, label: METHODS[k].label })))}
            onSelect={(k: string) => setSettings({ method: k })}/>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, gap: 12 }}>
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 14, color: p.ink }}>صيغة الوقت</Text>
            <View style={{ width: 190 }}>
              <Segmented small options={[{ key: '12', label: '١٢ ساعة' }, { key: '24', label: '٢٤ ساعة' }]} value={settings.f24 ? '24' : '12'} onChange={(k: string) => setSettings({ f24: k === '24' })} />
            </View>
          </View>
        </Card>
      </Reveal>
      <Text style={{ fontFamily: FONTS.ui, fontSize: 10.5, color: p.inkF, textAlign: 'center', marginTop: 14, lineHeight: 18 }}>
        المواقيت محسوبة فلكياً من موقعك وبتوقيت جهازك، وقد تختلف دقائق عن التقويم المحلي.
      </Text>
    </Screen>
  );
}
