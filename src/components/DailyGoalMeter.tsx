import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useTheme, useThemedStyles, type ThemeColors, radii} from '../theme';

type DailyGoalMeterProps = {completed: number; goal: number};

/** Each extra goal fills a new colour layer without emptying earned progress. */
export function DailyGoalMeter({
  completed,
  goal,
}: DailyGoalMeterProps): JSX.Element {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const count = Number.isFinite(completed)
    ? Math.max(0, Math.floor(completed))
    : 0;
  const target = Number.isFinite(goal) ? Math.max(1, Math.floor(goal)) : 1;
  const multiple = Math.floor(count / target);
  const tier = Math.min(4, multiple);
  const palette = [
    colors.border,
    colors.primary,
    '#168EEA',
    '#A15CF4',
    '#F5B82E',
  ];
  const nextTier = Math.min(4, tier + 1);
  const fraction = tier >= 4 ? 0 : (count % target) / target;
  const glow = Math.max(0, tier - 1);
  const shadowOpacity = glow ? 0.35 + glow * 0.12 : 0;
  const milestone = multiple >= 2 ? `${multiple}× daily goal` : 'Goal complete';

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Daily goal</Text>
        <Text style={styles.count}>
          {count} / {target} breaks
        </Text>
      </View>
      <View style={styles.barSpace}>
        {/* A translucent halo also renders on Android, where coloured shadows vary.
            Steady glow avoids flashing and respects reduced-motion users. */}
        {glow > 0 ? (
          <View
            pointerEvents="none"
            style={[
              styles.halo,
              {
                backgroundColor: palette[tier],
                opacity: 0.1 + glow * 0.04,
                top: -glow * 2,
                bottom: -glow * 2,
                left: -glow * 2,
                right: -glow * 2,
              },
            ]}
          />
        ) : null}
        <View
          testID="daily-goal-bar"
          accessibilityRole="progressbar"
          accessibilityLabel="Daily goal"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.min(100, Math.round((count / target) * 100)),
            text: `${count} of ${target} breaks${
              multiple >= 2 ? `, ${milestone}` : ''
            }`,
          }}
          style={[
            styles.bar,
            {
              backgroundColor: palette[tier],
              shadowColor: palette[tier],
              shadowOpacity,
              shadowRadius: glow * 4,
              shadowOffset: {width: 0, height: 0},
            },
          ]}>
          <View
            testID="daily-goal-layer"
            style={[
              styles.layer,
              {backgroundColor: palette[nextTier], width: `${fraction * 100}%`},
            ]}
          />
          {count > 0 ? (
            <View
              pointerEvents="none"
              style={[
                styles.shine,
                {width: `${tier > 0 ? 100 : fraction * 100}%`},
              ]}
            />
          ) : null}
        </View>
      </View>
      {multiple >= 1 ? (
        <Text style={styles.goalMetText}>
          {multiple >= 2
            ? `${milestone} — extra movement earned! ✨`
            : 'Goal complete — you moved today! 🎉'}
        </Text>
      ) : null}
      {tier > 0 && tier < 4 && fraction > 0 ? (
        <Text style={styles.nextText}>
          {count} / {target * (tier + 1)} breaks toward {tier + 1}×
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {width: '100%'},
    headerRow: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 10,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    count: {color: colors.text, fontSize: 14, fontWeight: '800'},
    barSpace: {marginVertical: 6},
    halo: {position: 'absolute', borderRadius: radii.pill},
    bar: {height: 18, borderRadius: radii.pill},
    layer: {height: '100%', borderRadius: radii.pill},
    shine: {
      position: 'absolute',
      top: 3,
      height: 4,
      borderRadius: radii.pill,
      backgroundColor: 'rgba(255,255,255,0.3)',
    },
    goalMetText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '700',
      marginTop: 8,
    },
    nextText: {color: colors.textSecondary, fontSize: 12, marginTop: 4},
  });
