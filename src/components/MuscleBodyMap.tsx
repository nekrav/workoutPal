import React, {createContext, useContext} from 'react';
import {Pressable, StyleSheet, Text, View, type ViewStyle} from 'react-native';

import type {MuscleActivityCounts, MuscleGroup} from '../models';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
} from '../theme';

const MuscleSelection = createContext<
  ((group: MuscleGroup) => void) | undefined
>(undefined);
const BODY_WIDTH = 136;
const BODY_HEIGHT = 274;

type ZoneProps = {
  group: MuscleGroup;
  counts: MuscleActivityCounts;
  plannedCounts?: MuscleActivityCounts;
  style: ViewStyle;
  label: string;
};

function zoneColor(
  count: number,
  colors: ThemeColors,
): {fill: string; edge: string; text: string} {
  if (count >= 8) {
    return {fill: colors.red, edge: colors.redEdge, text: colors.onAccent};
  }
  if (count >= 4) {
    return {fill: colors.gold, edge: colors.goldEdge, text: colors.onGold};
  }
  if (count > 0) {
    return {fill: colors.blue, edge: colors.blueEdge, text: colors.onAccent};
  }
  return {
    fill: colors.backgroundAlt,
    edge: colors.border,
    text: colors.textMuted,
  };
}

function BodyZone({
  group,
  counts,
  plannedCounts,
  style,
  label,
}: ZoneProps): JSX.Element {
  const onSelect = useContext(MuscleSelection);
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  const count = counts[group] ?? 0;
  const status =
    count > 0
      ? 'worked'
      : (plannedCounts?.[group] ?? 0) > 0
      ? 'planned'
      : 'unworked';
  const tone = zoneColor(
    plannedCounts
      ? status === 'worked'
        ? 1
        : status === 'planned'
        ? 4
        : 0
      : count,
    colors,
  );
  const marker = status === 'worked' ? '✓' : status === 'planned' ? '◇' : '—';
  return (
    <Pressable
      onLongPress={onSelect ? () => onSelect(group) : undefined}
      onPress={onSelect ? () => onSelect(group) : undefined}
      delayLongPress={450}
      accessibilityRole={onSelect ? 'button' : undefined}
      accessibilityHint={
        onSelect ? 'Opens exercises and weekly focus options' : undefined
      }
      accessible
      accessibilityLabel={
        plannedCounts
          ? `${label}: ${status} today`
          : `${label}: ${count} completed sessions`
      }
      style={[
        styles.zone,
        style,
        {backgroundColor: tone.fill, borderColor: tone.edge},
      ]}>
      <Text style={[styles.zoneCount, {color: tone.text}]}>
        {plannedCounts ? marker : count}
      </Text>
    </Pressable>
  );
}

function Silhouette({
  side,
  counts,
  plannedCounts,
}: {
  side: 'front' | 'back';
  counts: MuscleActivityCounts;
  plannedCounts?: MuscleActivityCounts;
}): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const front = side === 'front';
  return (
    <View style={styles.figureColumn}>
      <Text style={styles.figureLabel}>{front ? 'FRONT' : 'BACK'}</Text>
      <View style={styles.figure}>
        <View style={styles.head} />
        <View style={styles.neck} />
        <View style={styles.shoulderFrame} />
        <View style={styles.torso} />
        <View style={[styles.arm, styles.armLeft]} />
        <View style={[styles.arm, styles.armRight]} />
        <View style={styles.hips} />
        <View style={[styles.leg, styles.legLeft]} />
        <View style={[styles.leg, styles.legRight]} />

        {front ? (
          <>
            <BodyZone
              group="shoulders"
              label="Shoulders"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontShoulders}
            />
            <BodyZone
              group="chest"
              label="Chest"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontChest}
            />
            <BodyZone
              group="biceps"
              label="Biceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontBicepsLeft}
            />
            <BodyZone
              group="biceps"
              label="Biceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontBicepsRight}
            />
            <BodyZone
              group="core"
              label="Abs and core"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontCore}
            />
            <BodyZone
              group="hip_flexors"
              label="Hips"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontHips}
            />
            <BodyZone
              group="quadriceps"
              label="Quadriceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontQuadLeft}
            />
            <BodyZone
              group="quadriceps"
              label="Quadriceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontQuadRight}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontCalfLeft}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.frontCalfRight}
            />
          </>
        ) : (
          <>
            <BodyZone
              group="back"
              label="Back"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backUpper}
            />
            <BodyZone
              group="triceps"
              label="Triceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backTricepsLeft}
            />
            <BodyZone
              group="triceps"
              label="Triceps"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backTricepsRight}
            />
            <BodyZone
              group="forearms"
              label="Forearms"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backForearmLeft}
            />
            <BodyZone
              group="forearms"
              label="Forearms"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backForearmRight}
            />
            <BodyZone
              group="glutes"
              label="Glutes"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backGlutes}
            />
            <BodyZone
              group="hamstrings"
              label="Hamstrings"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backHamLeft}
            />
            <BodyZone
              group="hamstrings"
              label="Hamstrings"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backHamRight}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backCalfLeft}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              plannedCounts={plannedCounts}
              style={styles.backCalfRight}
            />
          </>
        )}
      </View>
    </View>
  );
}

const legendGroups: Array<{group: MuscleGroup; label: string}> = [
  {group: 'chest', label: 'Chest'},
  {group: 'back', label: 'Back'},
  {group: 'shoulders', label: 'Shoulders'},
  {group: 'biceps', label: 'Biceps'},
  {group: 'triceps', label: 'Triceps'},
  {group: 'core', label: 'Abs & core'},
  {group: 'hip_flexors', label: 'Hips'},
  {group: 'glutes', label: 'Glutes'},
  {group: 'quadriceps', label: 'Quads'},
  {group: 'hamstrings', label: 'Hamstrings'},
  {group: 'calves', label: 'Calves'},
];

const todayGroups: Array<{group: MuscleGroup; label: string}> = [
  ...legendGroups,
  {group: 'forearms', label: 'Forearms'},
  {group: 'adductors', label: 'Adductors'},
  {group: 'abductors', label: 'Abductors'},
  {group: 'mobility', label: 'Mobility'},
  {group: 'cardio', label: 'Cardio'},
];

export function MuscleBodyMap({
  counts,
  plannedCounts,
  onSelectMuscle,
  onOpenWeeklyFocus,
  weeklyFocusLabel,
}: {
  counts: MuscleActivityCounts;
  plannedCounts?: MuscleActivityCounts;
  onSelectMuscle?: (group: MuscleGroup) => void;
  onOpenWeeklyFocus?: () => void;
  weeklyFocusLabel?: string;
}): JSX.Element {
  const {colors} = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <MuscleSelection.Provider value={onSelectMuscle}>
      <View style={styles.outerShell}>
        <View style={styles.card}>
          <View style={styles.headingRow}>
            <View>
              <Text style={styles.eyebrow}>YOUR TRAINING FOOTPRINT</Text>
              <Text style={styles.title}>
                {plannedCounts ? 'Today’s muscle map' : 'Muscle map'}
              </Text>
            </View>
            {!plannedCounts ? (
              <View style={styles.sessionBadge}>
                <Text style={styles.sessionBadgeValue}>{counts.full_body}</Text>
                <Text style={styles.sessionBadgeLabel}>full body</Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.subtitle}>
            {plannedCounts
              ? 'Completed sessions and enabled workout plans for today. Planned does not mean completed; unworked means neither worked nor planned.'
              : 'Every number is a completed session that worked that area.'}
          </Text>
          {onOpenWeeklyFocus ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage weekly muscle focus"
              onPress={onOpenWeeklyFocus}
              style={styles.focusButton}>
              <Text style={styles.focusText}>Weekly focus +</Text>
              <Text style={styles.subtitle}>
                {weeklyFocusLabel || 'Choose body parts to work on this week'}
              </Text>
            </Pressable>
          ) : null}
          {onSelectMuscle ? (
            <Text style={styles.subtitle}>
              Hold a body part to add exercises or set a weekly focus.
            </Text>
          ) : null}
          <View style={styles.figuresRow}>
            <Silhouette
              side="front"
              counts={counts}
              plannedCounts={plannedCounts}
            />
            <Silhouette
              side="back"
              counts={counts}
              plannedCounts={plannedCounts}
            />
          </View>
          {plannedCounts ? (
            <View style={styles.statusGroups}>
              <Text style={styles.subtitle}>
                ✓ Worked · ◇ Planned · — Unworked
              </Text>
              {(['worked', 'planned', 'unworked'] as const).map(status => {
                const groups = todayGroups.filter(item => {
                  const actual =
                    counts[item.group] > 0
                      ? 'worked'
                      : plannedCounts[item.group] > 0
                      ? 'planned'
                      : 'unworked';
                  return actual === status;
                });
                const heading =
                  status === 'worked'
                    ? '✓ Worked today'
                    : status === 'planned'
                    ? '◇ Planned today'
                    : '— Unworked';
                return (
                  <Text key={status} style={styles.statusText}>{`${heading}: ${
                    groups.map(item => item.label).join(', ') || 'None'
                  }`}</Text>
                );
              })}
              <Text style={styles.subtitle}>
                Based on saved exercise targets. Random reminders are not a
                muscle plan.
              </Text>
            </View>
          ) : (
            <View style={styles.legend}>
              {legendGroups.map(item => (
                <View key={item.group} style={styles.legendItem}>
                  <View
                    style={[
                      styles.legendDot,
                      {
                        backgroundColor: zoneColor(counts[item.group], colors)
                          .fill,
                      },
                    ]}
                  />
                  <Text style={styles.legendLabel}>{item.label}</Text>
                  <Text style={styles.legendCount}>
                    {`${counts[item.group]} ${
                      counts[item.group] === 1 ? 'session' : 'sessions'
                    }`}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </MuscleSelection.Provider>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    focusButton: {paddingVertical: spacing.md},
    focusText: {color: colors.blueEdge, fontSize: 15, fontWeight: '800'},
    statusGroups: {gap: spacing.sm, marginTop: spacing.md},
    statusText: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 21,
      fontWeight: '700',
    },
    outerShell: {
      backgroundColor: colors.mapShell,
      borderColor: colors.primarySoft,
      borderRadius: 28,
      borderWidth: 2,
      padding: 5,
    },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 22,
      borderWidth: 2,
      padding: spacing.lg,
    },
    headingRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    eyebrow: {
      color: colors.primaryEdge,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.4,
      marginBottom: 4,
    },
    title: {color: colors.text, fontSize: 25, fontWeight: '900'},
    subtitle: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 20,
      marginTop: spacing.xs,
    },
    sessionBadge: {
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
      borderRadius: radii.lg,
      borderWidth: 2,
      minWidth: 60,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    sessionBadgeValue: {
      color: colors.primaryEdge,
      fontSize: 18,
      fontWeight: '900',
    },
    sessionBadgeLabel: {
      color: colors.primaryEdge,
      fontSize: 9,
      fontWeight: '800',
    },
    figuresRow: {
      flexWrap: 'wrap',
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: spacing.lg,
    },
    figureColumn: {alignItems: 'center'},
    figureLabel: {
      color: colors.textMuted,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.4,
      marginBottom: 6,
    },
    figure: {height: BODY_HEIGHT, position: 'relative', width: BODY_WIDTH},
    head: {
      backgroundColor: colors.bodyFill,
      borderColor: colors.bodyEdge,
      borderRadius: 24,
      borderWidth: 2,
      height: 39,
      left: 49,
      position: 'absolute',
      top: 0,
      width: 39,
    },
    neck: {
      backgroundColor: colors.bodyFill,
      height: 14,
      left: 60,
      position: 'absolute',
      top: 36,
      width: 17,
    },
    shoulderFrame: {
      backgroundColor: colors.bodyFill,
      borderRadius: 24,
      height: 32,
      left: 29,
      position: 'absolute',
      top: 45,
      width: 79,
    },
    torso: {
      backgroundColor: colors.bodyFill,
      borderRadius: 22,
      height: 103,
      left: 39,
      position: 'absolute',
      top: 50,
      width: 59,
    },
    hips: {
      backgroundColor: colors.bodyFill,
      borderRadius: 16,
      height: 31,
      left: 40,
      position: 'absolute',
      top: 140,
      width: 57,
    },
    arm: {
      backgroundColor: colors.bodyFill,
      borderRadius: 15,
      height: 111,
      position: 'absolute',
      top: 55,
      width: 21,
    },
    armLeft: {left: 18, transform: [{rotate: '6deg'}]},
    armRight: {right: 18, transform: [{rotate: '-6deg'}]},
    leg: {
      backgroundColor: colors.bodyFill,
      borderRadius: 17,
      height: 113,
      position: 'absolute',
      top: 160,
      width: 27,
    },
    legLeft: {left: 39, transform: [{rotate: '2deg'}]},
    legRight: {right: 39, transform: [{rotate: '-2deg'}]},
    zone: {
      alignItems: 'center',
      borderWidth: 1.5,
      justifyContent: 'center',
      position: 'absolute',
    },
    zoneCount: {fontSize: 10, fontWeight: '900'},
    frontShoulders: {
      borderRadius: 10,
      height: 18,
      left: 31,
      top: 49,
      width: 75,
    },
    frontChest: {borderRadius: 12, height: 31, left: 44, top: 64, width: 49},
    frontCore: {borderRadius: 10, height: 44, left: 49, top: 97, width: 39},
    frontHips: {borderRadius: 10, height: 20, left: 45, top: 143, width: 47},
    frontBicepsLeft: {
      borderRadius: 9,
      height: 35,
      left: 18,
      top: 69,
      width: 18,
    },
    frontBicepsRight: {
      borderRadius: 9,
      height: 35,
      right: 18,
      top: 69,
      width: 18,
    },
    frontQuadLeft: {
      borderRadius: 12,
      height: 51,
      left: 41,
      top: 169,
      width: 22,
    },
    frontQuadRight: {
      borderRadius: 12,
      height: 51,
      right: 41,
      top: 169,
      width: 22,
    },
    frontCalfLeft: {
      borderRadius: 10,
      height: 39,
      left: 42,
      top: 226,
      width: 20,
    },
    frontCalfRight: {
      borderRadius: 10,
      height: 39,
      right: 42,
      top: 226,
      width: 20,
    },
    backUpper: {borderRadius: 14, height: 75, left: 43, top: 59, width: 51},
    backGlutes: {borderRadius: 12, height: 27, left: 43, top: 141, width: 51},
    backTricepsLeft: {
      borderRadius: 9,
      height: 35,
      left: 18,
      top: 69,
      width: 18,
    },
    backTricepsRight: {
      borderRadius: 9,
      height: 35,
      right: 18,
      top: 69,
      width: 18,
    },
    backForearmLeft: {
      borderRadius: 8,
      height: 42,
      left: 16,
      top: 111,
      width: 17,
    },
    backForearmRight: {
      borderRadius: 8,
      height: 42,
      right: 16,
      top: 111,
      width: 17,
    },
    backHamLeft: {borderRadius: 12, height: 51, left: 41, top: 169, width: 22},
    backHamRight: {
      borderRadius: 12,
      height: 51,
      right: 41,
      top: 169,
      width: 22,
    },
    backCalfLeft: {borderRadius: 10, height: 39, left: 42, top: 226, width: 20},
    backCalfRight: {
      borderRadius: 10,
      height: 39,
      right: 42,
      top: 226,
      width: 20,
    },
    legend: {
      borderTopColor: colors.border,
      borderTopWidth: 2,
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginTop: spacing.lg,
      paddingTop: spacing.md,
    },
    legendItem: {
      alignItems: 'center',
      backgroundColor: colors.backgroundAlt,
      borderRadius: radii.pill,
      flexDirection: 'row',
      minWidth: '47%',
      paddingHorizontal: 9,
      paddingVertical: 7,
    },
    legendDot: {borderRadius: 5, height: 9, marginRight: 6, width: 9},
    legendLabel: {color: colors.text, flex: 1, fontSize: 11, fontWeight: '800'},
    legendCount: {color: colors.textSecondary, fontSize: 10, fontWeight: '700'},
  });
