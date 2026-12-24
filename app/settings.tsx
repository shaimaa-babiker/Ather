import React, { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ACCENTS, FLABELS, FONTS } from '../src/theme';
import { useData, useSettings, useTheme, useToast } from '../src/store';
import { ar, METHODS, streak } from '../src/util';
import { useLocation } from '../src/location';
import { getNotificationPermission, requestNotificationPermission, sendTestAzkarNotification, type NotifPermission } from '../src/notifications';
import { Badge, Card, Confirm, Header, Reveal, Row, Screen, Section, Segmented, SelectRow, Stepper, ToggleRow } from '../src/ui';
import { MushafSettingsControls } from '../src/engine/MushafSettingsSheet';

export default function Settings() {
  const { p } = useTheme(); const { settings, setSettings } = useSettings();
  const { data, clearFavs, reset, snap, restore } = useData(); const { show } = useToast();
  const st = streak(data.daily);
  const geo = useLocation();
  const [c1, setC1] = useState(false); const [c2, setC2] = useState(false);
  const [notifPerm, setNotifPerm] = useState<NotifPermission>({ status: 'undetermined', canAskAgain: true });
  useEffect(() => {
    const sync = () => getNotificationPermission().then(setNotifPerm).catch(() => {});
    sync();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') sync(); });
    return () => sub.remove();
  }, []);
  const geoSub = !settings.geo
    ? 'غير مفعّل — التطبيق يحتاج موقعك الحقيقي'
    : geo.coords
      ? (geo.coords.accuracy != null ? 'مفعّل · دقة ±' + ar(Math.round(geo.coords.accuracy)) + ' م' : 'مفعّل · تم تحديد موقعك')
      : geo.status === 'denied'
        ? 'الإذن مرفوض — فعّله من إعدادات الجهاز'
        : geo.status === 'unavailable'
          ? 'تعذّر تحديد الموقع — أعد المحاولة'
          : 'جارٍ تحديد موقعك…';
  const refreshGeo = async () => {
    setSettings({ geo: true, geoAsked: true });
    const c = await geo.refresh();
    if (c) show('تم تحديث الموقع ✓');
  };
  const openDeviceSettings = () => {
    if (Platform.OS === 'web') { refreshGeo(); return; }
    Linking.openSettings().catch(() => {});
  };
  const toggleNotifications = async (v: boolean) => {
    if (!v) { setSettings({ notifAzkar: false }); return; }
    if (Platform.OS === 'web') { show('تنبيهات الأذكار متاحة على تطبيق الهاتف فقط', 'info'); return; }
    const perm = await requestNotificationPermission();
    setNotifPerm(perm);
    if (perm.status === 'granted') {
      setSettings({ notifAzkar: true });
      show('تم تفعيل تنبيهات الأذكار ✓');
      return;
    }
    if (perm.status === 'unsupported') {
      show('الإشعارات غير متاحة في هذه النسخة — أعد بناء التطبيق (expo run:android)', 'error');
      return;
    }
    if (!perm.canAskAgain) {
      show('الإشعارات مرفوضة سابقاً — فعّلها من إعدادات الجهاز', 'error', { label: 'الإعدادات', onPress: openDeviceSettings });
      return;
    }
    show('لم يُسمح بالإشعارات', 'error');
  };
  const testNotification = async () => {
    const ok = await sendTestAzkarNotification();
    if (ok) show('ستصلك معاينة بعد ٥ ثوانٍ — يمكنك تصغير التطبيق');
    else show('تعذّر إرسال المعاينة — راجع إذن الإشعارات', 'error', { label: 'الإعدادات', onPress: openDeviceSettings });
  };
  const notifSub = settings.notifAzkar
    ? 'مفعّلة حسب مواقيت موقعك'
    : notifPerm.status === 'granted'
      ? 'الإذن ممنوح — فعّل لتلقي التنبيهات'
      : notifPerm.status === 'denied'
        ? 'مرفوضة من إعدادات الجهاز'
        : notifPerm.status === 'unsupported'
          ? 'غير متاحة — أعد بناء التطبيق'
          : 'إشعارات الصباح والمساء والنوم';
  const hourLabel = (h: number) => (h === 0 ? '١٢:٠٠ منتصف الليل' : h < 12 ? ar(h) + ':٠٠ صباحًا' : ar(h - 12) + ':٠٠ مساءً');
  return (
    <Screen pad={60}>
      <Header title="الإعدادات" />
      <Section title="النشاط والإحصائيات" />
      <Reveal>
        <Card>
          <View
            style={{
              flexDirection: 'row-reverse',
              paddingVertical: 14,
              paddingHorizontal: 8,
              alignItems: 'center',
            }}>
            {/* المواظبة */}
            <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                <Ionicons name="flame" size={19} color="#F97316" />
                <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 18, color: p.ink }}>
                  {ar(st)}
                </Text>
              </View>
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: p.inkF }}>
                يوم مواظبة
              </Text>
            </View>

            {/* فاصل */}
            <View style={{ width: 1, height: 32, backgroundColor: p.line }} />

            {/* التسبيحات */}
            <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                <Ionicons name="repeat" size={19} color={p.goldD} />
                <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 18, color: p.ink }}>
                  {ar(data.total.dhikr)}
                </Text>
              </View>
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: p.inkF }}>
                تسبيحة منجزة
              </Text>
            </View>

            {/* فاصل */}
            <View style={{ width: 1, height: 32, backgroundColor: p.line }} />

            {/* الأوراد */}
            <View style={{ flex: 1, alignItems: 'center', gap: 5 }}>
              <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 6 }}>
                <Ionicons name="checkmark-done-circle" size={19} color={p.ok} />
                <Text style={{ fontFamily: FONTS.uiBlack, fontSize: 18, color: p.ink }}>
                  {ar(data.total.wards)}
                </Text>
              </View>
              <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11.5, color: p.inkF }}>
                ورد مكتمل
              </Text>
            </View>
          </View>
        </Card>
      </Reveal>
      <Section title="المظهر" />
      <Reveal>
        <Card>
          <ToggleRow icon="moon-outline" title="وضع الليل" sub={settings.mode === 'dark' ? 'مفعّل — مصحف ليلي' : 'غير مفعّل'} value={settings.mode === 'dark'} onChange={(v: boolean) => setSettings({ mode: v ? 'dark' : 'light' })} last />
        </Card>
      </Reveal>
      <Section title="إعدادات المصحف" />
      <Reveal delay={40}>
        <MushafSettingsControls showNightMode={false} />
      </Reveal>
      <Section title="التذكير والتنبيهات" />
      <Reveal delay={80}>
        <Card>
          <ToggleRow icon="notifications-outline" title="تذكير الأذكار" sub="بطاقة الورد في الرئيسية" value={settings.reminders} onChange={(v: boolean) => setSettings({ reminders: v })} />
          <ToggleRow icon="alarm-outline" title="تنبيهات الأذكار" sub={notifSub} value={settings.notifAzkar} onChange={toggleNotifications} last={!settings.notifAzkar} />
          {settings.notifAzkar ? (
            <>
              <ToggleRow icon="sunny-outline" title="أذكار الصباح" sub="بعد الفجر بربع ساعة" value={settings.notifMorning} onChange={(v: boolean) => setSettings({ notifMorning: v })} />
              <ToggleRow icon="moon-outline" title="أذكار المساء" sub="بعد العصر بربع ساعة" value={settings.notifEvening} onChange={(v: boolean) => setSettings({ notifEvening: v })} />
              <ToggleRow icon="bed-outline" title="أذكار النوم" sub="في موعد نومك" value={settings.notifSleep} onChange={(v: boolean) => setSettings({ notifSleep: v })} />
              <SelectRow icon="time-outline" label="وقت تذكير النوم" valueLabel={hourLabel(settings.azkarSleepHour)}
                value={String(settings.azkarSleepHour)}
                options={[21, 22, 23, 0, 1].map((h) => ({ key: String(h), label: hourLabel(h) }))}
                onSelect={(k: string) => setSettings({ azkarSleepHour: Number(k) })} />
              <Row icon="paper-plane-outline" title="إرسال تنبيه تجريبي" sub="معاينة بعد ٥ ثوانٍ" onPress={testNotification} last />
            </>
          ) : null}
        </Card>
      </Reveal>
      <Section title="الصلاة والتلاوة" />
      <Reveal delay={140}>
        <Card>
          <Row icon="navigate-outline" title="موقعي الحالي"
            sub={geoSub}
            onPress={geo.status === 'denied' ? openDeviceSettings : refreshGeo} />
          <SelectRow icon="calculator-outline" label="طريقة حساب المواقيت" valueLabel={settings.method === 'auto' ? 'تلقائي حسب الموقع' : (METHODS[settings.method] || METHODS.umm).label}
            value={settings.method} options={[{ key: 'auto', label: 'تلقائي حسب الموقع' }].concat(Object.keys(METHODS).map((k) => ({ key: k, label: METHODS[k].label })))}
            onSelect={(k: string) => setSettings({ method: k })} />
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: p.line, gap: 12 }}>
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 14, color: p.ink }}>صيغة الوقت</Text>
            <View style={{ width: 190 }}><Segmented small options={[{ key: '12', label: '١٢ ساعة' }, { key: '24', label: '٢٤ ساعة' }]} value={settings.f24 ? '24' : '12'} onChange={(k: string) => setSettings({ f24: k === '24' })} /></View>
          </View>
          <ToggleRow icon="repeat" title="الانتقال للسورة التالية تلقائياً" sub="عند انتهاء التلاوة" value={settings.autoNext} onChange={(v: boolean) => setSettings({ autoNext: v })} last />
        </Card>
      </Reveal>
      <Section title="البيانات والتخزين" />
      <Reveal delay={200}>
        <Card>
          <Row icon="server-outline" title="قاعدة البيانات المحلية (أوفلاين)" sub="SQLite · ١١٤ سورة · ٦٢٣٦ آية · أذكار كاملة" right={<Ionicons name="checkmark-circle" size={19} color={p.ok} />} />
          <Row icon="bookmark-outline" title="مسح المفضلة" sub="السور والأسماء والأذكار والأدعية" danger onPress={() => setC1(true)} />
          <Row icon="trash-outline" title="إعادة تعيين التطبيق" sub="كل الإعدادات والتقدم والمفضلة" danger onPress={() => setC2(true)} last />
        </Card>
      </Reveal>
      <Section title="وقفٌ لوجه الله" />
      <Reveal delay={240}>
        <Card style={{ backgroundColor: p.goldBg, borderColor: p.gold + '55', paddingVertical: 18, paddingHorizontal: 18, alignItems: 'center', gap: 10 }}>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: p.gold + '22', borderWidth: 1, borderColor: p.gold + '55', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="heart" size={18} color={p.goldD} />
          </View>
          <Text style={{ fontFamily: FONTS.display, fontSize: 19, color: p.goldD, textAlign: 'center', writingDirection: 'rtl' }}>
            وقفٌ لوجه الله
          </Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 13.5, lineHeight: 24, color: p.ink, textAlign: 'center', writingDirection: 'rtl' }}>
            هذا التطبيق وقفٌ لوجه الله تعالى، صدقة جارية عن روح المرحوم عثمان المبارك، نسأل الله أن يجعله في ميزان حسناته وأن ينفع به كل من يستخدمه. اللهم اغفر له وارحمه، وعافه واعفُ عنه، وأبدله داراً خيراً من داره، واجعل الفردوس الأعلى مستقره ومثواه. نسألكم الدعاء له بالرحمة والمغفرة عند كل تلاوة وذكر.
          </Text>
        </Card>
      </Reveal>
      <Text style={{ fontFamily: FONTS.ui, fontSize: 10.5, color: p.inkF, textAlign: 'center', marginTop: 20 }}>كل بياناتك محفوظة على جهازك فقط 🔒 · الإصدار ١.٠.٠</Text>

      <Confirm visible={c1} onClose={() => setC1(false)} title="مسح المفضلة؟" desc="ستُحذف كل المحفوظات. يمكنك التراجع فوراً من التنبيه." label="مسح الكل"
        onConfirm={() => { const s = snap(); clearFavs(); show('مُسحت المفضلة', 'info', { label: 'تراجع', onPress: () => restore(s) }); }} />
      <Confirm visible={c2} onClose={() => setC2(false)} title="إعادة تعيين التطبيق؟" desc="سيعود كل شيء إلى الحالة الأولى. يمكنك التراجع فوراً من التنبيه." label="إعادة التعيين"
        onConfirm={() => { const s = snap(); reset(); show('أُعيد تعيين التطبيق', 'info', { label: 'تراجع', onPress: () => restore(s) }); }} />
    </Screen>
  );
}