import React, { useState, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

interface MushafHeaderFrameProps {
  height?: number;
  color?: string;
  fill?: string;
  hairlineColor?: string;
  children: ReactNode;
  style?: ViewStyle;
}

/**
 * Top header frame styled to match classical Quranic manuscript banners (Al-Mushaf).
 * Features bracketed ogee corners, outer arabesque finials on the vertical ends,
 * and a parallel inner hairline frame with corner rosettes.
 */
export function MushafHeaderFrame({
  height = 46,
  color = '#8BAAC8',
  fill = '#FFFFFF',
  hairlineColor,
  children,
  style,
}: MushafHeaderFrameProps) {
  const [w, setW] = useState(0);
  const h = height;
  const hairline = hairlineColor || color;

  // Geometry parameters
  const padX = 14;
  const left = padX;
  const right = w - padX;
  const top = 3;
  const bottom = h - 3;
  const midY = h / 2;
  const k = 10; // corner curve radius

  const outerPath =
    w > 60
      ? `M ${left + k} ${top} ` +
        `H ${right - k} ` +
        `C ${right - k * 0.4} ${top}, ${right} ${top + k * 0.4}, ${right} ${top + k} ` +
        `V ${midY - 6} ` +
        `C ${right + 2} ${midY - 4.5}, ${right + 6} ${midY - 2.5}, ${right + 8} ${midY} ` +
        `C ${right + 6} ${midY + 2.5}, ${right + 2} ${midY + 4.5}, ${right} ${midY + 6} ` +
        `V ${bottom - k} ` +
        `C ${right} ${bottom - k * 0.4}, ${right - k * 0.4} ${bottom}, ${right - k} ${bottom} ` +
        `H ${left + k} ` +
        `C ${left + k * 0.4} ${bottom}, ${left} ${bottom - k * 0.4}, ${left} ${bottom - k} ` +
        `V ${midY + 6} ` +
        `C ${left - 2} ${midY + 4.5}, ${left - 6} ${midY + 2.5}, ${left - 8} ${midY} ` +
        `C ${left - 6} ${midY - 2.5}, ${left - 2} ${midY - 4.5}, ${left} ${midY - 6} ` +
        `V ${top + k} ` +
        `C ${left} ${top + k * 0.4}, ${left + k * 0.4} ${top}, ${left + k} ${top} Z`
      : '';

  const iLeft = left + 2.4;
  const iRight = right - 2.4;
  const iTop = top + 2.4;
  const iBottom = bottom - 2.4;
  const ik = k - 1.5;

  const innerPath =
    w > 60
      ? `M ${iLeft + ik} ${iTop} ` +
        `H ${iRight - ik} ` +
        `C ${iRight - ik * 0.4} ${iTop}, ${iRight} ${iTop + ik * 0.4}, ${iRight} ${iTop + ik} ` +
        `V ${midY - 5} ` +
        `C ${iRight + 3} ${midY - 2.5}, ${iRight + 5} ${midY}, ${iRight + 5} ${midY} ` +
        `C ${iRight + 5} ${midY}, ${iRight + 3} ${midY + 2.5}, ${iRight} ${midY + 5} ` +
        `V ${iBottom - ik} ` +
        `C ${iRight} ${iBottom - ik * 0.4}, ${iRight - ik * 0.4} ${iBottom}, ${iRight - ik} ${iBottom} ` +
        `H ${iLeft + ik} ` +
        `C ${iLeft + ik * 0.4} ${iBottom}, ${iLeft} ${iBottom - ik * 0.4}, ${iLeft} ${iBottom - ik} ` +
        `V ${midY + 5} ` +
        `C ${iLeft - 3} ${midY + 2.5}, ${iLeft - 5} ${midY}, ${iLeft - 5} ${midY} ` +
        `C ${iLeft - 5} ${midY}, ${iLeft - 3} ${midY - 2.5}, ${iLeft} ${midY - 5} ` +
        `V ${iTop + ik} ` +
        `C ${iLeft} ${iTop + ik * 0.4}, ${iLeft + ik * 0.4} ${iTop}, ${iLeft + ik} ${iTop} Z`
      : '';

  return (
    <View
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[
        {
          width: '100%',
          height: h,
          justifyContent: 'center',
          alignItems: 'center',
        },
        style,
      ]}
    >
      {w > 60 ? (
        <Svg width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
          {/* Main frame shape with fill */}
          <Path d={outerPath} stroke={color} strokeWidth={1.2} fill={fill} strokeLinejoin="round" />

          {/* Inner hairline frame */}
          <Path d={innerPath} stroke={hairline} strokeWidth={0.65} fill="none" opacity={0.65} />

          {/* Right side floral wing finials (outward) */}
          <G transform={`translate(${right + 8}, ${midY})`}>
            {/* Horizontal pointer spear */}
            <Line x1={0} y1={0} x2={4.5} y2={0} stroke={color} strokeWidth={1} strokeLinecap="round" />
            {/* Small floral lozenge / leaf */}
            <Path
              d="M 0 -3 C 2.5 -4.5, 4.5 -2, 5 0 C 4.5 2, 2.5 4.5, 0 3"
              stroke={color}
              strokeWidth={0.8}
              fill="none"
            />
            {/* Apex dot */}
            <Circle cx={5.8} cy={0} r={1.2} fill={color} />
          </G>

          {/* Left side floral wing finials (outward) */}
          <G transform={`translate(${left - 8}, ${midY})`}>
            {/* Horizontal pointer spear */}
            <Line x1={0} y1={0} x2={-4.5} y2={0} stroke={color} strokeWidth={1} strokeLinecap="round" />
            {/* Small floral lozenge / leaf */}
            <Path
              d="M 0 -3 C -2.5 -4.5, -4.5 -2, -5 0 C -4.5 2, -2.5 4.5, 0 3"
              stroke={color}
              strokeWidth={0.8}
              fill="none"
            />
            {/* Apex dot */}
            <Circle cx={-5.8} cy={0} r={1.2} fill={color} />
          </G>

          {/* 4 Corner florets */}
          {/* Top-Right */}
          <G transform={`translate(${right - 7}, ${top + 7})`}>
            <Circle cx={0} cy={0} r={1.3} fill={color} />
            <Path d="M -2 0 L 2 0 M 0 -2 L 0 2" stroke={color} strokeWidth={0.6} />
          </G>
          {/* Top-Left */}
          <G transform={`translate(${left + 7}, ${top + 7})`}>
            <Circle cx={0} cy={0} r={1.3} fill={color} />
            <Path d="M -2 0 L 2 0 M 0 -2 L 0 2" stroke={color} strokeWidth={0.6} />
          </G>
          {/* Bottom-Right */}
          <G transform={`translate(${right - 7}, ${bottom - 7})`}>
            <Circle cx={0} cy={0} r={1.3} fill={color} />
            <Path d="M -2 0 L 2 0 M 0 -2 L 0 2" stroke={color} strokeWidth={0.6} />
          </G>
          {/* Bottom-Left */}
          <G transform={`translate(${left + 7}, ${bottom - 7})`}>
            <Circle cx={0} cy={0} r={1.3} fill={color} />
            <Path d="M -2 0 L 2 0 M 0 -2 L 0 2" stroke={color} strokeWidth={0.6} />
          </G>
        </Svg>
      ) : null}
      <View
        style={{
          width: '100%',
          height: '100%',
          paddingHorizontal: padX + 14,
          flexDirection: 'row-reverse',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * Bottom center cartouche for page number and icon.
 * Sized and styled proportionally to the top header frame.
 */
export function MushafPageBadgeFrame({
  width = 110,
  height = 36,
  color = '#8BAAC8',
  fill = '#FFFFFF',
  children,
  style,
}: {
  width?: number;
  height?: number;
  color?: string;
  fill?: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  const w = width;
  const h = height;
  const padX = 10;
  const left = padX;
  const right = w - padX;
  const top = 2.5;
  const bottom = h - 2.5;
  const midY = h / 2;
  const k = 7;

  const path =
    `M ${left + k} ${top} ` +
    `H ${right - k} ` +
    `C ${right - k * 0.4} ${top}, ${right} ${top + k * 0.4}, ${right} ${top + k} ` +
    `V ${midY - 4} ` +
    `C ${right + 2} ${midY - 2.5}, ${right + 4} ${midY - 1.5}, ${right + 5} ${midY} ` +
    `C ${right + 4} ${midY + 1.5}, ${right + 2} ${midY + 2.5}, ${right} ${midY + 4} ` +
    `V ${bottom - k} ` +
    `C ${right} ${bottom - k * 0.4}, ${right - k * 0.4} ${bottom}, ${right - k} ${bottom} ` +
    `H ${left + k} ` +
    `C ${left + k * 0.4} ${bottom}, ${left} ${bottom - k * 0.4}, ${left} ${bottom - k} ` +
    `V ${midY + 4} ` +
    `C ${left - 2} ${midY + 2.5}, ${left - 4} ${midY + 1.5}, ${left - 5} ${midY} ` +
    `C ${left - 4} ${midY - 1.5}, ${left - 2} ${midY - 2.5}, ${left} ${midY - 4} ` +
    `V ${top + k} ` +
    `C ${left} ${top + k * 0.4}, ${left + k * 0.4} ${top}, ${left + k} ${top} Z`;

  return (
    <View
      style={[
        {
          width: w,
          height: h,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Svg width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }} pointerEvents="none">
        <Path d={path} stroke={color} strokeWidth={1.1} fill={fill} strokeLinejoin="round" />
        {/* Subtle inner line */}
        <Path
          d={
            `M ${left + k} ${top + 2} H ${right - k} ` +
            `C ${right - k * 0.3} ${top + 2}, ${right - 2} ${top + k * 0.3}, ${right - 2} ${top + k} ` +
            `V ${bottom - k} ` +
            `C ${right - 2} ${bottom - k * 0.3}, ${right - k * 0.3} ${bottom - 2}, ${right - k} ${bottom - 2} ` +
            `H ${left + k} ` +
            `C ${left + k * 0.3} ${bottom - 2}, ${left + 2} ${bottom - k * 0.3}, ${left + 2} ${bottom - k} ` +
            `V ${top + k} ` +
            `C ${left + 2} ${top + k * 0.3}, ${left + k * 0.3} ${top + 2}, ${left + k} ${top + 2} Z`
          }
          stroke={color}
          strokeWidth={0.5}
          fill="none"
          opacity={0.45}
        />
        {/* Finial tips */}
        <Circle cx={right + 6.2} cy={midY} r={1} fill={color} />
        <Circle cx={left - 6.2} cy={midY} r={1} fill={color} />
      </Svg>
      <View
        style={{
          width: '100%',
          height: '100%',
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        }}
      >
        {children}
      </View>
    </View>
  );
}

/**
 * Rounded squircle icon button matching the bottom navigation style.
 */
export function MushafSquircleButton({
  size = 38,
  borderRadius = 10,
  borderColor = '#8BAAC8',
  backgroundColor = '#FFFFFF',
  children,
  onPress,
  disabled,
  accessibilityLabel,
  testID,
  style,
}: {
  size?: number;
  borderRadius?: number;
  borderColor?: string;
  backgroundColor?: string;
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius,
          borderWidth: 1,
          borderColor,
          backgroundColor,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.35 : 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
