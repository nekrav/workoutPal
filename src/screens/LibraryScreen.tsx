import React, {useMemo, useState} from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {Button} from '../components/Button';
import {Pill} from '../components/Pill';
import type {
  Exercise,
  ExerciseMastery,
  MuscleGroup,
  NewExercise,
} from '../models';
import {
  useTheme,
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';
import {formatMuscleGroup} from '../utils/format';
import {
  levelLabel,
  nextProgressionLabel,
  regressionLabel,
} from '../services/exerciseProgression';

type LibraryScreenProps = {
  exercises: Exercise[];
  mastery: ExerciseMastery[];
  onStartExercise: (exercise: Exercise) => void;
  onCreateExercise: (exercise: NewExercise) => Promise<void>;
};

const filterGroups: Array<MuscleGroup | 'all'> = [
  'all',
  'core',
  'back',
  'shoulders',
  'chest',
  'glutes',
  'quadriceps',
  'mobility',
  'cardio',
  'full_body',
];

const selectableMuscleGroups: MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'core',
  'glutes',
  'quadriceps',
  'hamstrings',
  'calves',
  'mobility',
  'cardio',
  'full_body',
];

type NewExerciseForm = {
  name: string;
  description: string;
  steps: string;
  durationMinutes: string;
  muscleGroups: MuscleGroup[];
};

const emptyForm: NewExerciseForm = {
  name: '',
  description: '',
  steps: '',
  durationMinutes: '3',
  muscleGroups: ['core'],
};

/** Exercise library: search, one row of filters, tap a card to start. */
export function LibraryScreen({
  exercises,
  mastery,
  onStartExercise,
  onCreateExercise,
}: LibraryScreenProps): JSX.Element {
  const {colors, mode} = useTheme();
  const styles = useThemedStyles(createStyles);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MuscleGroup | 'all'>('all');
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null,
  );
  const [form, setForm] = useState<NewExerciseForm>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return exercises.filter(exercise => {
      const matchesFilter =
        filter === 'all' || exercise.muscleGroups.includes(filter);
      const matchesQuery =
        query.length === 0 || exercise.name.toLowerCase().includes(query);
      return matchesFilter && matchesQuery;
    });
  }, [exercises, filter, search]);

  const masteryById = useMemo(
    () => new Map(mastery.map(item => [item.exerciseId, item])),
    [mastery],
  );
  const selectedMastery = selectedExercise
    ? masteryById.get(selectedExercise.id)
    : undefined;

  function updateForm<Field extends keyof NewExerciseForm>(
    field: Field,
    value: NewExerciseForm[Field],
  ) {
    setForm(current => ({...current, [field]: value}));
  }

  function toggleFormMuscleGroup(group: MuscleGroup) {
    setForm(current => ({
      ...current,
      muscleGroups: current.muscleGroups.includes(group)
        ? current.muscleGroups.filter(item => item !== group)
        : [...current.muscleGroups, group],
    }));
  }

  async function handleSave() {
    const name = form.name.trim();
    const durationMinutes = Number.parseInt(form.durationMinutes.trim(), 10);

    if (!name) {
      setFormError('Give your move a name.');
      return;
    }

    if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      setFormError('Duration must be at least 1 minute.');
      return;
    }

    if (form.muscleGroups.length === 0) {
      setFormError('Pick at least one muscle group.');
      return;
    }

    const steps = form.steps
      .split(/\n|,/)
      .map(step => step.trim())
      .filter(Boolean);

    try {
      await onCreateExercise({
        name,
        description: form.description.trim() || 'A custom desk-break exercise.',
        steps:
          steps.length > 0
            ? steps
            : ['Stand up and reset your posture.', 'Move with control.'],
        durationMinutes,
        muscleGroups: form.muscleGroups,
        equipment: ['bodyweight'],
        notes: undefined,
      });
      setForm(emptyForm);
      setFormError(null);
      setIsAddModalVisible(false);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'Unable to save exercise',
      );
    }
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Library</Text>
            <TextInput
              keyboardAppearance={mode}
              accessibilityLabel="Search exercises"
              onChangeText={setSearch}
              placeholder="Search moves…"
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              value={search}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}>
              {filterGroups.map(group => (
                <Pill
                  key={group}
                  label={group === 'all' ? 'All' : formatMuscleGroup(group)}
                  accessibilityLabel={`Filter ${
                    group === 'all' ? 'all' : formatMuscleGroup(group)
                  }`}
                  selected={filter === group}
                  onPress={() => setFilter(group)}
                />
              ))}
            </ScrollView>
          </View>
        }
        renderItem={({item}) => {
          const easier = regressionLabel(item, exercises);
          const harder = nextProgressionLabel(item, exercises);
          const itemMastery = masteryById.get(item.id);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open details for ${item.name}`}
              onPress={() => setSelectedExercise(item)}
              style={styles.exerciseCard}>
              <View style={styles.exerciseCardBody}>
                <View style={styles.exerciseTitleRow}>
                  <Text style={styles.exerciseName}>{item.name}</Text>
                  {item.difficultyLevel ? (
                    <Text style={styles.levelBadge}>
                      {levelLabel(item.difficultyLevel)}
                    </Text>
                  ) : null}
                </View>
                <Text style={styles.exerciseDescription} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={styles.pillRow}>
                  {item.muscleGroups.slice(0, 3).map(group => (
                    <Pill key={group} label={formatMuscleGroup(group)} />
                  ))}
                </View>
                {easier || harder ? (
                  <Text style={styles.progressionText}>
                    {easier ? `Easier: ${easier}` : ''}
                    {easier && harder ? ' · ' : ''}
                    {harder ? `Next: ${harder}` : ''}
                  </Text>
                ) : null}
                {item.contraindications?.length ? (
                  <Text style={styles.safetyText}>
                    Protect: {item.contraindications.slice(0, 2).join(', ')}
                  </Text>
                ) : null}
                {itemMastery ? (
                  <Text style={styles.masteryMiniText}>
                    Mastery: {itemMastery.cleanStreak}/3 clean
                    {itemMastery.progressionReady ? ' · ready for next' : ''}
                  </Text>
                ) : null}
              </View>
              <View style={styles.durationBadge}>
                <Text style={styles.durationBadgeText}>
                  {item.durationMinutes}m
                </Text>
              </View>
              <Text style={styles.cardChevron}>›</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No moves found</Text>
            <Text style={styles.emptyStateText}>
              Try a different search, or add your own move below.
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a new exercise"
        onPress={() => setIsAddModalVisible(true)}
        style={styles.fab}>
        <Text style={styles.fabText}>＋</Text>
      </Pressable>

      <Modal
        animationType="slide"
        onRequestClose={() => setSelectedExercise(null)}
        transparent
        visible={selectedExercise != null}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {selectedExercise ? (
              <>
                <View style={styles.modalHeader}>
                  <View style={styles.detailTitleWrap}>
                    <Text style={styles.modalTitle}>
                      {selectedExercise.name}
                    </Text>
                    {selectedExercise.difficultyLevel ? (
                      <Text style={styles.detailLevelBadge}>
                        {levelLabel(selectedExercise.difficultyLevel)}
                      </Text>
                    ) : null}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close exercise details"
                    hitSlop={12}
                    onPress={() => setSelectedExercise(null)}>
                    <Text style={styles.modalClose}>✕</Text>
                  </Pressable>
                </View>

                <ScrollView
                  contentContainerStyle={styles.detailContent}
                  showsVerticalScrollIndicator={false}>
                  <Text style={styles.detailDescription}>
                    {selectedExercise.description}
                  </Text>

                  <View style={styles.detailMetaRow}>
                    <View style={styles.detailMetaTile}>
                      <Text style={styles.detailMetaValue}>
                        {selectedExercise.durationMinutes}m
                      </Text>
                      <Text style={styles.detailMetaLabel}>Duration</Text>
                    </View>
                    <View style={styles.detailMetaTile}>
                      <Text style={styles.detailMetaValue}>
                        {selectedExercise.muscleGroups.length}
                      </Text>
                      <Text style={styles.detailMetaLabel}>Regions</Text>
                    </View>
                  </View>

                  <Text style={styles.detailSectionTitle}>Muscles</Text>
                  <View style={styles.pillRow}>
                    {selectedExercise.muscleGroups.map(group => (
                      <Pill key={group} label={formatMuscleGroup(group)} />
                    ))}
                  </View>

                  <Text style={styles.detailSectionTitle}>How to do it</Text>
                  {selectedExercise.steps.map((step, index) => (
                    <View key={`${step}-${index}`} style={styles.stepRow}>
                      <Text style={styles.stepNumber}>{index + 1}</Text>
                      <Text style={styles.stepText}>{step}</Text>
                    </View>
                  ))}

                  <Text style={styles.detailSectionTitle}>Variants</Text>
                  <View style={styles.variantCard}>
                    <Text style={styles.variantLabel}>Easier</Text>
                    <Text style={styles.variantText}>
                      {regressionLabel(selectedExercise, exercises) ??
                        'Shorten the timer or use a smaller range of motion.'}
                    </Text>
                  </View>
                  <View style={styles.variantCard}>
                    <Text style={styles.variantLabel}>Next</Text>
                    <Text style={styles.variantText}>
                      {nextProgressionLabel(selectedExercise, exercises) ??
                        'Add 30 seconds once it feels smooth.'}
                    </Text>
                  </View>

                  <Text style={styles.detailSectionTitle}>Safety</Text>
                  {(selectedExercise.contraindications?.length ?? 0) > 0 ? (
                    selectedExercise.contraindications?.map(item => (
                      <Text key={item} style={styles.safetyBullet}>
                        • {item}
                      </Text>
                    ))
                  ) : (
                    <Text style={styles.safetyBullet}>
                      • Move pain-free and stop on sharp discomfort.
                    </Text>
                  )}

                  <Text style={styles.detailSectionTitle}>Mastery</Text>
                  <View style={styles.masteryCard}>
                    <Text style={styles.masteryValue}>
                      {selectedMastery?.cleanStreak ?? 0}/3 clean reps
                    </Text>
                    <Text style={styles.masteryText}>
                      {selectedMastery?.progressionReady
                        ? 'Progression ready. Try the next variant when this still feels controlled.'
                        : `Complete ${Math.max(
                            0,
                            3 - (selectedMastery?.cleanStreak ?? 0),
                          )} more clean session${
                            3 - (selectedMastery?.cleanStreak ?? 0) === 1
                              ? ''
                              : 's'
                          } to unlock the next progression prompt.`}
                    </Text>
                    {selectedMastery ? (
                      <Text style={styles.masteryMetaText}>
                        {selectedMastery.completedCount} total · best{' '}
                        {Math.round(selectedMastery.bestSeconds / 60)}m
                      </Text>
                    ) : null}
                  </View>
                </ScrollView>

                <View style={styles.modalFooter}>
                  <Button
                    label="Start this move"
                    accessibilityLabel={`Start ${selectedExercise.name}`}
                    onPress={() => {
                      onStartExercise(selectedExercise);
                      setSelectedExercise(null);
                    }}
                  />
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal
        animationType="slide"
        onRequestClose={() => setIsAddModalVisible(false)}
        transparent
        visible={isAddModalVisible}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New move</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close add exercise modal"
                hitSlop={12}
                onPress={() => setIsAddModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={styles.modalContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                keyboardAppearance={mode}
                accessibilityLabel="Exercise name input"
                onChangeText={value => updateForm('name', value)}
                placeholder="Desk Shoulder Opener"
                placeholderTextColor={colors.textMuted}
                style={styles.textInput}
                value={form.name}
              />

              <Text style={styles.inputLabel}>Duration (minutes)</Text>
              <TextInput
                keyboardAppearance={mode}
                accessibilityLabel="Exercise duration input"
                keyboardType="number-pad"
                onChangeText={value => updateForm('durationMinutes', value)}
                placeholder="3"
                placeholderTextColor={colors.textMuted}
                style={styles.textInput}
                value={form.durationMinutes}
              />

              <Text style={styles.inputLabel}>What does it help with?</Text>
              <TextInput
                keyboardAppearance={mode}
                accessibilityLabel="Exercise description input"
                multiline
                onChangeText={value => updateForm('description', value)}
                placeholder="Loosens tight shoulders after typing."
                placeholderTextColor={colors.textMuted}
                style={[styles.textInput, styles.multilineInput]}
                value={form.description}
              />

              <Text style={styles.inputLabel}>Steps (one per line)</Text>
              <TextInput
                keyboardAppearance={mode}
                accessibilityLabel="Exercise steps input"
                multiline
                onChangeText={value => updateForm('steps', value)}
                placeholder={'Stand tall\nRoll shoulders back'}
                placeholderTextColor={colors.textMuted}
                style={[styles.textInput, styles.multilineInput]}
                value={form.steps}
              />

              <Text style={styles.inputLabel}>Muscle groups</Text>
              <View style={styles.muscleGrid}>
                {selectableMuscleGroups.map(group => (
                  <Pill
                    key={group}
                    label={formatMuscleGroup(group)}
                    accessibilityLabel={`${formatMuscleGroup(
                      group,
                    )} muscle group`}
                    selected={form.muscleGroups.includes(group)}
                    onPress={() => toggleFormMuscleGroup(group)}
                  />
                ))}
              </View>

              {formError ? (
                <Text style={styles.errorText}>{formError}</Text>
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                label="Save move"
                accessibilityLabel="Save exercise"
                onPress={handleSave}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    content: {
      paddingBottom: 140,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.lg,
    },
    title: {
      ...type.hero,
      color: colors.text,
      marginBottom: spacing.md,
    },
    searchInput: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
      marginBottom: spacing.md,
      paddingHorizontal: spacing.lg,
      paddingVertical: 12,
    },
    filterRow: {
      gap: spacing.sm,
      paddingBottom: spacing.lg,
    },
    exerciseCard: {
      alignItems: 'center',
      borderColor: colors.border,
      borderRadius: radii.lg,
      borderWidth: 2,
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.md,
      padding: spacing.lg,
    },
    exerciseCardBody: {
      flex: 1,
      gap: spacing.xs,
    },
    exerciseName: {
      color: colors.text,
      flexShrink: 1,
      fontSize: 16,
      fontWeight: '800',
    },
    exerciseTitleRow: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    levelBadge: {
      backgroundColor: colors.purpleSoft,
      borderColor: colors.purple,
      borderRadius: radii.pill,
      borderWidth: 1,
      color: colors.text,
      fontSize: 11,
      fontWeight: '900',
      overflow: 'hidden',
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    exerciseDescription: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '500',
      lineHeight: 19,
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
      marginTop: spacing.xs,
    },
    progressionText: {
      color: colors.blueEdge,
      fontSize: 12,
      fontWeight: '800',
      lineHeight: 17,
      marginTop: spacing.xs,
    },
    safetyText: {
      color: colors.redEdge,
      fontSize: 12,
      fontWeight: '800',
      lineHeight: 17,
    },
    masteryMiniText: {
      color: colors.goldEdge,
      fontSize: 12,
      fontWeight: '900',
      lineHeight: 17,
    },
    durationBadge: {
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
      borderRadius: 999,
      borderWidth: 2,
      height: 48,
      justifyContent: 'center',
      width: 48,
    },
    durationBadgeText: {
      color: colors.primaryEdge,
      fontSize: 14,
      fontWeight: '900',
    },
    cardChevron: {
      color: colors.textMuted,
      fontSize: 24,
      fontWeight: '900',
    },
    emptyState: {
      alignItems: 'center',
      paddingVertical: spacing.xxl,
    },
    emptyStateTitle: {
      ...type.heading,
      color: colors.text,
      marginBottom: spacing.xs,
    },
    emptyStateText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '500',
      textAlign: 'center',
    },
    fab: {
      alignItems: 'center',
      backgroundColor: colors.blue,
      borderColor: colors.blueEdge,
      borderRadius: 999,
      borderWidth: 2,
      // The screen ends at the tab bar's top edge; do not add its height again.
      bottom: 10,
      elevation: 4,
      height: 56,
      justifyContent: 'center',
      position: 'absolute',
      right: spacing.lg,
      shadowColor: colors.blueEdge,
      shadowOffset: {width: 0, height: 4},
      shadowOpacity: 0.3,
      shadowRadius: 6,
      width: 56,
    },
    fabText: {
      color: colors.onAccent,
      fontSize: 26,
      fontWeight: '900',
    },
    modalOverlay: {
      backgroundColor: 'rgba(75, 75, 75, 0.45)',
      flex: 1,
      justifyContent: 'flex-end',
    },
    modalSheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: radii.xl,
      borderTopRightRadius: radii.xl,
      maxHeight: '88%',
      paddingTop: spacing.lg,
    },
    modalHeader: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: spacing.md,
      paddingHorizontal: spacing.xl,
    },
    modalTitle: {
      ...type.title,
      color: colors.text,
    },
    modalClose: {
      color: colors.textMuted,
      fontSize: 22,
      fontWeight: '800',
    },
    detailTitleWrap: {
      flex: 1,
      gap: spacing.xs,
      paddingRight: spacing.md,
    },
    detailLevelBadge: {
      alignSelf: 'flex-start',
      backgroundColor: colors.purpleSoft,
      borderColor: colors.purple,
      borderRadius: radii.pill,
      borderWidth: 1,
      color: colors.text,
      fontSize: 11,
      fontWeight: '900',
      overflow: 'hidden',
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    detailContent: {
      paddingBottom: spacing.xl,
      paddingHorizontal: spacing.xl,
    },
    detailDescription: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 22,
      marginBottom: spacing.lg,
    },
    detailMetaRow: {
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    detailMetaTile: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: radii.md,
      borderWidth: 2,
      flex: 1,
      padding: spacing.md,
    },
    detailMetaValue: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '900',
    },
    detailMetaLabel: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: '900',
      textTransform: 'uppercase',
    },
    detailSectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: '900',
      marginBottom: spacing.sm,
      marginTop: spacing.lg,
    },
    stepRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      gap: spacing.md,
      marginBottom: spacing.sm,
    },
    stepNumber: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
      borderRadius: radii.pill,
      borderWidth: 2,
      color: colors.primaryEdge,
      fontSize: 12,
      fontWeight: '900',
      overflow: 'hidden',
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
    },
    stepText: {
      color: colors.text,
      flex: 1,
      fontSize: 14,
      fontWeight: '700',
      lineHeight: 20,
    },
    variantCard: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      marginBottom: spacing.sm,
      padding: spacing.md,
    },
    variantLabel: {
      color: colors.blueEdge,
      fontSize: 11,
      fontWeight: '900',
      marginBottom: 2,
      textTransform: 'uppercase',
    },
    variantText: {
      color: colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    safetyBullet: {
      color: colors.redEdge,
      fontSize: 13,
      fontWeight: '800',
      lineHeight: 19,
    },
    masteryCard: {
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
      borderRadius: radii.md,
      borderWidth: 2,
      gap: spacing.xs,
      padding: spacing.md,
    },
    masteryValue: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '900',
    },
    masteryText: {
      color: colors.goldEdge,
      fontSize: 14,
      fontWeight: '900',
      lineHeight: 20,
    },
    masteryMetaText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '800',
    },
    modalContent: {
      paddingBottom: spacing.xl,
      paddingHorizontal: spacing.xl,
    },
    inputLabel: {
      color: colors.textSecondary,
      fontSize: 13,
      fontWeight: '800',
      letterSpacing: 0.4,
      marginBottom: spacing.xs,
      marginTop: spacing.md,
      textTransform: 'uppercase',
    },
    textInput: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      color: colors.text,
      fontSize: 16,
      fontWeight: '600',
      paddingHorizontal: spacing.md,
      paddingVertical: 10,
    },
    multilineInput: {
      minHeight: 72,
      textAlignVertical: 'top',
    },
    muscleGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    errorText: {
      color: colors.redEdge,
      fontSize: 14,
      fontWeight: '700',
      marginTop: spacing.md,
    },
    modalFooter: {
      borderTopColor: colors.border,
      borderTopWidth: 2,
      padding: spacing.lg,
    },
  });
