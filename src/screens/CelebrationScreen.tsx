import React, {useEffect, useRef, useState} from 'react';
import {Animated, Pressable, StyleSheet, Text, View} from 'react-native';

import {Button} from '../components/Button';
import {Confetti} from '../components/Confetti';
import {DailyGoalMeter} from '../components/DailyGoalMeter';
import {colors, spacing, type} from '../theme';
import type {RecoveryEnergyLevel, RecoveryPainLevel} from '../models';

type CelebrationScreenProps = {
  exerciseName: string;
  xp: number;
  bonus: boolean;
  score: number;
  streak: number;
  todayCompleted: number;
  dailyGoal: number;
  onContinue: () => void;
  onRecoveryCheckIn?: (input: {
    painLevel: RecoveryPainLevel;
    energyLevel: RecoveryEnergyLevel;
  }) => Promise<void>;
  /**
   * Opt-in rewarded-ad hook: watch an ad to double this session's XP. When
   * omitted, no offer is shown (ad-free user, or no ad loaded). Resolves to the
   * new XP total to display, or null if the reward wasn't earned.
   */
  onDoubleXp?: () => Promise<number | null>;
};

/** Post-session reward screen: confetti, points, XP, streak — then CONTINUE. */
export function CelebrationScreen({
  exerciseName,
  xp,
  bonus,
  score,
  streak,
  todayCompleted,
  dailyGoal,
  onContinue,
  onRecoveryCheckIn,
  onDoubleXp,
}: CelebrationScreenProps): JSX.Element {
  const badgeScale = useRef(new Animated.Value(0)).current;
  const [displayedXp, setDisplayedXp] = useState(xp);
  const [doubled, setDoubled] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [painLevel, setPainLevel] = useState<RecoveryPainLevel>('none');
  const [energyLevel, setEnergyLevel] = useState<RecoveryEnergyLevel>('same');
  const [checkInSaved, setCheckInSaved] = useState(false);

  useEffect(() => {
    Animated.spring(badgeScale, {
      toValue: 1,
      friction: 4,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, [badgeScale]);

  async function claimDoubleXp() {
    if (!onDoubleXp || claiming || doubled) {
      return;
    }

    setClaiming(true);
    try {
      const newXp = await onDoubleXp();
      if (newXp != null) {
        setDisplayedXp(newXp);
        setDoubled(true);
      }
    } finally {
      setClaiming(false);
    }
  }

  const showDoubleOffer = !!onDoubleXp && !doubled;

  async function saveCheckIn() {
    if (!onRecoveryCheckIn || checkInSaved) {
      return;
    }
    await onRecoveryCheckIn({painLevel, energyLevel});
    setCheckInSaved(true);
  }

  return (
    <View style={styles.container}>
      <Confetti />

      <View style={styles.body}>
        <Animated.View
          style={[styles.checkBadge, {transform: [{scale: badgeScale}]}]}>
          <Text style={styles.checkMark}>✓</Text>
        </Animated.View>

        <Text style={styles.title}>Break complete!</Text>
        <Text style={styles.subtitle}>{exerciseName} — logged.</Text>

        <View style={styles.pointsPill}>
          <Text style={styles.pointsValue}>+{score}</Text>
          <Text style={styles.pointsLabel}>points</Text>
        </View>

        <View style={styles.rewardRow}>
          <View style={[styles.rewardCard, styles.rewardCardGold]}>
            <Text style={styles.rewardLabel}>
              {doubled ? 'XP doubled!' : bonus ? 'Bonus XP!' : 'XP earned'}
            </Text>
            <Text style={styles.rewardValueGold}>+{displayedXp}</Text>
            {doubled ? (
              <Text style={styles.bonusHint}>Nice — doubled it! 🎬</Text>
            ) : bonus ? (
              <Text style={styles.bonusHint}>Lucky break — doubled! 🍀</Text>
            ) : null}
          </View>
          <View style={[styles.rewardCard, styles.rewardCardRed]}>
            <Text style={styles.rewardLabel}>Streak</Text>
            <Text style={styles.rewardValueRed}>🔥 {streak}</Text>
            <Text style={styles.bonusHint}>
              {streak <= 1 ? 'A new streak begins' : 'day streak alive'}
            </Text>
          </View>
        </View>

        <View style={styles.goalCard}>
          <DailyGoalMeter completed={todayCompleted} goal={dailyGoal} />
        </View>

        {onRecoveryCheckIn ? (
          <View style={styles.checkInCard}>
            <Text style={styles.checkInTitle}>Recovery check-in</Text>
            <Text style={styles.checkInPrompt}>Any pain after this move?</Text>
            <View style={styles.choiceRow}>
              {(
                [
                  ['none', 'No pain'],
                  ['mild', 'Mild'],
                  ['pain', 'Pain'],
                ] as Array<[RecoveryPainLevel, string]>
              ).map(([value, label]) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`Pain level ${label}`}
                  accessibilityState={{selected: painLevel === value}}
                  onPress={() => setPainLevel(value)}
                  style={[
                    styles.choicePill,
                    painLevel === value && styles.choicePillSelected,
                  ]}>
                  <Text
                    style={[
                      styles.choiceText,
                      painLevel === value && styles.choiceTextSelected,
                    ]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={styles.checkInPrompt}>Energy now?</Text>
            <View style={styles.choiceRow}>
              {(
                [
                  ['better', 'Better'],
                  ['same', 'Same'],
                  ['tired', 'Tired'],
                ] as Array<[RecoveryEnergyLevel, string]>
              ).map(([value, label]) => (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`Energy level ${label}`}
                  accessibilityState={{selected: energyLevel === value}}
                  onPress={() => setEnergyLevel(value)}
                  style={[
                    styles.choicePill,
                    energyLevel === value && styles.choicePillSelected,
                  ]}>
                  <Text
                    style={[
                      styles.choiceText,
                      energyLevel === value && styles.choiceTextSelected,
                    ]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button
              label={checkInSaved ? 'Saved' : 'Save recovery'}
              accessibilityLabel="Save recovery check-in"
              disabled={checkInSaved}
              onPress={saveCheckIn}
              style={styles.checkInButton}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        {showDoubleOffer ? (
          <Button
            label={claiming ? 'Loading ad…' : '🎬 Double XP — watch an ad'}
            variant="gold"
            accessibilityLabel="Double your XP by watching an ad"
            disabled={claiming}
            onPress={claimDoubleXp}
            style={styles.doubleButton}
          />
        ) : null}
        <Button
          label="Continue"
          accessibilityLabel="Continue to home"
          onPress={onContinue}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  body: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  checkBadge: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.primaryEdge,
    borderRadius: 999,
    borderWidth: 4,
    height: 104,
    justifyContent: 'center',
    marginBottom: spacing.xl,
    width: 104,
  },
  checkMark: {
    color: colors.white,
    fontSize: 56,
    fontWeight: '900',
  },
  title: {
    ...type.hero,
    color: colors.text,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  subtitle: {
    ...type.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  pointsPill: {
    alignItems: 'center',
    backgroundColor: colors.purpleSoft,
    borderColor: colors.purple,
    borderRadius: 999,
    borderWidth: 2,
    flexDirection: 'row',
    gap: 6,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  pointsValue: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
  },
  pointsLabel: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  rewardRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
    width: '100%',
  },
  rewardCard: {
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 2,
    flex: 1,
    padding: spacing.lg,
  },
  rewardCardGold: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.gold,
  },
  rewardCardRed: {
    backgroundColor: colors.redSoft,
    borderColor: colors.red,
  },
  rewardLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
  },
  rewardValueGold: {
    color: colors.goldEdge,
    fontSize: 30,
    fontWeight: '900',
  },
  rewardValueRed: {
    color: colors.redEdge,
    fontSize: 30,
    fontWeight: '900',
  },
  bonusHint: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  goalCard: {
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 2,
    padding: spacing.lg,
    width: '100%',
  },
  checkInCard: {
    backgroundColor: colors.backgroundAlt,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 2,
    marginTop: spacing.md,
    padding: spacing.md,
    width: '100%',
  },
  checkInTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    marginBottom: spacing.xs,
  },
  checkInPrompt: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
    marginTop: spacing.sm,
  },
  choiceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  choicePill: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  choicePillSelected: {
    backgroundColor: colors.blueSoft,
    borderColor: colors.blue,
  },
  choiceText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  choiceTextSelected: {
    color: colors.blueEdge,
  },
  checkInButton: {
    marginTop: spacing.md,
  },
  footer: {
    padding: spacing.lg,
  },
  doubleButton: {
    marginBottom: spacing.md,
  },
});
