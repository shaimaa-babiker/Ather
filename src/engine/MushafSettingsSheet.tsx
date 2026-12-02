import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { useSettings, useTheme } from '../store';
import { FONTS, MUSHAF_PAPERS, shadow } from '../theme';
import { RTL, Sheet, Toggle } from '../ui';

/**
 * Miniature Islamic medallion / cartouche drawn inside each background-color swatch tile,
 * mirroring the serene Mushaf paper theme selector.
 */
function SwatchMedallion({ border, fill }: { border: string; fill: string }) {
  return (
    <Svg width={34} height={38} viewBox="0 0 34 38">
      {/* Top & bottom finial buds */}
      <Path
        d="M17 2 C19 4.5, 20.5 6, 17 8 C13.5 6, 15 4.5, 17 2 Z"
        fill={border}
        opacity={0.75}
      />
      <Path
        d="M17 36 C19 33.5, 20.5 32, 17 30 C13.5 32, 15 33.5, 17 36 Z"
        fill={border}
        opacity={0.75}
      />
      {/* Lobed Islamic cartouche body */}
      <Path
        d="M17 7 C20 9.5, 25 9.5, 26.5 13 C28 16.5, 30 17.5, 30 19 C30 20.5, 28 21.5, 26.5 25 C25 28.5, 20 28.5, 17 31 C14 28.5, 9 28.5, 7.5 25 C6 21.5, 4 20.5, 4 19 C4 17.5, 6 16.5, 7.5 13 C9 9.5, 14 9.5, 17 7 Z"
        fill={fill}
        stroke={border}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <Circle cx={17} cy={5.2} r={1} fill={border} />
      <Circle cx={17} cy={32.8} r={1} fill={border} />
    </Svg>
  );
}

function AyahModeGlyph({ color }: { color: string }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M12 3 C14 5.5, 17.5 5.5, 18.5 8.5 C20 10.5, 21 11.2, 21 12 C21 12.8, 20 13.5, 18.5 15.5 C17.5 18.5, 14 18.5, 12 21 C10 18.5, 6.5 18.5, 5.5 15.5 C4 13.5, 3 12.8, 3 12 C3 11.2, 4 10.5, 5.5 8.5 C6.5 5.5, 10 5.5, 12 3 Z"
        fill="none"
        stroke={color}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <SvgText
        x={12}
        y={15.5}
        textAnchor="middle"
        fontSize={10}
        fontFamily={FONTS.uiBold}
        fill={color}
      >
        ٣
      </SvgText>
    </Svg>
  );
}

function OptionPill({
  label,
  active,
  disabled,
  icon,
  customIcon,
  onPress,
  dark,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  customIcon?: (color: string) => React.ReactNode;
  onPress: () => void;
  dark: boolean;
}) {
  const activeBg = dark ? '#162C4E' : '#0A1C38';
  const inactiveBg = dark ? '#1E2D3D' : '#DFE2E6';
  const fg = active ? '#FFFFFF' : dark ? '#A9B8C9' : '#656D78';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 40,
        borderRadius: 12,
        backgroundColor: active ? activeBg : inactiveBg,
        borderWidth: active ? 1 : 0,
        borderColor: active ? (dark ? 'rgba(201,169,110,0.38)' : '#0A1C38') : 'transparent',
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 10,
        opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
      })}
    >
      {customIcon ? customIcon(fg) : icon ? <Ionicons name={icon} size={16} color={fg} /> : null}
      <Text
        numberOfLines={1}
        style={{
          fontFamily: active ? FONTS.uiBold : FONTS.uiMed,
          fontSize: 13.5,
          color: fg,
          includeFontPadding: false,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function MushafSettingsControls({ showNightMode = true }: { showNightMode?: boolean }) {
  const { p, dark } = useTheme();
  const { settings, setSettings } = useSettings();
  const verse = settings.mushafReadingMode === 'verse';
  const activePaper = settings.mushafPaper === 'theme' ? 'blue' : settings.mushafPaper;

  const groupStyle = {
    backgroundColor: dark ? p.bgSoft : '#F4F5F7',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  };

  return (
    <View>
      {showNightMode ? (
        <View style={groupStyle}>
          <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <Text style={[{ fontFamily: FONTS.uiBold, fontSize: 15, color: p.ink }, RTL]}>الوضع الليلي</Text>
            <Toggle value={dark} onChange={(value: boolean) => setSettings({ mode: value ? 'dark' : 'light' })} />
          </View>
        </View>
      ) : null}

      <View style={groupStyle}>
        <Text style={[{ fontFamily: FONTS.uiBold, fontSize: 15, color: p.ink, marginBottom: 14 }, RTL]}>
          لون الخلفية
        </Text>
        <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          {MUSHAF_PAPERS.map((item) => {
            const selected = activePaper === item.key;
            const tileBg = dark ? item.dark : item.swatchBg;
            const medalBorder = dark ? item.darkFrameBorder : item.swatchBorder;
            const medalFill = dark ? item.darkFrameFill : item.swatchFill;
            return (
              <Pressable
                key={item.key}
                onPress={() => setSettings({ mushafPaper: item.key })}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`خلفية ${item.label}`}
                testID={`mushaf-paper-${item.key}`}
                style={({ pressed }) => [
                  {
                    flex: 1,
                    aspectRatio: 1,
                    maxWidth: 70,
                    borderRadius: 14,
                    backgroundColor: tileBg,
                    borderWidth: selected ? 2 : 1,
                    borderColor: selected ? (dark ? '#C9A96E' : '#0A1C38') : dark ? '#2D3F54' : '#E2E6EB',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: pressed ? 0.85 : 1,
                  },
                  shadow(selected ? (dark ? '#C9A96E' : '#0A1C38') : '#0A1C38', selected ? 2 : 1),
                ]}
              >
                <SwatchMedallion border={medalBorder} fill={medalFill} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[groupStyle, { gap: 12, marginBottom: 0 }]}>
        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={[{ fontFamily: FONTS.uiBold, fontSize: 14.5, color: p.ink, minWidth: 82 }, RTL]}>
            وضع القراءة
          </Text>
          <View style={{ flex: 1, flexDirection: 'row-reverse', gap: 8 }}>
            <OptionPill
              label="بالصفحة"
              icon="document-text-outline"
              active={!verse}
              onPress={() => setSettings({ mushafReadingMode: 'page' })}
              dark={dark}
            />
            <OptionPill
              label="بالآية"
              customIcon={(c) => <AyahModeGlyph color={c} />}
              active={verse}
              onPress={() => setSettings({ mushafReadingMode: 'verse' })}
              dark={dark}
            />
          </View>
        </View>

        <View style={{ flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <Text style={[{ fontFamily: FONTS.uiBold, fontSize: 14.5, color: p.ink, minWidth: 82 }, RTL]}>
            تمرير الصفحة
          </Text>
          <View style={{ flex: 1, flexDirection: 'row-reverse', gap: 8 }}>
            <OptionPill
              label="أفقي"
              icon="phone-landscape-outline"
              active={settings.mushafScrollDirection === 'horizontal'}
              disabled={verse}
              onPress={() => setSettings({ mushafScrollDirection: 'horizontal' })}
              dark={dark}
            />
            <OptionPill
              label="رأسي"
              icon="phone-portrait-outline"
              active={settings.mushafScrollDirection === 'vertical'}
              disabled={verse}
              onPress={() => setSettings({ mushafScrollDirection: 'vertical' })}
              dark={dark}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

export function MushafSettingsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title="إعدادات المصحف" bottom>
      <MushafSettingsControls showNightMode />
    </Sheet>
  );
}
