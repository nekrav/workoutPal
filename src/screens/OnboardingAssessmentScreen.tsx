import React, {useMemo, useState} from 'react';
import {ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';

import {Button} from '../components/Button';
import {Pill} from '../components/Pill';
import type {
  EquipmentOption,
  FitnessGoal,
  FitnessLevel,
  LimitationOption,
  OnboardingDraft,
  TimeAvailability,
} from '../models/Onboarding';
import {
  completeOnboardingDraft,
  defaultOnboardingDraft,
  equipmentLabel,
  goalLabel,
  levelLabel,
  limitationLabel,
} from '../services/onboarding';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';

const goals: FitnessGoal[] = [
  'desk_mobility',
  'reduce_back_pain',
  'build_strength',
  'lose_weight',
  'general_fitness',
];
const levels: FitnessLevel[] = ['beginner', 'intermediate', 'advanced'];
const times: TimeAvailability[] = [2, 5, 10, 20];
const equipment: EquipmentOption[] = [
  'none',
  'dumbbells',
  'bands',
  'pull_up_bar',
];
const limitations: LimitationOption[] = [
  'lower_back',
  'shoulders',
  'knees',
  'wrists',
];
const days = [
  {value: 0, label: 'Sun'},
  {value: 1, label: 'Mon'},
  {value: 2, label: 'Tue'},
  {value: 3, label: 'Wed'},
  {value: 4, label: 'Thu'},
  {value: 5, label: 'Fri'},
  {value: 6, label: 'Sat'},
];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

type OnboardingAssessmentScreenProps = {
  initialDraft?: OnboardingDraft;
  onComplete: (assessment: ReturnType<typeof completeOnboardingDraft>) => void;
};

function toggleValue<T>(values: T[], value: T): T[] {
  return values.includes(value)
    ? values.filter(item => item !== value)
    : [...values, value];
}

export function OnboardingAssessmentScreen({
  initialDraft = defaultOnboardingDraft,
  onComplete,
}: OnboardingAssessmentScreenProps): JSX.Element {
  const {colors, mode} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [draft, setDraft] = useState<OnboardingDraft>(initialDraft);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const progress = useMemo(() => `${step + 1}/5`, [step]);

  function patchDraft(update: Partial<OnboardingDraft>) {
    setDraft(current => ({...current, ...update}));
  }

  function toggleEquipment(item: EquipmentOption) {
    setDraft(current => {
      if (item === 'none') {
        return {...current, equipment: ['none']};
      }
      const withoutNone = current.equipment.filter(value => value !== 'none');
      const nextEquipment = toggleValue(withoutNone, item);
      return {
        ...current,
        equipment: nextEquipment.length > 0 ? nextEquipment : ['none'],
      };
    });
  }

  function toggleDay(value: number) {
    setDraft(current => {
      const nextDays = toggleValue(current.workoutDays, value).sort();
      return {
        ...current,
        workoutDays: nextDays.length > 0 ? nextDays : [1, 3, 5],
      };
    });
  }

  function next() {
    setError(null);
    if (step === 4) {
      if (!TIME_PATTERN.test(draft.reminderTime)) {
        setError('Use a time like 09:00.');
        return;
      }
      onComplete(completeOnboardingDraft(draft));
      return;
    }
    setStep(current => current + 1);
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>SETUP · {progress}</Text>
      <Text style={styles.title}>Build your plan</Text>
      <Text style={styles.subtitle}>
        Quick assessment. RepBreak uses this to pick safer levels, better plans,
        and goals that fit your day.
      </Text>

      {step === 0 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>What are you here for?</Text>
          <View style={styles.pillGrid}>
            {goals.map(goal => (
              <Pill
                key={goal}
                label={goalLabel(goal)}
                selected={draft.goal === goal}
                onPress={() => patchDraft({goal})}
              />
            ))}
          </View>
        </View>
      ) : null}

      {step === 1 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Current level</Text>
          <View style={styles.pillGrid}>
            {levels.map(level => (
              <Pill
                key={level}
                label={levelLabel(level)}
                selected={draft.level === level}
                onPress={() => patchDraft({level})}
              />
            ))}
          </View>
          <Text style={styles.helperText}>
            Beginner starts with joint-friendly moves. Advanced gets harder
            progressions sooner.
          </Text>
        </View>
      ) : null}

      {step === 2 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Time and tools</Text>
          <Text style={styles.label}>Usual break length</Text>
          <View style={styles.pillGrid}>
            {times.map(time => (
              <Pill
                key={time}
                label={`${time} min`}
                selected={draft.timeAvailability === time}
                onPress={() => patchDraft({timeAvailability: time})}
              />
            ))}
          </View>
          <Text style={styles.label}>Equipment</Text>
          <View style={styles.pillGrid}>
            {equipment.map(item => (
              <Pill
                key={item}
                label={equipmentLabel(item)}
                selected={draft.equipment.includes(item)}
                onPress={() => toggleEquipment(item)}
              />
            ))}
          </View>
        </View>
      ) : null}

      {step === 3 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Anything cranky?</Text>
          <Text style={styles.helperText}>Pick areas to protect.</Text>
          <View style={styles.pillGrid}>
            {limitations.map(item => (
              <Pill
                key={item}
                label={limitationLabel(item)}
                selected={draft.limitations.includes(item)}
                onPress={() =>
                  patchDraft({
                    limitations: toggleValue(draft.limitations, item),
                  })
                }
              />
            ))}
          </View>
        </View>
      ) : null}

      {step === 4 ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Weekly rhythm</Text>
          <Text style={styles.label}>Workout days</Text>
          <View style={styles.pillGrid}>
            {days.map(day => (
              <Pill
                key={day.value}
                label={day.label}
                selected={draft.workoutDays.includes(day.value)}
                onPress={() => toggleDay(day.value)}
              />
            ))}
          </View>
          <Text style={styles.label}>Best reminder time</Text>
          <TextInput
            keyboardAppearance={mode}
            accessibilityLabel="Best reminder time"
            onChangeText={reminderTime => patchDraft({reminderTime})}
            placeholder="09:00"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            value={draft.reminderTime}
          />
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.footerRow}>
        <Button
          label="Back"
          variant="secondary"
          disabled={step === 0}
          onPress={() => setStep(current => Math.max(0, current - 1))}
          style={styles.footerButton}
        />
        <Button
          label={step === 4 ? 'Finish setup' : 'Next'}
          onPress={next}
          style={styles.footerButton}
        />
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    content: {
      paddingBottom: 140,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xl,
    },
    eyebrow: {
      color: colors.blueEdge,
      fontSize: 12,
      fontWeight: '900',
      letterSpacing: 1,
      marginBottom: spacing.xs,
    },
    title: {
      ...type.hero,
      color: colors.text,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 22,
      marginBottom: spacing.xl,
      marginTop: spacing.sm,
    },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: radii.xl,
      borderWidth: 2,
      padding: spacing.lg,
    },
    cardTitle: {
      ...type.title,
      color: colors.text,
      marginBottom: spacing.lg,
    },
    label: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '900',
      letterSpacing: 0.6,
      marginBottom: spacing.sm,
      marginTop: spacing.lg,
      textTransform: 'uppercase',
    },
    pillGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    helperText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 20,
      marginTop: spacing.lg,
    },
    input: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      color: colors.text,
      fontSize: 18,
      fontWeight: '800',
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
    },
    error: {
      color: colors.redEdge,
      fontSize: 14,
      fontWeight: '800',
      marginTop: spacing.md,
    },
    footerRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.xl,
    },
    footerButton: {
      flex: 1,
    },
  });
