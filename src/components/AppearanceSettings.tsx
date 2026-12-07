import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {
  useTheme,
  useThemedStyles,
  ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';
import type {ThemeMode} from '../theme/ThemeProvider';
export function AppearanceSettings(): JSX.Element {
  const {mode, setMode, ready} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function select(next: ThemeMode) {
    if (saving || next === mode) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await setMode(next);
    } catch {
      setError('Could not save your appearance. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Appearance</Text>
      <Text style={styles.description}>
        Choose how RepBreak looks. Saved on this device.
      </Text>
      <View style={styles.row}>
        {(['light', 'dark'] as const).map(option => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={`${option === 'light' ? 'Light' : 'Dark'} mode`}
            accessibilityState={{
              selected: mode === option,
              disabled: saving || !ready,
            }}
            disabled={saving || !ready}
            onPress={() => select(option)}
            style={[styles.option, mode === option && styles.selected]}>
            <Text
              style={[styles.label, mode === option && styles.selectedLabel]}>
              {option === 'light' ? '☀ Light' : '☾ Dark'}
              {mode === option ? ' ✓' : ''}
            </Text>
          </Pressable>
        ))}
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 2,
      borderRadius: radii.lg,
      padding: spacing.lg,
      marginTop: spacing.xl,
    },
    title: {...type.heading, color: colors.text},
    description: {
      ...type.caption,
      color: colors.textSecondary,
      marginVertical: spacing.sm,
    },
    row: {flexDirection: 'row', gap: spacing.md},
    option: {
      flex: 1,
      minHeight: 48,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.border,
      borderRadius: radii.md,
      backgroundColor: colors.backgroundAlt,
    },
    selected: {backgroundColor: colors.blueSoft, borderColor: colors.blue},
    label: {...type.body, color: colors.textSecondary},
    selectedLabel: {color: colors.blueEdge, fontWeight: '800'},
    error: {...type.caption, color: colors.redEdge, marginTop: spacing.sm},
  });
