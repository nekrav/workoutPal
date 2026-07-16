import React from 'react';
import {StyleSheet, Text, View, type ViewStyle} from 'react-native';

import type {MuscleActivityCounts, MuscleGroup} from '../models';
import {colors, radii, spacing} from '../theme';

const BODY_WIDTH = 136;
const BODY_HEIGHT = 274;

type ZoneProps = {
  group: MuscleGroup;
  counts: MuscleActivityCounts;
  style: ViewStyle;
  label: string;
};

function zoneColor(count: number): {fill: string; edge: string; text: string} {
  if (count >= 8) {
    return {fill: colors.red, edge: colors.redEdge, text: colors.white};
  }
  if (count >= 4) {
    return {fill: colors.gold, edge: colors.goldEdge, text: colors.text};
  }
  if (count > 0) {
    return {fill: colors.blue, edge: colors.blueEdge, text: colors.white};
  }
  return {
    fill: colors.backgroundAlt,
    edge: colors.border,
    text: colors.textMuted,
  };
}

function BodyZone({group, counts, style, label}: ZoneProps): JSX.Element {
  const count = counts[group] ?? 0;
  const tone = zoneColor(count);
  return (
    <View
      accessibilityLabel={`${label}: ${count} completed sessions`}
      style={[
        styles.zone,
        style,
        {backgroundColor: tone.fill, borderColor: tone.edge},
      ]}>
      <Text style={[styles.zoneCount, {color: tone.text}]}>{count}</Text>
    </View>
  );
}

function Silhouette({
  side,
  counts,
}: {
  side: 'front' | 'back';
  counts: MuscleActivityCounts;
}): JSX.Element {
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
              style={styles.frontShoulders}
            />
            <BodyZone
              group="chest"
              label="Chest"
              counts={counts}
              style={styles.frontChest}
            />
            <BodyZone
              group="biceps"
              label="Biceps"
              counts={counts}
              style={styles.frontBicepsLeft}
            />
            <BodyZone
              group="biceps"
              label="Biceps"
              counts={counts}
              style={styles.frontBicepsRight}
            />
            <BodyZone
              group="core"
              label="Abs and core"
              counts={counts}
              style={styles.frontCore}
            />
            <BodyZone
              group="hip_flexors"
              label="Hips"
              counts={counts}
              style={styles.frontHips}
            />
            <BodyZone
              group="quadriceps"
              label="Quadriceps"
              counts={counts}
              style={styles.frontQuadLeft}
            />
            <BodyZone
              group="quadriceps"
              label="Quadriceps"
              counts={counts}
              style={styles.frontQuadRight}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              style={styles.frontCalfLeft}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              style={styles.frontCalfRight}
            />
          </>
        ) : (
          <>
            <BodyZone
              group="back"
              label="Back"
              counts={counts}
              style={styles.backUpper}
            />
            <BodyZone
              group="triceps"
              label="Triceps"
              counts={counts}
              style={styles.backTricepsLeft}
            />
            <BodyZone
              group="triceps"
              label="Triceps"
              counts={counts}
              style={styles.backTricepsRight}
            />
            <BodyZone
              group="forearms"
              label="Forearms"
              counts={counts}
              style={styles.backForearmLeft}
            />
            <BodyZone
              group="forearms"
              label="Forearms"
              counts={counts}
              style={styles.backForearmRight}
            />
            <BodyZone
              group="glutes"
              label="Glutes"
              counts={counts}
              style={styles.backGlutes}
            />
            <BodyZone
              group="hamstrings"
              label="Hamstrings"
              counts={counts}
              style={styles.backHamLeft}
            />
            <BodyZone
              group="hamstrings"
              label="Hamstrings"
              counts={counts}
              style={styles.backHamRight}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
              style={styles.backCalfLeft}
            />
            <BodyZone
              group="calves"
              label="Calves"
              counts={counts}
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

export function MuscleBodyMap({
  counts,
}: {
  counts: MuscleActivityCounts;
}): JSX.Element {
  return (
    <View style={styles.outerShell}>
      <View style={styles.card}>
        <View style={styles.headingRow}>
          <View>
            <Text style={styles.eyebrow}>YOUR TRAINING FOOTPRINT</Text>
            <Text style={styles.title}>Muscle map</Text>
          </View>
          <View style={styles.sessionBadge}>
            <Text style={styles.sessionBadgeValue}>{counts.full_body}</Text>
            <Text style={styles.sessionBadgeLabel}>full body</Text>
          </View>
        </View>
        <Text style={styles.subtitle}>
          Every number is a completed session that worked that area.
        </Text>
        <View style={styles.figuresRow}>
          <Silhouette side="front" counts={counts} />
          <Silhouette side="back" counts={counts} />
        </View>
        <View style={styles.legend}>
          {legendGroups.map(item => (
            <View key={item.group} style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  {backgroundColor: zoneColor(counts[item.group]).fill},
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
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerShell: {
    backgroundColor: '#EEF9E7',
    borderColor: colors.primarySoft,
    borderRadius: 28,
    borderWidth: 2,
    padding: 5,
  },
  card: {
    backgroundColor: colors.white,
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
    backgroundColor: '#EDEDED',
    borderColor: '#D2D2D2',
    borderRadius: 24,
    borderWidth: 2,
    height: 39,
    left: 49,
    position: 'absolute',
    top: 0,
    width: 39,
  },
  neck: {
    backgroundColor: '#E4E4E4',
    height: 14,
    left: 60,
    position: 'absolute',
    top: 36,
    width: 17,
  },
  shoulderFrame: {
    backgroundColor: '#E8E8E8',
    borderRadius: 24,
    height: 32,
    left: 29,
    position: 'absolute',
    top: 45,
    width: 79,
  },
  torso: {
    backgroundColor: '#E8E8E8',
    borderRadius: 22,
    height: 103,
    left: 39,
    position: 'absolute',
    top: 50,
    width: 59,
  },
  hips: {
    backgroundColor: '#E0E0E0',
    borderRadius: 16,
    height: 31,
    left: 40,
    position: 'absolute',
    top: 140,
    width: 57,
  },
  arm: {
    backgroundColor: '#E4E4E4',
    borderRadius: 15,
    height: 111,
    position: 'absolute',
    top: 55,
    width: 21,
  },
  armLeft: {left: 18, transform: [{rotate: '6deg'}]},
  armRight: {right: 18, transform: [{rotate: '-6deg'}]},
  leg: {
    backgroundColor: '#E4E4E4',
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
  frontShoulders: {borderRadius: 10, height: 18, left: 31, top: 49, width: 75},
  frontChest: {borderRadius: 12, height: 31, left: 44, top: 64, width: 49},
  frontCore: {borderRadius: 10, height: 44, left: 49, top: 97, width: 39},
  frontHips: {borderRadius: 10, height: 20, left: 45, top: 143, width: 47},
  frontBicepsLeft: {borderRadius: 9, height: 35, left: 18, top: 69, width: 18},
  frontBicepsRight: {
    borderRadius: 9,
    height: 35,
    right: 18,
    top: 69,
    width: 18,
  },
  frontQuadLeft: {borderRadius: 12, height: 51, left: 41, top: 169, width: 22},
  frontQuadRight: {
    borderRadius: 12,
    height: 51,
    right: 41,
    top: 169,
    width: 22,
  },
  frontCalfLeft: {borderRadius: 10, height: 39, left: 42, top: 226, width: 20},
  frontCalfRight: {
    borderRadius: 10,
    height: 39,
    right: 42,
    top: 226,
    width: 20,
  },
  backUpper: {borderRadius: 14, height: 75, left: 43, top: 59, width: 51},
  backGlutes: {borderRadius: 12, height: 27, left: 43, top: 141, width: 51},
  backTricepsLeft: {borderRadius: 9, height: 35, left: 18, top: 69, width: 18},
  backTricepsRight: {
    borderRadius: 9,
    height: 35,
    right: 18,
    top: 69,
    width: 18,
  },
  backForearmLeft: {borderRadius: 8, height: 42, left: 16, top: 111, width: 17},
  backForearmRight: {
    borderRadius: 8,
    height: 42,
    right: 16,
    top: 111,
    width: 17,
  },
  backHamLeft: {borderRadius: 12, height: 51, left: 41, top: 169, width: 22},
  backHamRight: {borderRadius: 12, height: 51, right: 41, top: 169, width: 22},
  backCalfLeft: {borderRadius: 10, height: 39, left: 42, top: 226, width: 20},
  backCalfRight: {borderRadius: 10, height: 39, right: 42, top: 226, width: 20},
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
