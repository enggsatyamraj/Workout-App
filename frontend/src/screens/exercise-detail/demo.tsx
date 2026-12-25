import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { AppText } from '@/components/app-text';
import { Icon } from '@/components/icon';
import type { Exercise } from '@/lib/types';
import { MIN_TOUCH, radii, spacing } from '@/theme/layout';
import { useTheme } from '@/theme/theme-provider';

const FRAME_MS = 1200;

/** The exercise picture, alternating between start and end position. A dumbbell when there is none. */
export function Demo({ name, media }: { name: string; media: Exercise['media'] }) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState(!reducedMotion);
  const [showEnd, setShowEnd] = useState(false);
  const [failed, setFailed] = useState(false);
  const picture = media && media.kind !== 'mp4' && !failed ? media : null;
  const endUrl = picture?.endPositionUrl;

  useEffect(() => {
    if (!playing || !endUrl) return;
    const timer = setInterval(() => setShowEnd((shown) => !shown), FRAME_MS);
    return () => clearInterval(timer);
  }, [playing, endUrl]);

  const frame = { width: '100%', aspectRatio: 4 / 3, borderRadius: radii.card, borderCurve: 'continuous', overflow: 'hidden' } as const;

  if (!picture) {
    return (
      <View style={[frame, { aspectRatio: 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }]}>
        <Icon name="dumbbell" size={72} color="textMuted" />
      </View>
    );
  }

  // wger has black line art on a transparent background, which would vanish in dark mode
  const backgroundColor = picture.source === 'wger' ? '#FFFFFF' : colors.surface;
  const layer = { position: 'absolute', width: '100%', height: '100%' } as const;
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={[frame, { backgroundColor }]}>
        <Image
          accessibilityLabel={`${name}, ${endUrl ? 'start and end position' : 'picture'}`}
          source={picture.url}
          contentFit="contain"
          onError={() => setFailed(true)}
          style={layer}
        />
        {/* Both stay loaded, so switching never flashes */}
        {endUrl && (
          <Image accessible={false} source={endUrl} contentFit="contain" style={[layer, { backgroundColor, opacity: showEnd ? 1 : 0 }]} />
        )}
        {endUrl && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={playing ? 'Pause' : 'Play'}
            onPress={() => setPlaying(!playing)}
            style={{ position: 'absolute', top: 0, right: 0, width: MIN_TOUCH + 8, height: MIN_TOUCH + 8, alignItems: 'center', justifyContent: 'center' }}
          >
            <View style={{ padding: spacing.sm, borderRadius: radii.pill, backgroundColor: colors.surfaceVariant }}>
              <Icon name={playing ? 'pause' : 'play'} size={16} color="textPrimary" />
            </View>
          </Pressable>
        )}
      </View>
      {/* The image licences require a visible credit */}
      {picture.attribution && <AppText variant="chipLabel" color="textMuted" selectable>{creditFor(picture)}</AppText>}
    </View>
  );
}

function creditFor({ source, attribution }: { source: string | null; attribution: string | null }) {
  if (source === 'RepDB') return 'Exercise data by RepDB (repdb.co)';
  if (source === 'free-exercise-db') return 'Image: free-exercise-db';
  return `Image: ${attribution}`;
}
