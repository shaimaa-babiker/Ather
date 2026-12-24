import React, { createContext, useContext, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { type AudioStatus } from 'expo-audio';
import { usePathname, useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './store';
import { FONTS, shadow } from './theme';
import { ar, clock } from './util';
import { surah } from './data';
import type { ReciterInfo } from './engine/reciters';
import { useAudioDownload } from './engine/useAudioDownload';
import { useGlobalPlayer } from './engine/useGlobalPlayer';
import { useReciterDirectory } from './engine/useReciterDirectory';
import { StarMedallion } from './art';
import { Reveal, Slider } from './ui';

interface PlayerContextValue {
  n: number | null;
  status: AudioStatus | null;
  playing: boolean;
  loading: boolean;
  load: (surah: number) => void;
  toggle: () => void;
  stop: () => void;
  seek: (seconds: number) => void;
  next: () => number;
  prev: () => number;
  rate: number;
  cycleRate: () => void;
  loop: boolean;
  setLoop: (value: boolean) => void;
  muted: boolean;
  setMuted: (value: boolean) => void;
  reciters: ReciterInfo[];
  reciter: ReciterInfo | null;
  recitersLoading: boolean;
  recitersError: string | null;
  reloadReciters: () => Promise<void>;
  selectReciter: (reciter: ReciterInfo) => void;
  download: ReturnType<typeof useAudioDownload>;
}

const Ctx = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: ReactNode }) {
  const directory = useReciterDirectory();
  const value = useGlobalPlayer(directory);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const usePlayer = (): PlayerContextValue => {
  const context = useContext(Ctx);
  if (!context) throw new Error('PlayerProvider missing');
  return context;
};

export function FullPlayer({ onNav }: { onNav?: (n: number) => void }) {
  const { p } = useTheme(); const pl = usePlayer();
  const [prev, setPrev] = useState<number | null>(null);
  if (!pl.n) return null;
  const m = surah(pl.n); const dur = (pl.status && pl.status.duration) || 0;
  const cur = prev != null ? prev : (pl.status && pl.status.currentTime) || 0;
  const isPlaying = !!(pl.playing || (pl.status && pl.status.playing));
  const C = ({ icon, size, onPress, gold, label }: any) => (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={label} style={{ padding: 4 }}>
      <Ionicons name={icon} size={size || 20} color={gold ? p.goldS : p.onDarkS} />
    </Pressable>
  );
  return (
    <View style={{ borderRadius: 18, padding: 14, backgroundColor: p.n0, borderWidth: 1, borderColor: p.dLine }}>
      {/* Top Header Row with Surah Info, Quick Controls & Close Button */}
      <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10 }}>
        <StarMedallion n={pl.n} size={36} color={p.gold} textColor={p.goldS} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: FONTS.uiBold, fontSize: 15, color: p.onDark, textAlign: 'right' }}>سورة {m ? m.ar : ''}</Text>
          <Text style={{ fontFamily: FONTS.ui, fontSize: 11, color: p.onDarkF, textAlign: 'right' }}>{pl.reciter?.nameAr ?? 'جارٍ تحميل القراء…'}</Text>
        </View>
        <C icon={pl.muted ? 'volume-mute' : 'volume-high'} size={18} gold={pl.muted} onPress={() => pl.setMuted(!pl.muted)} label="كتم الصوت" />
        <C icon="repeat" size={18} gold={pl.loop} onPress={() => pl.setLoop(!pl.loop)} label="تكرار السورة" />
        <Pressable onPress={pl.cycleRate} hitSlop={6} accessibilityLabel="سرعة التلاوة" style={{ borderWidth: 1, borderColor: p.dLine, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}>
          <Text style={{ fontFamily: FONTS.uiBold, fontSize: 11, color: p.goldS }}>{pl.rate}×</Text>
        </Pressable>
        <Pressable
          onPress={pl.download.toggle}
          disabled={pl.download.checking || pl.download.progress != null}
          hitSlop={8}
          accessibilityLabel={pl.download.isDownloaded ? 'حذف التلاوة المنزّلة' : 'تنزيل التلاوة'}
          style={{ padding: 4 }}>
          <Ionicons
            name={pl.download.progress != null ? 'hourglass-outline' : pl.download.isDownloaded ? 'checkmark-circle' : 'cloud-download-outline'}
            size={18}
            color={pl.download.isDownloaded ? p.goldS : p.onDarkS}
          />
        </Pressable>
        {/* Prominent Close Button to dismiss the player dock */}
        <Pressable
          onPress={pl.stop}
          hitSlop={10}
          accessibilityLabel="إغلاق المشغل"
          style={({ pressed }) => ({
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: pressed ? 'rgba(239,68,68,0.25)' : 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            borderColor: pressed ? '#EF4444' : p.dLine,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 2,
          })}>
          <Ionicons name="close" size={18} color={p.onDark} />
        </Pressable>
      </View>

      {/* Progress Slider */}
      <View style={{ marginTop: 8 }}>
        <Slider dark value={cur} max={dur} disabled={dur <= 0} onChange={(v: number) => setPrev(v)} onCommit={(v: number) => { pl.seek(v); setPrev(null); }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: p.onDarkF }}>{clock(cur)}</Text>
          <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: p.onDarkF }}>{dur > 0 ? clock(dur) : '--:--'}</Text>
        </View>
      </View>

      {/* Playback Controls Row: Prev, Play/Pause, Next */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: 6 }}>
        <C icon="play-skip-back" size={22} label="السورة السابقة" onPress={() => { const x = pl.prev(); if (onNav) onNav(x); }} />
        
        {/* Big Central Play / Pause Button */}
        <Pressable
          onPress={pl.toggle}
          accessibilityLabel={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
          style={({ pressed }) => ({
            width: 54,
            height: 54,
            borderRadius: 27,
            backgroundColor: pressed ? '#E2C792' : p.gold,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 5,
            elevation: 4,
          })}>
          {pl.loading && !isPlaying ? (
            <ActivityIndicator size="small" color={p.n0} />
          ) : (
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={26}
              color={p.n0}
              style={isPlaying ? {} : { marginLeft: 3 }}
            />
          )}
        </Pressable>

        <C icon="play-skip-forward" size={22} label="السورة التالية" onPress={() => { const x = pl.next(); if (onNav) onNav(x); }} />
      </View>
    </View>
  );
}

export function MiniPlayer() {
  const { p } = useTheme(); const pl = usePlayer();
  const router = useRouter(); const path = usePathname(); const seg = useSegments(); const ins = useSafeAreaInsets();
  if (!pl.n || path.indexOf('/surah') === 0) return null;
  const m = surah(pl.n); const dur = (pl.status && pl.status.duration) || 0;
  const prog = dur > 0 ? ((pl.status && pl.status.currentTime) || 0) / dur : 0;
  const bottom = seg[0] === '(tabs)' ? 64 + ins.bottom + 10 : ins.bottom + 12;
  const isPlaying = !!(pl.playing || (pl.status && pl.status.playing));
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom, alignItems: 'center', zIndex: 40 }}>
      <Reveal style={{ width: '100%', maxWidth: 440 }}>
        <Pressable onPress={() => router.push('/surah/' + pl.n)} style={{ backgroundColor: p.n0, borderRadius: 14, borderWidth: 1, borderColor: p.dLine, overflow: 'hidden', ...shadow('#000', 3) }}>
          <View style={{ height: 2, backgroundColor: 'rgba(255,255,255,0.1)' }}>
            <View style={{ width: (prog * 100) + '%', height: '100%', backgroundColor: p.gold }} />
          </View>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', gap: 10, paddingHorizontal: 12, height: 56 }}>
            <StarMedallion n={pl.n} size={32} color={p.gold} textColor={p.goldS} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: p.onDark, textAlign: 'right' }}>سورة {m ? m.ar : ''}</Text>
              <Text numberOfLines={1} style={{ fontFamily: FONTS.ui, fontSize: 10, color: p.onDarkF, textAlign: 'right' }}>{pl.reciter?.nameAr ?? 'جارٍ تحميل القراء…'}{pl.loading ? ' · جارٍ التحميل…' : ''}</Text>
            </View>
            <Pressable onPress={pl.toggle} hitSlop={6} accessibilityLabel={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: p.gold, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={17} color={p.n0} />
            </Pressable>
            <Pressable onPress={pl.stop} hitSlop={8} accessibilityLabel="إغلاق المشغل" style={{ padding: 4 }}><Ionicons name="close" size={17} color={p.onDarkF} /></Pressable>
          </View>
        </Pressable>
      </Reveal>
    </View>
  );
}