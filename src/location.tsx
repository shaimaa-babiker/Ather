import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as Location from 'expo-location';
import { useData, useSettings, useToast } from './store';
import { CITIES, getCity, type City } from './data';
import { METHODS, tzOffset, type Method } from './util';

/**
 * Device location for prayer times and qibla.
 *
 * The user's GPS position is the only source of coordinates. The device time
 * zone provides the clock offset (GPS itself carries no time zone). If
 * permission is denied or no fix is available yet, there is no city fallback —
 * the UI asks for location permission instead of showing approximate times.
 */

export type GeoStatus = 'idle' | 'checking' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export interface GeoCoords {
  lat: number;
  lng: number;
  accuracy: number | null;
  at: number;
}

interface LocationApi {
  coords: GeoCoords | null;
  status: GeoStatus;
  /** Request permission (if needed) and get a fresh position. Returns null on failure. */
  refresh: (silent?: boolean) => Promise<GeoCoords | null>;
}

const Ctx = createContext<LocationApi | null>(null);

export function deviceTzOffset(date: Date = new Date()): number {
  // The device offset already accounts for the current time zone and DST.
  const off = -date.getTimezoneOffset() / 60;
  if (isFinite(off)) return off;
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const alt = zone ? tzOffset(zone, date) : null;
    if (alt != null && isFinite(alt)) return alt;
  } catch {
    // Intl may be incomplete on some engines.
  }
  return 0;
}

/** Nearest preset city — used only to pick the automatic calculation method from real coordinates. */
export function nearestCity(lat: number, lng: number): City {
  let best = CITIES[0];
  let bestD = Infinity;
  for (const c of CITIES) {
    const dLat = (c.lat - lat) * Math.PI / 180;
    const dLng = (c.lng - lng) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(lat * Math.PI / 180) * Math.cos(c.lat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    const d = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

function toCoords(pos: Location.LocationObject): GeoCoords {
  return {
    lat: pos.coords.latitude,
    lng: pos.coords.longitude,
    accuracy: pos.coords.accuracy ?? null,
    at: pos.timestamp || Date.now(),
  };
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const { settings, setSettings } = useSettings();
  const { hydrated } = useData();
  const { show } = useToast();

  const [coords, setCoords] = useState<GeoCoords | null>(null);
  const [status, setStatus] = useState<GeoStatus>('idle');
  const coordsRef = useRef<GeoCoords | null>(null);
  coordsRef.current = coords;
  const statusRef = useRef<GeoStatus>('idle');
  statusRef.current = status;
  const busyRef = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const apply = useCallback((next: GeoCoords) => {
    coordsRef.current = next;
    setCoords(next);
    setSettings({ geo: true, geoAsked: true, geoLat: next.lat, geoLng: next.lng, geoAt: next.at });
  }, [setSettings]);

  const refresh = useCallback(async (silent = false): Promise<GeoCoords | null> => {
    if (busyRef.current) return null;
    busyRef.current = true;
    statusRef.current = 'checking';
    setStatus('checking');

    try {
      // Some browsers do not expose the Permissions API. In that case skip the
      // permission helpers entirely and let the geolocation call prompt the user.
      try {
        let perm = await Location.getForegroundPermissionsAsync();
        if (!perm.granted) {
          if (perm.canAskAgain === false) {
            statusRef.current = 'denied';
            setStatus('denied');
            setSettings({ geo: false, geoAsked: true });
            if (!silent) show('الوصول إلى الموقع غير مسموح — فعّل إذن الموقع من إعدادات جهازك', 'info');
            return null;
          }
          statusRef.current = 'requesting';
          setStatus('requesting');
          perm = await Location.requestForegroundPermissionsAsync();
          if (!perm.granted) {
            statusRef.current = 'denied';
            setStatus('denied');
            setSettings({ geo: false, geoAsked: true });
            if (!silent) show('لم يُسمح بالوصول إلى الموقع — يُرجى السماح لتحديد الموقع بدقة', 'info');
            return null;
          }
        }
      } catch {
        // No Permissions API — continue and let getCurrentPositionAsync trigger prompt.
      }

      try {
        // Show a cached fix immediately when one is fresh enough, then refine it.
        try {
          const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000, requiredAccuracy: 5000 });
          if (last) apply(toCoords(last));
        } catch {
          // No cached fix — fine, request a fresh one below.
        }

        const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const next = toCoords(pos);
        apply(next);
        statusRef.current = 'granted';
        setStatus('granted');
        return next;
      } catch (e: any) {
        if (Platform.OS === 'web' && (e?.code === 1 || /denied/i.test(String(e?.message || '')))) {
          statusRef.current = 'denied';
          setStatus('denied');
          setSettings({ geo: false, geoAsked: true });
          if (!silent) show('لم يُسمح بالوصول إلى الموقع — يُرجى السماح لتحديد الموقع بدقة', 'info');
          return null;
        }
        // User tapped "No, thanks" on Android Location Accuracy or location services are off.
        // Mark geo: false so we never re-prompt automatically in a loop.
        statusRef.current = 'unavailable';
        setStatus('unavailable');
        setSettings({ geo: false, geoAsked: true });
        if (!silent) show('تعذّر تحديد الموقع — تأكد من تفعيل خدمة الموقع ثم أعد المحاولة', 'error');
        return null;
      }
    } finally {
      busyRef.current = false;
    }
  }, [apply, setSettings, show]);

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  // Restore the last saved fix and, on first run, ask for permission once.
  const bootRef = useRef(false);
  useEffect(() => {
    if (!hydrated || bootRef.current) return;
    bootRef.current = true;

    const s = settingsRef.current;
    if (typeof s.geoLat === 'number' && typeof s.geoLng === 'number') {
      const saved = {
        lat: s.geoLat,
        lng: s.geoLng,
        accuracy: null,
        at: s.geoAt || 0,
      };
      coordsRef.current = saved;
      setCoords(saved);
    }

    // If the user has already been asked, only refresh silently if permission is granted AND geo wasn't declined.
    if (s.geoAsked) {
      if (!s.geo) {
        statusRef.current = 'denied';
        setStatus('denied');
        return;
      }
      Location.getForegroundPermissionsAsync()
        .then((perm) => {
          if (perm.granted) {
            refreshRef.current(true);
          } else {
            statusRef.current = 'denied';
            setStatus('denied');
          }
        })
        .catch(() => {
          statusRef.current = 'denied';
          setStatus('denied');
        });
      return;
    }

    // First-ever launch: the home permission modal asks; qibla/prayer screens
    // also request on focus. No silent auto-prompt here.
  }, [hydrated, setSettings]);

  // Refresh silently ONLY when we already have a granted fix and it becomes stale (>10 min).
  // Never re-trigger when permission is denied/unavailable or coords are missing.
  useEffect(() => {
    if (Platform.OS === 'web' || !settings.geo) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      if (statusRef.current !== 'granted' || busyRef.current) return;
      const c = coordsRef.current;
      if (c && Date.now() - c.at > 10 * 60 * 1000) refreshRef.current(true);
    });
    return () => sub.remove();
  }, [settings.geo]);

  const api = useMemo<LocationApi>(() => ({ coords, status, refresh }), [coords, status, refresh]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useLocation(): LocationApi {
  const c = useContext(Ctx);
  if (!c) throw new Error('LocationProvider missing');
  return c;
}

export interface PrayerLocation {
  lat: number;
  lng: number;
  /** Time-zone offset in hours for the calculated date. */
  tz: number;
  method: Method;
  methodKey: string;
  /** "موقعي الحالي" when a fix exists, otherwise "الموقع غير متاح". */
  label: string;
  isGeo: boolean;
  near: City;
  accuracy: number | null;
  at: number | null;
  status: GeoStatus;
}

/**
 * Resolves the coordinates, time zone, and calculation method for prayer times.
 * Uses the device GPS position when available, and falls back to a default city
 * (مكة المكرمة) for prayer times when location permission is not granted.
 */
export function usePrayerLocation(date: Date = new Date()): PrayerLocation {
  const { settings } = useSettings();
  const { coords, status } = useLocation();

  const useGeo = coords != null && status !== 'denied';
  const fallback = getCity('makkah');
  const near = useGeo ? nearestCity(coords!.lat, coords!.lng) : fallback;
  const methodKey = settings.method === 'auto' ? near.method : settings.method;
  const method = METHODS[methodKey] || METHODS.umm;
  const tz = useGeo ? deviceTzOffset(date) : (tzOffset(fallback.tz, date) ?? fallback.off);

  return {
    lat: useGeo ? coords!.lat : fallback.lat,
    lng: useGeo ? coords!.lng : fallback.lng,
    tz,
    method,
    methodKey,
    label: useGeo ? 'موقعي الحالي' : fallback.ar,
    isGeo: useGeo,
    near,
    accuracy: useGeo ? coords!.accuracy : null,
    at: useGeo ? coords!.at : null,
    status,
  };
}
