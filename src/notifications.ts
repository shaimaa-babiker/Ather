import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import type { PrayerLocation } from './location';
import type { Settings } from './store';
import { prayers } from './util';

/**
 * Local notifications for أذكار الصباح / المساء / النوم.
 *
 * There is no server or external timing API: the windows are derived from the
 * same offline prayer-time engine the rest of the app uses, so they follow the
 * device's local time zone and the selected calculation method automatically.
 *
 *   الصباح  → بعد الفجر + إزاحة (افتراضي ١٥ دقيقة)
 *   المساء  → بعد العصر + إزاحة (افتراضي ١٥ دقيقة)
 *   النوم   → ساعة يختارها المستخدم (افتراضي ٢٢:٠٠)
 *
 * Notification times drift a few minutes every day, so we schedule a rolling
 * horizon of individual dates and rebuild it whenever the app becomes active or
 * a setting changes. 14 days × 3 = 42 pending notifications, below iOS's 64 cap.
 */

const KIND = 'azkar-reminder';
const CHANNEL = 'azkar';
const HORIZON_DAYS = 14;

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export type NotifPermission =
  | { status: 'granted'; canAskAgain: boolean }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'undetermined'; canAskAgain: boolean }
  | { status: 'unsupported'; canAskAgain: boolean };

/** Current OS permission, without prompting. */
export async function getNotificationPermission(): Promise<NotifPermission> {
  if (Platform.OS === 'web') return { status: 'unsupported', canAskAgain: false };
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return { status: 'granted', canAskAgain: current.canAskAgain };
    if (current.status === 'denied') return { status: 'denied', canAskAgain: current.canAskAgain };
    return { status: 'undetermined', canAskAgain: current.canAskAgain };
  } catch (e) {
    // Usually means the native module is not in this build (or Expo Go limitation).
    console.warn('[notifications] native module unavailable:', e);
    return { status: 'unsupported', canAskAgain: false };
  }
}

/**
 * Ask the OS for permission. Returns the resulting state.
 * On Android 12 and below there is no runtime dialog (granted at install), and
 * if the user denied before, the OS will not show a dialog again.
 */
export async function requestNotificationPermission(): Promise<NotifPermission> {
  const current = await getNotificationPermission();
  if (current.status === 'granted' || current.status === 'unsupported' || !current.canAskAgain) {
    return current;
  }
  try {
    const asked = await Notifications.requestPermissionsAsync();
    if (asked.granted) return { status: 'granted', canAskAgain: asked.canAskAgain };
    return { status: 'denied', canAskAgain: asked.canAskAgain };
  } catch (e) {
    console.warn('[notifications] permission request failed:', e);
    return current;
  }
}

/** Backwards-compatible boolean helper. */
export async function ensureNotificationPermission(): Promise<boolean> {
  return (await requestNotificationPermission()).status === 'granted';
}

/** Fire a preview notification ~5 seconds from now to verify scheduling works. */
export async function sendTestAzkarNotification(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const perm = await getNotificationPermission();
  if (perm.status !== 'granted') return false;
  try {
    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'أذكار الصباح',
        body: 'هذه معاينة لتنبيهات الأذكار ☀️',
        data: { kind: 'azkar-test', url: '/adhkar/morning' },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(Date.now() + 5000),
        channelId: CHANNEL,
      },
    });
    return true;
  } catch (e) {
    console.warn('[notifications] test schedule failed:', e);
    return false;
  }
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'تنبيهات الأذكار',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      vibrationPattern: [0, 250, 250],
    });
  } catch {
    // Channel creation is best-effort; scheduling still works without it.
  }
}

/** Local clock hour (as returned by prayers()) → Date on that local calendar day. */
function atHour(day: Date, hours: number): Date {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, 0, 0, 0);
  d.setMinutes(Math.round(hours * 60));
  return d;
}

export interface AzkarTimes {
  morning: Date | null;
  evening: Date | null;
  sleep: Date;
}

export function azkarTimesFor(day: Date, loc: PrayerLocation, s: Settings): AzkarTimes {
  // Use the offset for the scheduled day, not today, so a DST change inside the
  // rolling window does not shift the reminder by an hour.
  const tz = loc.isGeo ? -day.getTimezoneOffset() / 60 : loc.tz;
  const p = prayers(day, loc.lat, loc.lng, tz, loc.method, s.asr === 'hanafi' ? 2 : 1, false);
  return {
    morning: p.fajr == null ? null : atHour(day, p.fajr + s.azkarMorningOffset / 60),
    evening: p.asr == null ? null : atHour(day, p.asr + s.azkarEveningOffset / 60),
    sleep: atHour(day, s.azkarSleepHour),
  };
}

async function cancelAzkar() {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await Promise.all(
      all
        .filter((n: any) => n?.content?.data?.kind === KIND)
        .map((n: any) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
    );
  } catch {
    // Nothing scheduled or API unavailable — fine.
  }
}

let queue: Promise<number> = Promise.resolve(0);

/** Rebuild the rolling schedule. Safe to call repeatedly; calls are serialized. */
export function applyAzkarSchedule(loc: PrayerLocation, s: Settings): Promise<number> {
  const run = async (): Promise<number> => {
    if (Platform.OS === 'web') return 0;
    await cancelAzkar();
    if (!s.notifAzkar) return 0;

    try {
      const perm = await Notifications.getPermissionsAsync();
      if (!perm.granted) return 0;
    } catch {
      return 0;
    }

    await ensureChannel();
    const now = Date.now();
    let count = 0;

    for (let i = 0; i < HORIZON_DAYS; i++) {
      const day = new Date();
      day.setDate(day.getDate() + i);
      const t = azkarTimesFor(day, loc, s);

      const items: Array<[boolean, Date | null, string, string, string]> = [
        [s.notifMorning, t.morning, 'أذكار الصباح', 'ابدأ يومك بذكر الله ☀️', '/adhkar/morning'],
        [s.notifEvening, t.evening, 'أذكار المساء', 'حصّن ليلتك بذكر الله 🌙', '/adhkar/evening'],
        [s.notifSleep, t.sleep, 'أذكار النوم', 'نم على ذكر الله 🤍', '/adhkar/sleep'],
      ];

      for (const [on, when, title, body, url] of items) {
        if (!on || !when || when.getTime() <= now) continue;
        await Notifications.scheduleNotificationAsync({
          content: { title, body, data: { kind: KIND, url }, sound: 'default' },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: when,
            channelId: CHANNEL,
          },
        });
        count++;
      }
    }
    return count;
  };

  queue = queue.then(run, run);
  return queue;
}

/**
 * Keeps the schedule in sync with settings, location and the passage of time.
 * Mount once near the root.
 */
export function useAzkarNotifications(loc: PrayerLocation, s: Settings) {
  const {
    notifAzkar, notifMorning, notifEvening, notifSleep,
    azkarMorningOffset, azkarEveningOffset, azkarSleepHour,
  } = s;
  const { lat, lng, tz, methodKey } = loc;

  useEffect(() => {
    applyAzkarSchedule(loc, s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifAzkar, notifMorning, notifEvening, notifSleep, azkarMorningOffset, azkarEveningOffset, azkarSleepHour, lat, lng, tz, methodKey, s.asr]);

  // Prayer times drift daily; rebuild when the app comes back to the foreground.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') applyAzkarSchedule(loc, s);
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng, tz, methodKey, notifAzkar, notifMorning, notifEvening, notifSleep, azkarMorningOffset, azkarEveningOffset, azkarSleepHour, s.asr]);

  // Tapping a reminder opens the matching adhkar set.
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const open = (url?: string) => {
      if (!url) return;
      try { router.push(url as any); } catch { /* route not ready yet */ }
    };
    Notifications.getLastNotificationResponseAsync()
      .then((r: any) => open(r?.notification?.request?.content?.data?.url))
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      open(r.notification.request.content.data?.url as string | undefined);
    });
    return () => sub.remove();
  }, []);
}
