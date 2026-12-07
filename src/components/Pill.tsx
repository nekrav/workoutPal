import React from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';

import {useThemedStyles, type ThemeColors, radii} from '../theme';

type PillProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

/** Rounded chip for muscle groups and filters. Tappable when onPress is set. */
export function Pill({
  label,
  selected = false,
  onPress,
  accessibilityLabel,
}: PillProps): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const content = (
    <Text style={[styles.text, selected && styles.textSelected]}>{label}</Text>
  );

  if (!onPress) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel ?? label}
        style={[styles.pill, selected && styles.pillSelected]}
        disabled>
        {content}
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{selected}}
      onPress={onPress}
      style={[styles.pill, selected && styles.pillSelected]}>
      {content}
    </Pressable>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    pill: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.pill,
      borderWidth: 2,
      paddingHorizontal: 12,
      paddingVertical: 6,
    },
    pillSelected: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
    },
    text: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '700',
    },
    textSelected: {
      color: colors.blueEdge,
    },
  });
