import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Animated, Easing, Modal, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ExpoLocation from 'expo-location';
import * as Haptics from 'expo-haptics';
import { useAudioPlayer } from 'expo-audio';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as ST,
} from 'react-native-svg';
import { useFocusEffect, useRouter } from 'expo-router';
import { FONTS } from '../src/theme';
import { useSettings, useTheme, useToast } from '../src/store';
import { ar, delta, fGreg, norm, qibla } from '../src/util';
import { useLocation, usePrayerLocation } from '../src/location';
import { PatternBG } from '../src/art';
import { LocationCard } from '../src/LocationCard';
import { Reveal, Screen, useBack } from '../src/ui';

const MAX_D = 328;
const GOLD = '#D4AF37';
const GOLD_LIGHT = '#F3E5AB';
const NAVY = '#0A1C38';
const DEEP_NAVY = '#061326';

const polar = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
};

/* ─── 3D Isometric Kaaba Illustration ───────────────────────── */
export function IsometricKaaba({ size = 44 }: { size?: number }) {
  const h = size * 1.15;
  return (
    <Svg width={size} height={h} viewBox="0 0 50 58">
      <Defs>
        {/* Roof gradient */}
        <SvgLinearGradient id="kb-roof" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#4A5568" />
          <Stop offset="100%" stopColor="#2D3748" />
        </SvgLinearGradient>
        {/* Left wall (Front face with golden door) */}
        <SvgLinearGradient id="kb-front" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#1C2430" />
          <Stop offset="100%" stopColor="#111822" />
        </SvgLinearGradient>
        {/* Right wall (Shadowed face) */}
        <SvgLinearGradient id="kb-side" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#0D131C" />
          <Stop offset="100%" stopColor="#05080C" />
        </SvgLinearGradient>
        {/* Pure gold embroidered kiswah belt */}
        <SvgLinearGradient id="kb-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFE082" />
          <Stop offset="45%" stopColor="#D4AF37" />
          <Stop offset="100%" stopColor="#997300" />
        </SvgLinearGradient>
      </Defs>

      {/* Marble foundation (Shadherwan) */}
      <Path d="M 25 56 L 6 44.5 L 25 33.5 L 44 44.5 Z" fill="#E2E8F0" />

      {/* Roof */}
      <Path d="M 25 10 L 7 21 L 25 32 L 43 21 Z" fill="url(#kb-roof)" />

      {/* Front Face (Left perspective wall) */}
      <Path d="M 7 21 L 25 32 L 25 52 L 7 41 Z" fill="url(#kb-front)" />

      {/* Side Face (Right perspective wall) */}
      <Path d="M 25 32 L 43 21 L 43 41 L 25 52 Z" fill="url(#kb-side)" />

      {/* Golden Kiswah Belt (Front Face) */}
      <Path d="M 7 24.5 L 25 35.5 L 25 38.5 L 7 27.5 Z" fill="url(#kb-gold)" />
      {/* Golden Kiswah Belt (Side Face) */}
      <Path d="M 25 35.5 L 43 24.5 L 43 27.5 L 25 38.5 Z" fill="url(#kb-gold)" />

      {/* Golden Door (Bab al-Kaaba) on Front Face */}
      <Path d="M 16 38.2 L 22 41.8 L 22 50 L 16 46.5 Z" fill="url(#kb-gold)" />
      <Line x1="19" y1="39.8" x2="19" y2="48.5" stroke="#7A5C00" strokeWidth={0.5} />

      {/* Mizab al-Rahmah (Golden Spout) */}
      <Path d="M 17 15 L 14.5 13.5 L 15.5 12.5 L 18 14 Z" fill="url(#kb-gold)" />
    </Svg>
  );
}

/* ─── Arched Niche Housing the Kaaba (Above the Compass) ─────── */
function KaabaMihrabNiche() {
  return (
    <View style={{ alignItems: 'center', marginBottom: 2 }}>
      <View style={{ width: 66, height: 78, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={66} height={78} viewBox="0 0 66 78" style={{ position: 'absolute' }}>
          <Defs>
            <SvgLinearGradient id="niche-border" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#D2D9E2" />
              <Stop offset="100%" stopColor="#BAC5D2" />
            </SvgLinearGradient>
            <SvgLinearGradient id="niche-fill" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#F5F7FA" />
            </SvgLinearGradient>
          </Defs>
          {/* Islamic pointed arch: vertical sides, pointed crown */}
          <Path
            d="M 6 76 L 6 36 C 6 18 24 5 33 1.5 C 42 5 60 18 60 36 L 60 76 Z"
            fill="url(#niche-fill)"
            stroke="url(#niche-border)"
            strokeWidth={1.3}
          />
          {/* Inner hairline accent */}
          <Path
            d="M 9.5 74 L 9.5 37 C 9.5 21 25 10 33 6.5 C 41 10 56.5 21 56.5 37 L 56.5 74"
            fill="none"
            stroke="#E2E7ED"
            strokeWidth={0.7}
          />
        </Svg>
        <View style={{ marginTop: 12 }}>
          <IsometricKaaba size={40} />
        </View>
      </View>
    </View>
  );
}

/* ─── Praying Person Silhouette in Niche (Bottom Card) ───────── */
function PrayingSilhouetteBadge() {
  return (
    <View style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={44} height={52} viewBox="0 0 44 52" style={{ position: 'absolute' }}>
        <Path
          d="M 4 50 L 4 22 C 4 10 16 3 22 1 C 28 3 40 10 40 22 L 40 50 Z"
          fill="#FAFBFD"
          stroke="#D8DFE7"
          strokeWidth={1.2}
        />
      </Svg>
      <Svg width={28} height={28} viewBox="0 0 32 32">
        {/* Head */}
        <Circle cx="19.5" cy="10.5" r="3.2" fill={NAVY} />
        {/* Body kneeling in prayer */}
        <Path
          d="M 18.5 14.8 C 15.5 14.8 13.5 17.5 13 21.5 L 9.5 21.5 C 7.8 21.5 7 23.5 8 24.8 C 9 26 12 26 16.5 26 L 24 26 C 25.5 26 26.2 24.8 25.2 23.5 L 23 17.8 C 22 15.8 20.2 14.8 18.5 14.8 Z"
          fill={NAVY}
        />
        {/* Arm resting forward on thighs */}
        <Path
          d="M 17.5 17.5 L 22 21.5 L 18 21.5"
          stroke={NAVY}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </View>
  );
}

/* ─── Polished Chrome Multi-Tier Bezel ────────────────────────── */
const CompassBezel = memo(function CompassBezel({ size }: { size: number }) {
  const ticks = Array.from({ length: 120 }, (_, i) => i * 3);

  return (
    <Svg width={size} height={size} viewBox="-160 -160 320 320">
      <Defs>
        {/* Outer bright specular rim */}
        <SvgLinearGradient id="bz-outer-rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="22%" stopColor="#D2DAE4" />
          <Stop offset="48%" stopColor="#F1F5F9" />
          <Stop offset="75%" stopColor="#B2BECE" />
          <Stop offset="100%" stopColor="#E6ECF2" />
        </SvgLinearGradient>

        {/* Beveled slope with metallic sheen */}
        <RadialGradient id="bz-slope" cx="50%" cy="28%" r="76%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="42%" stopColor="#EFF3F7" />
          <Stop offset="76%" stopColor="#CBD5E1" />
          <Stop offset="96%" stopColor="#94A3B8" />
          <Stop offset="100%" stopColor="#E2E8F0" />
        </RadialGradient>

        {/* Inner dark metallic chamfer drop */}
        <SvgLinearGradient id="bz-inner-chamfer" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#64748B" />
          <Stop offset="50%" stopColor="#94A3B8" />
          <Stop offset="100%" stopColor="#475569" />
        </SvgLinearGradient>
      </Defs>

      {/* Layer 1: Outermost bright metallic bevel */}
      <Circle r={158} fill="url(#bz-outer-rim)" />

      {/* Layer 2: Main beveled body */}
      <Circle r={155} fill="url(#bz-slope)" stroke="#FFFFFF" strokeWidth={1.5} />

      {/* Layer 3: Concentric decorative rings on silver body */}
      <Circle r={148} fill="none" stroke="#94A3B8" strokeWidth={0.8} opacity={0.65} />
      <Circle r={136} fill="none" stroke="#E2E8F0" strokeWidth={1.2} />
      <Circle r={134} fill="none" stroke="url(#bz-inner-chamfer)" strokeWidth={1.8} />

      {/* Layer 4: Fine 360° tick marks along the silver bezel */}
      {ticks.map((a) => {
        const isMajor = a % 30 === 0;
        const isMedium = a % 15 === 0;
        return (
          <G key={a} transform={`rotate(${a})`}>
            <Rect
              x={isMajor ? -0.9 : -0.5}
              y={-154}
              width={isMajor ? 1.8 : 1}
              height={isMajor ? 8.5 : isMedium ? 6 : 4}
              rx={0.5}
              fill={isMajor ? '#334155' : '#718096'}
              opacity={isMajor ? 0.95 : 0.65}
            />
          </G>
        );
      })}

      {/* Four cardinal triangles on the silver bezel */}
      {/* North: Triangle at 0° */}
      <Path d="M -5.5 -136 L 5.5 -136 L 0 -144 Z" fill="#0A1C38" />
      {/* East: Triangle at 90° */}
      <Path d="M 136 -5 L 136 5 L 144 0 Z" fill="#64748B" />
      {/* South: Triangle at 180° */}
      <Path d="M -5 136 L 5 136 L 0 144 Z" fill="#64748B" />
      {/* West: Triangle at 270° */}
      <Path d="M -136 -5 L -136 5 L -144 0 Z" fill="#64748B" />
    </Svg>
  );
});

/* ─── Rotating Dial Card (Deep Navy + 3D Faceted Rose + Needle + Kaaba Pin) ── */
const CompassCard = memo(function CompassCard({ size, q }: { size: number; q: number }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  const cards = [
    { a: 0, t: 'ش' },
    { a: 90, t: 'ق' },
    { a: 180, t: 'ج' },
    { a: 270, t: 'غ' },
  ];
  const diamonds = [45, 135, 225, 315];

  return (
    <Svg width={size} height={size} viewBox="-160 -160 320 320">
      <Defs>
        {/* Navy dial background gradient */}
        <RadialGradient id="cd-navy-bg" cx="50%" cy="45%" r="65%">
          <Stop offset="0%" stopColor="#153664" />
          <Stop offset="55%" stopColor="#0B203E" />
          <Stop offset="100%" stopColor="#051020" />
        </RadialGradient>

        {/* 3D Chiseled Metallic Star Facets (Light / Shadow) */}
        <SvgLinearGradient id="metal-light" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="60%" stopColor="#E2E8F0" />
          <Stop offset="100%" stopColor="#CBD5E1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="metal-dark" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#94A3B8" />
          <Stop offset="60%" stopColor="#64748B" />
          <Stop offset="100%" stopColor="#475569" />
        </SvgLinearGradient>

        {/* Minor star diagonal facets */}
        <SvgLinearGradient id="metal-mid-light" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#F8FAFC" />
          <Stop offset="100%" stopColor="#CBD5E1" />
        </SvgLinearGradient>
        <SvgLinearGradient id="metal-mid-dark" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#7E8F9F" />
          <Stop offset="100%" stopColor="#516072" />
        </SvgLinearGradient>

        {/* Needle North Blade Highlights */}
        <SvgLinearGradient id="needle-n-light" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#E2E8F0" />
        </SvgLinearGradient>
        <SvgLinearGradient id="needle-n-dark" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#8A9BB0" />
          <Stop offset="100%" stopColor="#54667E" />
        </SvgLinearGradient>

        {/* Center Hub Metallic Cap */}
        <RadialGradient id="cd-hub" cx="40%" cy="38%" r="60%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="42%" stopColor="#E2E8F0" />
          <Stop offset="80%" stopColor="#94A3B8" />
          <Stop offset="100%" stopColor="#64748B" />
        </RadialGradient>
        <SvgLinearGradient id="cd-hub-ring" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="50%" stopColor="#CBD5E1" />
          <Stop offset="100%" stopColor="#64748B" />
        </SvgLinearGradient>
      </Defs>

      {/* 1. Deep Navy Dial Face */}
      <Circle r={134} fill="url(#cd-navy-bg)" />

      {/* 2. Islamic Geometric Star Watermark */}
      <G opacity={0.16}>
        <Rect x={-55} y={-55} width={110} height={110} stroke="#688BB8" strokeWidth={0.8} fill="none" />
        <G transform="rotate(45)">
          <Rect x={-55} y={-55} width={110} height={110} stroke="#688BB8" strokeWidth={0.8} fill="none" />
        </G>
        <Circle r={55} stroke="#688BB8" strokeWidth={0.6} fill="none" />
      </G>

      {/* 3. Concentric Precision Circular Tracks */}
      <Circle r={131} fill="none" stroke="#2B4972" strokeWidth={1} />
      <Circle r={127} fill="none" stroke="#203E64" strokeWidth={0.8} strokeDasharray="1.5 3" />
      <Circle r={106} fill="none" stroke="#1D385D" strokeWidth={0.8} />
      <Circle r={78} fill="none" stroke="#172F50" strokeWidth={0.6} strokeDasharray="3 4" />

      {/* 4. Radial Ticks on Navy Face */}
      {ticks.map((a) => {
        const isMajor = a % 30 === 0;
        const isMid = a % 15 === 0;
        return (
          <G key={a} transform={`rotate(${a})`}>
            <Line
              x1={0}
              y1={-131}
              x2={0}
              y2={isMajor ? -120 : isMid ? -123 : -126}
              stroke={isMajor ? '#9BB0C8' : '#3E587A'}
              strokeWidth={isMajor ? 1.4 : 0.8}
              strokeLinecap="round"
            />
          </G>
        );
      })}

      {/* 5. Intermediate Diamond Ornaments at 45°, 135°, 225°, 315° */}
      {diamonds.map((a) => (
        <G key={a} transform={`rotate(${a}) translate(0, -106)`}>
          <Path d="M 0 -4 L 3 0 L 0 4 L -3 0 Z" fill="#8CA3BF" />
        </G>
      ))}

      {/* 6. Cardinal Badges: N, E, S, W */}
      {cards.map((c) => {
        const [x, y] = polar(c.a, 106);
        return (
          <G key={c.t} transform={`translate(${x}, ${y})`}>
            <Circle r={11.5} fill="#091A32" stroke="#FFFFFF" strokeWidth={1.2} />
            <ST
              x={0}
              y={4}
              textAnchor="middle"
              fontSize={11}
              fontFamily={FONTS.uiBold}
              fontWeight="bold"
              fill="#FFFFFF"
            >
              {c.t}
            </ST>
          </G>
        );
      })}

      {/* 7. Base 8-Pointed Faceted Metallic Rose */}
      {/* 4 Minor Diagonal Points (NE, SE, SW, NW) */}
      {[45, 135, 225, 315].map((ang) => (
        <G key={ang} transform={`rotate(${ang})`}>
          <Path d="M 0 -58 L -10 0 L 0 0 Z" fill="url(#metal-mid-light)" />
          <Path d="M 0 -58 L 10 0 L 0 0 Z" fill="url(#metal-mid-dark)" />
        </G>
      ))}

      {/* 4 Major Points (N, E, S, W) with authentic 3D split facets */}
      {/* East Point */}
      <Path d="M 92 0 L 0 -13 L 0 0 Z" fill="url(#metal-light)" />
      <Path d="M 92 0 L 0 13 L 0 0 Z" fill="url(#metal-dark)" />
      {/* South Point */}
      <Path d="M 0 92 L 13 0 L 0 0 Z" fill="url(#metal-light)" />
      <Path d="M 0 92 L -13 0 L 0 0 Z" fill="url(#metal-dark)" />
      {/* West Point */}
      <Path d="M -92 0 L 0 13 L 0 0 Z" fill="url(#metal-light)" />
      <Path d="M -92 0 L 0 -13 L 0 0 Z" fill="url(#metal-dark)" />
      {/* North Point */}
      <Path d="M 0 -92 L -13 0 L 0 0 Z" fill="url(#metal-light)" />
      <Path d="M 0 -92 L 13 0 L 0 0 Z" fill="url(#metal-dark)" />

      {/* 8. Main Dual-Ended Needle Mounted Over Rose */}
      {/* North Pointer Blade */}
      <Path d="M 0 -110 L -9.5 0 L 0 0 Z" fill="url(#needle-n-light)" />
      <Path d="M 0 -110 L 9.5 0 L 0 0 Z" fill="url(#needle-n-dark)" />
      <Line x1={0} y1={-108} x2={0} y2={-16} stroke="#FFFFFF" strokeWidth={0.8} opacity={0.8} />

      {/* South Pointer Blade with Crescent Moon Inlay */}
      <Path d="M 0 80 L 8.5 0 L 0 0 Z" fill="url(#needle-n-light)" />
      <Path d="M 0 80 L -8.5 0 L 0 0 Z" fill="url(#needle-n-dark)" />
      <G transform="translate(0, 52)">
        <Circle cx={0} cy={0} r={5.2} fill="#FFFFFF" />
        <Circle cx={1.8} cy={-0.6} r={4.6} fill="#0A1C38" />
      </G>

      {/* 9. Center Pivot Cap (Multi-tier polished metallic hub) */}
      <Circle r={20} fill="url(#cd-hub-ring)" />
      <Circle r={18.5} fill="#4E5D6F" />
      <Circle r={17} fill="url(#cd-hub)" stroke="#FFFFFF" strokeWidth={0.8} />
      <Circle r={10} fill="none" stroke="#7E8F9F" strokeWidth={0.6} />
      <Circle r={4.5} fill="#475569" stroke="#94A3B8" strokeWidth={0.6} />

      {/* 10. Kaaba Pointer Pin (Mounted at the Qibla Bearing angle q) */}
      {isFinite(q) ? (
        <G transform={`rotate(${q})`}>
          {/* Radial guidance beam */}
          <Line
            x1={0}
            y1={-20}
            x2={0}
            y2={-106}
            stroke="#D4AF37"
            strokeWidth={1.5}
            strokeDasharray="3 3"
            opacity={0.85}
          />
          {/* Outer golden arrow tip pointing outward */}
          <Path d="M 0 -133 L -6.5 -122 L 6.5 -122 Z" fill="#D4AF37" stroke="#FFF" strokeWidth={0.6} />

          {/* Prominent Kaaba Icon Badge at the pin (near outer track r=112) */}
          <G transform="translate(0, -112)">
            {/* Golden outer circular medal badge */}
            <Circle r={14.5} fill="#0A1C38" stroke="#D4AF37" strokeWidth={1.8} />
            <Circle r={12} fill="#060E1A" />
            {/* Kaaba Silhouette */}
            <Rect x={-5.5} y={-5} width={11} height={10} rx={1} fill="#111827" />
            {/* Golden Kiswah Belt */}
            <Rect x={-5.5} y={-2.2} width={11} height={2} fill="#D4AF37" />
            {/* Golden Door of Kaaba */}
            <Rect x={1} y={0.8} width={3.2} height={4.2} rx={0.5} fill="#FFE082" />
          </G>
        </G>
      ) : null}
    </Svg>
  );
});

export default function Qibla() {
  const { p } = useTheme();
  const { setSettings } = useSettings();
  const { show } = useToast();
  const goBack = useBack();
  const { width } = useWindowDimensions();
  const D = Math.min(MAX_D, width - 44);
  const router = useRouter();
  const geo = useLocation();
  const chime = useAudioPlayer(require('../assets/sounds/qibla-align.wav'));
  const [head, setHead] = useState(0);
  const [place, setPlace] = useState<string | null>(null);
  const [infoModal, setInfoModal] = useState(false);

  const now = new Date();
  const loc = usePrayerLocation(now);
  const localQ = useMemo(() => qibla(loc.lat, loc.lng), [loc.lat, loc.lng]);
  const [apiDir, setApiDir] = useState<number | null>(null);

  useEffect(() => {
    setApiDir(null);
    if (!loc.isGeo || !isFinite(loc.lat) || !isFinite(loc.lng)) return;
    let cancel = false;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const url = 'https://api.aladhan.com/v1/qibla/' + loc.lat + '/' + loc.lng;
    fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then((r) => r.json())
      .then((j: any) => {
        const d = j && j.data && j.data.direction;
        if (!cancel && typeof d === 'number' && isFinite(d)) setApiDir(norm(d));
      })
      .catch(() => {
        if (!cancel) setApiDir(null);
      });
    return () => {
      cancel = true;
      if (ctrl) ctrl.abort();
    };
  }, [loc.isGeo, loc.lat, loc.lng]);

  const q = apiDir != null ? apiDir : localQ;

  // Compass sensor orientation
  useFocusEffect(
    React.useCallback(() => {
      let active = true;
      let sub: any = null;
      const h = (e: any) => {
        const w = e && e.webkitCompassHeading;
        const v = w != null ? w : e && e.absolute && e.alpha != null ? 360 - e.alpha : null;
        if (active && v != null && !isNaN(v)) setHead(norm(v));
      };
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined') {
          window.addEventListener('deviceorientationabsolute', h, true);
          window.addEventListener('deviceorientation', h, true);
        }
        return () => {
          active = false;
          if (typeof window !== 'undefined') {
            window.removeEventListener('deviceorientationabsolute', h, true);
            window.removeEventListener('deviceorientation', h, true);
          }
        };
      }
      ExpoLocation.watchHeadingAsync((heading) => {
        if (!active) return;
        const v = heading.trueHeading >= 0 ? heading.trueHeading : heading.magHeading;
        if (v != null && !isNaN(v)) setHead(norm(v));
      })
        .then((s) => {
          if (active) sub = s;
          else s.remove();
        })
        .catch(() => {});
      return () => {
        active = false;
        if (sub && sub.remove) sub.remove();
      };
    }, [])
  );

  // Reverse geocoding for user's city name
  useEffect(() => {
    if (!loc.isGeo || Platform.OS === 'web') {
      setPlace(null);
      return;
    }
    let cancel = false;
    ExpoLocation.reverseGeocodeAsync({ latitude: loc.lat, longitude: loc.lng })
      .then((rows) => {
        if (cancel) return;
        const r: any = rows && rows[0];
        const name = r && (r.city || r.district || r.subregion || r.region || r.name);
        setPlace(name || null);
      })
      .catch(() => {
        if (!cancel) setPlace(null);
      });
    return () => {
      cancel = true;
    };
  }, [loc.isGeo, loc.lat, loc.lng]);

  const askedThisVisitRef = useRef(false);
  useFocusEffect(
    React.useCallback(() => {
      const c = geo.coords;
      if (!c) {
        if (!askedThisVisitRef.current) {
          askedThisVisitRef.current = true;
          geo.refresh(true);
        }
      } else if (Date.now() - c.at > 2 * 60 * 1000) {
        geo.refresh(true);
      }
      return () => {
        askedThisVisitRef.current = false;
      };
    }, [geo.coords, geo.refresh])
  );

  // Rotation animation
  const anim = useRef(new Animated.Value(0)).current;
  const prevHead = useRef<number | null>(null);
  const unw = useRef(0);
  useEffect(() => {
    const h = isFinite(head) ? head : 0;
    if (prevHead.current == null) unw.current = -h;
    else unw.current -= delta(prevHead.current, h);
    prevHead.current = h;
    Animated.timing(anim, {
      toValue: unw.current,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [head]);
  const spin = anim.interpolate({
    inputRange: [-1e6, 1e6],
    outputRange: ['-1000000deg', '1000000deg'],
  });

  const dl = delta(head, q);
  const aligned = Math.abs(dl) <= 5;

  // Alignment celebration
  const pulse = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(1)).current;
  const wasAligned = useRef(false);
  const lastChime = useRef(0);
  useEffect(() => {
    if (aligned && !wasAligned.current) {
      if (Date.now() - lastChime.current > 3500) {
        lastChime.current = Date.now();
        try {
          const pp: any = chime.seekTo(0);
          if (pp && typeof pp.then === 'function') pp.then(() => chime.play()).catch(() => {});
          else chime.play();
        } catch {}
        try {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        } catch {}
      }
    }
    wasAligned.current = aligned;
  }, [aligned]);

  useEffect(() => {
    if (!aligned) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [aligned]);

  useEffect(() => {
    Animated.spring(badgeScale, {
      toValue: aligned ? 1.04 : 1,
      useNativeDriver: true,
      speed: 9,
      bounciness: 9,
    }).start();
  }, [aligned]);

  const haloScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });
  const haloOpacity = pulse.interpolate({ inputRange: [0, 0.12, 1], outputRange: [0, 0.5, 0] });

  const refreshGeo = async () => {
    setSettings({ geo: true, geoAsked: true });
    const c = await geo.refresh();
    if (c) show('تم تحديث الموقع ✓');
  };

  return (
    <Screen pad={24} under={<PatternBG color="#C9A96E" opacity={0.03} />}>
      {/* ── 1. Top Luxury Header (Matching Reference Design) ── */}
      <View
        style={{
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: Platform.OS === 'ios' ? 4 : 12,
          paddingHorizontal: 8,
        }}
      >
        {/* Right: Back Button */}
        <Pressable
          onPress={goBack}
          hitSlop={10}
          accessibilityLabel="رجوع"
          style={{
            width: 42,
            height: 42,
            borderRadius: 21,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            backgroundColor: '#FFFFFF',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="chevron-forward" size={19} color={NAVY} />
        </Pressable>

        {/* Center: Arabic Header */}
        <View style={{ alignItems: 'center' }}>
          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 23,
              color: NAVY,
              includeFontPadding: false,
            }}
          >
            اتجاه القبلة
          </Text>
          <Text
            style={{
              fontFamily: FONTS.uiMed,
              fontSize: 11,
              color: '#4B5563',
              marginTop: 1,
            }}
          >
            البوصلة الشرعية
          </Text>

          {/* Delicate horizontal rule with 8-pointed star in center */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              width: 140,
              marginTop: 5,
              gap: 8,
            }}
          >
            <View style={{ height: 0.8, flex: 1, backgroundColor: '#D1D5DB' }} />
            <Svg width={14} height={14} viewBox="-7 -7 14 14">
              <Rect x={-4} y={-4} width={8} height={8} stroke="#9CA3AF" strokeWidth={0.8} fill="none" />
              <G transform="rotate(45)">
                <Rect x={-4} y={-4} width={8} height={8} stroke="#9CA3AF" strokeWidth={0.8} fill="none" />
              </G>
              <Circle cx={0} cy={0} r={1.2} fill="#9CA3AF" />
            </Svg>
            <View style={{ height: 0.8, flex: 1, backgroundColor: '#D1D5DB' }} />
          </View>
        </View>

        {/* Right: Info / Calibration Help Button */}
        <Pressable
          onPress={() => setInfoModal(true)}
          hitSlop={10}
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="information-circle-outline" size={24} color={NAVY} />
        </Pressable>
      </View>

      {!loc.isGeo ? (
        <View
          style={{
            marginTop: 32,
            marginHorizontal: 8,
            backgroundColor: '#FFFFFF',
            borderRadius: 24,
            borderWidth: 1,
            borderColor: '#E8E2D8',
            padding: 24,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: 'rgba(10,28,56,0.06)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
            }}
          >
            <Ionicons name="location-outline" size={28} color={NAVY} />
          </View>

          <Text
            style={{
              fontFamily: FONTS.display,
              fontSize: 20,
              color: NAVY,
              textAlign: 'center',
              marginBottom: 8,
            }}
          >
            عذراً، تعذّر تحديد القبلة بدقة
          </Text>

          <Text
            style={{
              fontFamily: FONTS.ui,
              fontSize: 13.5,
              color: '#4B5563',
              textAlign: 'center',
              lineHeight: 22,
              marginBottom: 20,
            }}
          >
            نعتذر عن عدم إمكانية عرض اتجاه القبلة الصحيح لأن إذن الوصول إلى الموقع الجغرافي غير مفعّل. تحتاج البوصلة إلى موقعك الحالي لحساب زاوية الكعبة المشرفة بدقة.
          </Text>

          <Pressable
            onPress={refreshGeo}
            style={{
              width: '100%',
              backgroundColor: NAVY,
              borderRadius: 14,
              paddingVertical: 13,
              flexDirection: 'row-reverse',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginBottom: 10,
            }}
          >
            <Ionicons name="navigate" size={17} color="#FFFFFF" />
            <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13.5, color: '#FFFFFF' }}>
              {geo.status === 'checking' || geo.status === 'requesting' ? 'جارٍ طلب الإذن…' : 'منح إذن الموقع'}
            </Text>
          </Pressable>

          {geo.status === 'denied' && Platform.OS !== 'web' ? (
            <Pressable
              onPress={() => Linking.openSettings().catch(() => {})}
              style={{
                width: '100%',
                backgroundColor: '#F1F5F9',
                borderRadius: 14,
                paddingVertical: 12,
                flexDirection: 'row-reverse',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Ionicons name="settings-outline" size={17} color={NAVY} />
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: NAVY }}>
                فتح إعدادات التطبيق
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <Reveal>
          {/* ── 2. Outside Kaaba Niche & Direction Readout ── */}
          <View style={{ alignItems: 'center', marginTop: 10 }}>
            {/* The Kaaba Niche Arch */}
            <KaabaMihrabNiche />

            {/* Readout: زاوية القبلة + Degree */}
            <Text
              style={{
                fontFamily: FONTS.uiBold,
                fontSize: 12,
                color: '#4B5563',
                marginTop: 2,
              }}
            >
              زاوية القبلة
            </Text>

            <Text
              style={{
                fontFamily: FONTS.display,
                fontSize: 27,
                color: NAVY,
                marginTop: 0,
                lineHeight: 34,
              }}
            >
              {ar(Math.round(q))}°
            </Text>

            {/* Downward Blue Triangle Indicator (pointing at top bezel index) */}
            <View style={{ marginTop: 2, marginBottom: -2 }}>
              <Svg width={14} height={10} viewBox="0 0 14 10">
                <Path d="M 7 10 L 1 0 L 13 0 Z" fill="#0A2552" />
              </Svg>
            </View>
          </View>

          {/* ── 3. Compass Viewport (Bezel + Rotating Card) ── */}
          <View style={{ alignItems: 'center', marginTop: 4 }}>
            <Animated.View
              style={{
                width: D,
                height: D,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#0A1C38',
                shadowOpacity: 0.18,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 12 },
                elevation: 10,
                transform: [{ scale: badgeScale }],
              }}
            >
              {/* Soft gold alignment pulse halo */}
              <Animated.View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: D - 16,
                  height: D - 16,
                  borderRadius: (D - 16) / 2,
                  borderWidth: 2,
                  borderColor: GOLD,
                  opacity: haloOpacity,
                  transform: [{ scale: haloScale }],
                }}
              />

              {/* Fixed Silver Metallic Bezel */}
              <CompassBezel size={D} />

              {/* Rotating Compass Dial Card (Rotates with sensor heading) */}
              <Animated.View
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  transform: [{ rotate: spin }],
                }}
              >
                <CompassCard size={D} q={q} />
              </Animated.View>
            </Animated.View>
          </View>

          {/* ── 4. Bottom Alignment Card (Matching Attached Screenshot) ── */}
          <View
            style={{
              marginTop: 24,
              marginHorizontal: 12,
              backgroundColor: '#FFFFFF',
              borderRadius: 22,
              borderWidth: 1,
              borderColor: aligned ? '#D4AF37' : '#E8EDF2',
              paddingVertical: 14,
              paddingHorizontal: 16,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              shadowColor: aligned ? '#D4AF37' : '#0A1C38',
              shadowOpacity: aligned ? 0.25 : 0.06,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 8 },
              elevation: aligned ? 5 : 2,
            }}
          >
            {/* Left: Navy Circle Badge with Checkmark */}
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: aligned ? NAVY : '#F1F4F9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons
                name={aligned ? 'checkmark' : 'compass-outline'}
                size={22}
                color={aligned ? '#FFFFFF' : NAVY}
              />
            </View>

            {/* Center: Status Text & Subtitle */}
            <View style={{ flex: 1, paddingHorizontal: 14 }}>
              <Text
                style={{
                  fontFamily: FONTS.uiBold,
                  fontSize: 14.5,
                  color: NAVY,
                  textAlign: 'right',
                }}
              >
                {aligned ? 'أنت الآن باتجاه القبلة' : 'وجّه هاتفك نحو القبلة'}
              </Text>

              <Text
                style={{
                  fontFamily: FONTS.uiMed,
                  fontSize: 11.5,
                  color: aligned ? '#2E7D32' : '#64748B',
                  textAlign: 'right',
                  marginTop: 3,
                }}
              >
                {aligned
                  ? 'محاذاة ممتازة'
                  : dl > 0
                  ? `استدر ${ar(Math.abs(Math.round(dl)))}° يميناً`
                  : `استدر ${ar(Math.abs(Math.round(dl)))}° يساراً`}
              </Text>
            </View>

            {/* Right: Arched Niche with Praying Silhouette */}
            <PrayingSilhouetteBadge />
          </View>

          {/* Location city subtitle */}
          <View
            style={{
              flexDirection: 'row-reverse',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 14,
              gap: 5,
            }}
          >
            <Ionicons name="location-sharp" size={13} color="#C9A96E" />
            <Text style={{ fontFamily: FONTS.uiMed, fontSize: 11, color: '#64748B' }}>
              {place ? `${place} · ` : ''}
              {ar(Math.round(q))}° باتجاه الكعبة المشرفة
            </Text>
          </View>
        </Reveal>
      )}

      {/* ── 5. Info / Calibration Modal ── */}
      <Modal
        visible={infoModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setInfoModal(false)}
      >
        <Pressable
          onPress={() => setInfoModal(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(10,28,56,0.60)',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 24,
              padding: 22,
              width: '100%',
              maxWidth: 340,
              alignItems: 'center',
            }}
          >
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 12,
              }}
            >
              <Ionicons name="compass" size={28} color={NAVY} />
            </View>

            <Text
              style={{
                fontFamily: FONTS.display,
                fontSize: 19,
                color: NAVY,
                marginBottom: 8,
                textAlign: 'center',
              }}
            >
              بوصلة القبلة الذكية
            </Text>

            <Text
              style={{
                fontFamily: FONTS.ui,
                fontSize: 13,
                color: '#4B5563',
                lineHeight: 22,
                textAlign: 'center',
                marginBottom: 16,
              }}
            >
              • أمسك هاتفك بشكل أفقي مستوٍ للحصول على أدق قراءة.
              {'\n'}• أدر الهاتف حتى يتطابق مؤشر الكعبة على القرص مع السهم العلوي.
              {'\n'}• عند تمام المحاذاة، سيهتز الهاتف ويصدر صوت التنبيه الهادئ.
            </Text>

            <Pressable
              onPress={() => setInfoModal(false)}
              style={{
                backgroundColor: NAVY,
                paddingVertical: 10,
                paddingHorizontal: 28,
                borderRadius: 12,
              }}
            >
              <Text style={{ fontFamily: FONTS.uiBold, fontSize: 13, color: '#FFFFFF' }}>
                حسناً، فهمت
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}
