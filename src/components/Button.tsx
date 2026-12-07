import React from 'react';
import {Pressable, StyleSheet, Text, View, ViewStyle} from 'react-native';

import {useTheme, type ThemeColors, radii} from '../theme';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'blue'
  | 'danger'
  | 'gold';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
};

const EDGE_HEIGHT = 4;

const getVariantStyles = (
  colors: ThemeColors,
): Record<
  ButtonVariant,
  {face: string; edge: string; text: string; borderColor?: string}
> => ({
  primary: {
    face: colors.primary,
    edge: colors.primaryEdge,
    text: colors.onAccent,
  },
  blue: {face: colors.blue, edge: colors.blueEdge, text: colors.onAccent},
  danger: {face: colors.red, edge: colors.redEdge, text: colors.onAccent},
  gold: {face: colors.gold, edge: colors.goldEdge, text: colors.onGold},
  secondary: {
    face: colors.surface,
    edge: colors.border,
    text: colors.blue,
    borderColor: colors.border,
  },
});

/**
 * Duolingo-style tactile button: a solid darker "edge" under the face makes it
 * look pressable, and pressing sinks the face into the edge.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  accessibilityLabel,
  style,
}: ButtonProps): JSX.Element {
  const {colors} = useTheme();
  const palette = disabled
    ? {face: colors.disabled, edge: colors.border, text: colors.disabledText}
    : getVariantStyles(colors)[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{disabled}}
      disabled={disabled}
      onPress={onPress}
      style={({pressed}) => [
        styles.shell,
        {backgroundColor: palette.edge},
        pressed && styles.shellPressed,
        style,
      ]}>
      {({pressed}) => (
        <View
          style={[
            styles.face,
            {
              backgroundColor: palette.face,
              borderColor: palette.borderColor ?? palette.face,
            },
            pressed ? styles.facePressed : styles.faceRaised,
          ]}>
          <Text style={[styles.label, {color: palette.text}]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: radii.lg,
  },
  shellPressed: {
    transform: [{translateY: EDGE_HEIGHT / 2}],
  },
  face: {
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 2,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  faceRaised: {
    marginBottom: EDGE_HEIGHT,
  },
  facePressed: {
    marginBottom: 0,
  },
  label: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});
