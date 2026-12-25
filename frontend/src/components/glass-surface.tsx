import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { liquidGlass } from '@/lib/liquid-glass';
import { blurIntensity, blurTint, type GlassIntensity } from '@/theme/colors';
import { floatingShadow, radii } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';

interface GlassSurfaceProps {
  children?: ReactNode;
  intensity?: GlassIntensity;
  shape?: 'pill' | 'card' | 'fab';
  /** Colours the glass, for primary actions. */
  tint?: string;
  /** Liquid Glass reacts to touch. Only for surfaces that are themselves a control. */
  interactive?: boolean;
  /** Layout only: position, size, padding, flex. */
  style?: StyleProp<ViewStyle>;
}

const shapes: Record<NonNullable<GlassSurfaceProps['shape']>, ViewStyle> = {
  pill: { borderRadius: radii.pill },
  card: { borderRadius: radii.card, borderCurve: 'continuous' },
  fab: { borderRadius: radii.fab, borderCurve: 'continuous' },
};

/**
 * Floating chrome only; content that scrolls stays solid.
 *   iOS 26+               native Liquid Glass
 *   older iOS             blur under a tint
 *   Android               stronger translucent fill, no blur, no scrolling cost
 *   Reduce Transparency   opaque
 */
export function GlassSurface({ children, intensity = 'regular', shape = 'card', tint, interactive = false, style }: GlassSurfaceProps) {
  const { colors, scheme, reduceTransparency } = useTheme();

  if (liquidGlass && !reduceTransparency) {
    return (
      <GlassView
        // The native view reads isInteractive only when it is created
        key={String(interactive)}
        colorScheme={scheme}
        isInteractive={interactive}
        tintColor={tint}
        style={[shapes[shape], style]}
      >
        {children}
      </GlassView>
    );
  }

  const blurred = process.env.EXPO_OS === 'ios' && !reduceTransparency;
  const fill = tint ?? (blurred ? colors.glassBg : reduceTransparency ? colors.glassSolid : colors.glassBgStrong);

  return (
    <View style={[shapes[shape], floatingShadow(colors.glassInnerShadow), style]}>
      {/* Clipped separately so the shadow above is not cut off */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, shapes[shape], styles.clip]}>
        {blurred && !tint && (
          <BlurView intensity={blurIntensity[intensity]} tint={blurTint[scheme][intensity]} style={StyleSheet.absoluteFill} />
        )}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
        <View style={[StyleSheet.absoluteFill, shapes[shape], { borderWidth: 0.75, borderColor: colors.glassBorder }]} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
