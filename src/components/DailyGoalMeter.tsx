import React from 'react';
import {StyleSheet, Text, View} from 'react-native';

import {colors, radii} from '../theme';

type DailyGoalMeterProps = {
  completed: number;
  goal: number;
};

/** Segmented daily-goal meter: one chunky segment per planned break. */
export function DailyGoalMeter({
  completed,
  goal,
}: DailyGoalMeterProps): JSX.Element {
  const segments = Array.from({length: Math.max(1, goal)}, (_, index) => index);
  const goalMet = completed >= goal;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Daily goal</Text>
        <Text style={[styles.count, goalMet && styles.countMet]}>
          {Math.min(completed, goal)}/{goal} breaks
        </Text>
      </View>
      <View style={styles.segmentRow}>
        {segments.map(index => (
          <View
            key={index}
            style={[
              styles.segment,
              index < completed && styles.segmentFilled,
              index === 0 && styles.segmentFirst,
              index === segments.length - 1 && styles.segmentLast,
            ]}
          />
        ))}
      </View>
      {goalMet ? (
        <Text style={styles.goalMetText}>
          Goal complete — you moved today! 🎉
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  count: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '800',
  },
  countMet: {
    color: colors.primaryEdge,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 6,
  },
  segment: {
    backgroundColor: colors.border,
    borderRadius: 6,
    flex: 1,
    height: 14,
  },
  segmentFilled: {
    backgroundColor: colors.primary,
  },
  segmentFirst: {
    borderBottomLeftRadius: radii.pill,
    borderTopLeftRadius: radii.pill,
  },
  segmentLast: {
    borderBottomRightRadius: radii.pill,
    borderTopRightRadius: radii.pill,
  },
  goalMetText: {
    color: colors.primaryEdge,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 8,
  },
});
