import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, View} from 'react-native';

import {useTheme, useThemedStyles, type ThemeColors, radii} from '../theme';

type ProgressBarProps = {
  /** 0..1 */
  progress: number;
  color?: string;
  height?: number;
  animated?: boolean;
};

/** Duolingo lesson-style progress bar with a glossy highlight on the fill. */
export function ProgressBar({
  progress,
  color,
  height = 16,
  animated = true,
}: ProgressBarProps): JSX.Element {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const clamped = Math.min(1, Math.max(0, progress));
  const widthValue = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    if (!animated) {
      widthValue.setValue(clamped);
      return;
    }

    Animated.timing(widthValue, {
      toValue: clamped,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [animated, clamped, widthValue]);

  return (
    <View
      accessibilityRole="progressbar"
      style={[styles.track, {height, borderRadius: height / 2}]}>
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: color ?? colors.primary,
            borderRadius: height / 2,
            width: widthValue.interpolate({
              inputRange: [0, 1],
              outputRange: ['0%', '100%'],
            }),
          },
        ]}>
        <View style={[styles.shine, {borderRadius: height / 4}]} />
      </Animated.View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    track: {
      backgroundColor: colors.border,
      overflow: 'hidden',
      width: '100%',
    },
    fill: {
      height: '100%',
      minWidth: 8,
    },
    shine: {
      backgroundColor: 'rgba(255, 255, 255, 0.3)',
      height: '30%',
      left: 8,
      position: 'absolute',
      right: 8,
      top: '18%',
    },
  });

export const progressBarRadius = radii.pill;
