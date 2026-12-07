import React, {useEffect, useRef, useState} from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import {Button} from '../components/Button';
import {Confetti} from '../components/Confetti';
import {DailyGoalMeter} from '../components/DailyGoalMeter';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  spacing,
  type,
} from '../theme';
import type {RecoveryEnergyLevel, RecoveryPainLevel} from '../models';

type CelebrationScreenProps = {
  exerciseName: string;
  xp: number;
  bonus: boolean;
  score: number;
  streak: number;
  todayCompleted: number;
  dailyGoal: number;
  onContinue: () => void | Promise<void>;
  onRecoveryCheckIn?: (input: {
    quantity?: number | null;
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
  const styles = useThemedStyles(createStyles);
  const {mode} = useTheme();
  const badgeScale = useRef(new Animated.Value(0)).current;
  const [displayedXp, setDisplayedXp] = useState(xp);
  const [doubled, setDoubled] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [painLevel, setPainLevel] = useState<RecoveryPainLevel>('none');
  const [energyLevel, setEnergyLevel] = useState<RecoveryEnergyLevel>('same');
  const [quantity, setQuantity] = useState('');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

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
    if (savingRef.current || claiming) {
      return;
    }
    const raw = quantity.trim();
    if (raw && (!/^\d+$/.test(raw) || Number(raw) > 1000000)) {
      setSaveError(
        'Enter a whole number of reps from 0 to 1000000, or leave it blank.',
      );
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await onRecoveryCheckIn?.({
        painLevel,
        energyLevel,
        quantity: raw ? Number(raw) : null,
      });
      await onContinue();
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Could not save recovery. Please try again.',
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Confetti />

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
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
            <Text style={styles.checkInPrompt}>Reps completed (optional)</Text>
            <TextInput
              accessibilityLabel="Reps completed"
              value={quantity}
              onChangeText={setQuantity}
              placeholder="e.g. 20"
              placeholderTextColor={styles.checkInPrompt.color}
              keyboardType="number-pad"
              keyboardAppearance={mode}
              editable={!saving}
              maxLength={7}
              style={styles.quantityInput}
            />
            <Text style={styles.quantityHint}>
              Your exercise time is already logged. Add reps if applicable.
            </Text>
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
            {saveError ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {saveError}
              </Text>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {showDoubleOffer ? (
          <Button
            label={claiming ? 'Loading ad…' : '🎬 Double XP — watch an ad'}
            variant="gold"
            accessibilityLabel="Double your XP by watching an ad"
            disabled={claiming || saving}
            onPress={claimDoubleXp}
            style={styles.doubleButton}
          />
        ) : null}
        <Button
          label={saving ? 'Saving…' : 'Save Recovery'}
          accessibilityLabel="Save recovery check-in"
          disabled={saving || claiming}
          onPress={saveCheckIn}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.background,
      flex: 1,
    },
    body: {
      alignItems: 'center',
      flexGrow: 1,
      paddingVertical: spacing.lg,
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
      color: colors.onAccent,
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
    quantityInput: {
      color: colors.text,
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 22,
      marginTop: 8,
      minHeight: 52,
    },
    quantityHint: {color: colors.textSecondary, fontSize: 12, marginTop: 6},
    errorText: {color: colors.redEdge, fontSize: 13, marginTop: 10},
    footer: {
      padding: spacing.lg,
    },
    doubleButton: {
      marginBottom: spacing.md,
    },
  });
