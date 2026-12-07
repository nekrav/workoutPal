import React from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';

import {Button} from './Button';
import {
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';
import {walkthroughSteps} from '../services/walkthrough';

type WalkthroughModalProps = {
  stepIndex: number;
  onBack: () => void;
  onNext: () => void;
  onFinish: () => void;
  onSkip: () => void;
};

export function WalkthroughModal({
  stepIndex,
  onBack,
  onNext,
  onFinish,
  onSkip,
}: WalkthroughModalProps): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const step = walkthroughSteps[stepIndex] ?? walkthroughSteps[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === walkthroughSteps.length - 1;

  return (
    <Modal
      animationType="fade"
      onRequestClose={onSkip}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible>
      <View
        accessibilityViewIsModal
        style={styles.backdrop}
        testID="app-walkthrough">
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepText}>{`Step ${stepIndex + 1} of ${
                walkthroughSteps.length
              }`}</Text>
            </View>
            <Pressable
              accessibilityLabel="Skip walkthrough"
              accessibilityRole="button"
              hitSlop={10}
              onPress={onSkip}
              style={styles.skipButton}>
              <Text style={styles.skipText}>Skip tour</Text>
            </Pressable>
          </View>

          <View style={styles.progressRow}>
            {walkthroughSteps.map((item, index) => (
              <View
                key={item.title}
                style={[
                  styles.progressSegment,
                  index <= stepIndex && styles.progressSegmentActive,
                ]}
              />
            ))}
          </View>

          <View style={styles.iconBadge}>
            <Text style={styles.icon}>{step.icon}</Text>
          </View>
          <Text style={styles.eyebrow}>{step.eyebrow}</Text>
          <Text accessibilityRole="header" style={styles.title}>
            {step.title}
          </Text>
          <Text style={styles.body}>{step.body}</Text>

          <View style={styles.tipCard}>
            <Text style={styles.tipLabel}>GOOD TO KNOW</Text>
            <Text style={styles.tipText}>{step.tip}</Text>
          </View>

          <View style={styles.actions}>
            {!isFirst ? (
              <Pressable
                accessibilityLabel="Previous walkthrough step"
                accessibilityRole="button"
                onPress={onBack}
                style={styles.backButton}>
                <Text style={styles.backText}>← Back</Text>
              </Pressable>
            ) : (
              <View style={styles.backPlaceholder} />
            )}
            <Button
              accessibilityLabel={
                isLast ? 'Finish walkthrough' : 'Next walkthrough step'
              }
              label={isLast ? 'Start moving' : 'Next'}
              onPress={isLast ? onFinish : onNext}
              style={styles.nextButton}
              variant={isLast ? 'primary' : 'blue'}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    backdrop: {
      alignItems: 'center',
      backgroundColor: 'rgba(30, 30, 30, 0.62)',
      flex: 1,
      justifyContent: 'center',
      padding: spacing.lg,
    },
    card: {
      backgroundColor: colors.background,
      borderColor: colors.border,
      borderRadius: radii.xl,
      borderWidth: 2,
      maxWidth: 440,
      padding: spacing.xl,
      width: '100%',
    },
    topRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    stepBadge: {
      backgroundColor: colors.blueSoft,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
    },
    stepText: {
      color: colors.blueEdge,
      fontSize: 12,
      fontWeight: '900',
      letterSpacing: 0.5,
      textTransform: 'uppercase',
    },
    skipButton: {
      paddingHorizontal: spacing.xs,
      paddingVertical: spacing.sm,
    },
    skipText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '800',
    },
    progressRow: {
      flexDirection: 'row',
      gap: 5,
      marginBottom: spacing.xl,
      marginTop: spacing.md,
    },
    progressSegment: {
      backgroundColor: colors.border,
      borderRadius: radii.pill,
      flex: 1,
      height: 6,
    },
    progressSegmentActive: {
      backgroundColor: colors.blue,
    },
    iconBadge: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor: colors.goldSoft,
      borderColor: colors.gold,
      borderRadius: radii.lg,
      borderWidth: 2,
      height: 64,
      justifyContent: 'center',
      marginBottom: spacing.lg,
      width: 64,
    },
    icon: {
      fontSize: 32,
    },
    eyebrow: {
      color: colors.blueEdge,
      fontSize: 13,
      fontWeight: '900',
      letterSpacing: 0.8,
      marginBottom: spacing.xs,
      textTransform: 'uppercase',
    },
    title: {
      ...type.title,
      color: colors.text,
      marginBottom: spacing.md,
    },
    body: {
      ...type.body,
      color: colors.textSecondary,
    },
    tipCard: {
      backgroundColor: colors.backgroundAlt,
      borderColor: colors.border,
      borderRadius: radii.md,
      borderWidth: 2,
      marginTop: spacing.lg,
      padding: spacing.md,
    },
    tipLabel: {
      color: colors.primaryEdge,
      fontSize: 11,
      fontWeight: '900',
      letterSpacing: 0.8,
      marginBottom: spacing.xs,
    },
    tipText: {
      color: colors.textSecondary,
      fontSize: 14,
      fontWeight: '600',
      lineHeight: 20,
    },
    actions: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: spacing.md,
      marginTop: spacing.xl,
    },
    backButton: {
      alignItems: 'center',
      minWidth: 76,
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.md,
    },
    backText: {
      color: colors.textSecondary,
      fontSize: 15,
      fontWeight: '800',
    },
    backPlaceholder: {
      minWidth: 76,
    },
    nextButton: {
      flex: 1,
    },
  });
