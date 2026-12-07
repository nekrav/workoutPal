import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Vibration,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {Pill} from '../components/Pill';
import {ProgressBar} from '../components/ProgressBar';
import type {Exercise} from '../models';
import {useThemedStyles, type ThemeColors, spacing, type} from '../theme';
import {formatCountdown, formatMuscleGroup} from '../utils/format';

export type SessionResult = {
  exercise: Exercise;
  plannedSeconds: number;
  actualSeconds: number;
  completed: boolean;
};

type SessionScreenProps = {
  exercise: Exercise;
  plannedSecondsOverride?: number;
  onFinish: (result: SessionResult) => void;
  onQuit: (result: SessionResult) => void;
};

function encouragementFor(fractionElapsed: number, paused: boolean): string {
  if (paused) {
    return 'Paused — catch your breath.';
  }

  if (fractionElapsed < 0.25) {
    return "Let's go! Your future back thanks you.";
  }

  if (fractionElapsed < 0.5) {
    return 'Nice rhythm — keep it moving.';
  }

  if (fractionElapsed < 0.75) {
    return 'Halfway there. Stronger every second!';
  }

  return 'Final stretch — finish strong! 💪';
}

/**
 * The "lesson" screen: top exit + progress bar, guided steps with the current
 * one highlighted, a huge countdown, and one chunky finish button. The timer
 * completes itself and vibrates when time is up.
 */
export function SessionScreen({
  exercise,
  plannedSecondsOverride,
  onFinish,
  onQuit,
}: SessionScreenProps): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const plannedSeconds = Math.max(
    30,
    plannedSecondsOverride ?? exercise.durationMinutes * 60,
  );
  const [remainingSeconds, setRemainingSeconds] = useState(plannedSeconds);
  const [paused, setPaused] = useState(false);
  const pulse = useRef(new Animated.Value(1)).current;
  const finishedRef = useRef(false);

  const elapsedSeconds = plannedSeconds - remainingSeconds;
  const fractionElapsed = elapsedSeconds / plannedSeconds;

  const steps = useMemo(
    () =>
      exercise.steps.length > 0
        ? exercise.steps
        : ['Move with control for the full timer.'],
    [exercise.steps],
  );
  const currentStepIndex = Math.min(
    steps.length - 1,
    Math.floor(fractionElapsed * steps.length),
  );

  useEffect(() => {
    if (paused || remainingSeconds <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setRemainingSeconds(current => Math.max(0, current - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [paused, remainingSeconds]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.04,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();

    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    if (remainingSeconds === 0 && !finishedRef.current) {
      finishedRef.current = true;
      Vibration.vibrate(500);
      onFinish({
        exercise,
        plannedSeconds,
        actualSeconds: plannedSeconds,
        completed: true,
      });
    }
  }, [exercise, onFinish, plannedSeconds, remainingSeconds]);

  function handleDone() {
    if (finishedRef.current) {
      return;
    }

    finishedRef.current = true;
    onFinish({
      exercise,
      plannedSeconds,
      actualSeconds: elapsedSeconds,
      completed: true,
    });
  }

  function handleQuit() {
    if (finishedRef.current) {
      return;
    }

    finishedRef.current = true;
    onQuit({
      exercise,
      plannedSeconds,
      actualSeconds: elapsedSeconds,
      completed: false,
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quit session"
          onPress={handleQuit}
          hitSlop={12}
          style={styles.quitButton}>
          <Text style={styles.quitButtonText}>✕</Text>
        </Pressable>
        <View style={styles.progressWrapper}>
          <ProgressBar progress={fractionElapsed} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.pillRow}>
          {exercise.muscleGroups.slice(0, 3).map(group => (
            <Pill key={group} label={formatMuscleGroup(group)} />
          ))}
        </View>

        <Text style={styles.exerciseName}>{exercise.name}</Text>
        <Text style={styles.exerciseDescription}>{exercise.description}</Text>

        <Animated.Text
          style={[styles.timer, {transform: [{scale: pulse}]}]}
          accessibilityLabel={`Time remaining ${formatCountdown(
            remainingSeconds,
          )}`}>
          {formatCountdown(remainingSeconds)}
        </Animated.Text>

        <Text style={styles.encouragement}>
          {encouragementFor(fractionElapsed, paused)}
        </Text>

        <View style={styles.stepsCard}>
          {steps.map((step, index) => {
            const isCurrent = index === currentStepIndex;
            const isDone = index < currentStepIndex;

            return (
              <View
                key={`${exercise.id}-step-${index}`}
                style={[styles.stepRow, isCurrent && styles.stepRowCurrent]}>
                <View
                  style={[
                    styles.stepBadge,
                    isDone && styles.stepBadgeDone,
                    isCurrent && styles.stepBadgeCurrent,
                  ]}>
                  <Text
                    style={[
                      styles.stepBadgeText,
                      (isDone || isCurrent) && styles.stepBadgeTextActive,
                    ]}>
                    {isDone ? '✓' : index + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepText,
                    isCurrent && styles.stepTextCurrent,
                  ]}>
                  {step}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={paused ? 'Resume' : 'Pause'}
          accessibilityLabel={paused ? 'Resume session' : 'Pause session'}
          variant="secondary"
          onPress={() => setPaused(current => !current)}
        />
        <Button
          label="I did it!"
          accessibilityLabel="Finish session now"
          onPress={handleDone}
        />
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.background,
      flex: 1,
    },
    topBar: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
    },
    quitButton: {
      padding: spacing.xs,
    },
    quitButtonText: {
      color: colors.textMuted,
      fontSize: 24,
      fontWeight: '800',
    },
    progressWrapper: {
      flex: 1,
    },
    content: {
      paddingBottom: spacing.xl,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.xl,
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    exerciseName: {
      ...type.hero,
      color: colors.text,
      marginBottom: spacing.sm,
    },
    exerciseDescription: {
      ...type.body,
      color: colors.textSecondary,
    },
    timer: {
      ...type.timer,
      color: colors.primary,
      marginVertical: spacing.xl,
      textAlign: 'center',
    },
    encouragement: {
      color: colors.textSecondary,
      fontSize: 16,
      fontWeight: '700',
      marginBottom: spacing.xl,
      textAlign: 'center',
    },
    stepsCard: {
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 2,
      padding: spacing.lg,
    },
    stepRow: {
      alignItems: 'flex-start',
      borderRadius: 12,
      flexDirection: 'row',
      gap: spacing.md,
      padding: spacing.sm,
    },
    stepRowCurrent: {
      backgroundColor: colors.blueSoft,
    },
    stepBadge: {
      alignItems: 'center',
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: 999,
      borderWidth: 2,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    stepBadgeDone: {
      backgroundColor: colors.primary,
      borderColor: colors.primaryEdge,
    },
    stepBadgeCurrent: {
      backgroundColor: colors.blue,
      borderColor: colors.blueEdge,
    },
    stepBadgeText: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '800',
    },
    stepBadgeTextActive: {
      color: colors.onAccent,
    },
    stepText: {
      color: colors.textSecondary,
      flex: 1,
      fontSize: 15,
      fontWeight: '500',
      lineHeight: 22,
    },
    stepTextCurrent: {
      color: colors.text,
      fontWeight: '700',
    },
    footer: {
      borderTopColor: colors.border,
      borderTopWidth: 2,
      gap: spacing.md,
      padding: spacing.lg,
    },
  });
