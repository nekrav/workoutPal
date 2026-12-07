import React, {useRef, useState} from 'react';
import {Platform, Pressable, StyleSheet, Text, View} from 'react-native';

import {Button} from './Button';
import {cancelVideoShare, startVideoShare} from '../services/videoSharing';
import {
  useThemedStyles,
  type ThemeColors,
  radii,
  spacing,
  type,
} from '../theme';

type Phase = 'idle' | 'busy' | 'cancelled' | 'shared' | 'error';

export function VideoShareCard(): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const running = useRef(false);
  const [saveLocally, setSaveLocally] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [message, setMessage] = useState<string | null>(null);

  async function begin() {
    if (running.current) {
      return;
    }
    running.current = true;
    setPhase('busy');
    setMessage(null);
    try {
      const result = await startVideoShare(saveLocally);
      if (result.status === 'cancelled') {
        setPhase('cancelled');
        setMessage(
          result.savedLocally
            ? 'Saved to Photos. Sharing cancelled.'
            : 'Video sharing cancelled.',
        );
      } else {
        setPhase('shared');
        setMessage(
          `${
            result.savedLocally ? 'Saved to Photos. ' : ''
          }Share sheet opened — complete the post in the app you chose.`,
        );
      }
    } catch (shareError) {
      setPhase('error');
      const nativeMessage =
        shareError && typeof shareError === 'object' && 'message' in shareError
          ? (shareError as {message?: unknown}).message
          : null;
      setMessage(
        typeof nativeMessage === 'string'
          ? nativeMessage
          : 'Could not prepare the video. Please try again.',
      );
    } finally {
      running.current = false;
    }
  }

  async function cancel() {
    try {
      await cancelVideoShare();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not cancel the video. Please try again.',
      );
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>🎬 Share your workout</Text>
      <Text style={styles.body}>
        {Platform.OS === 'ios'
          ? 'Choose or record a video, trim it in the editor, then preview your branded video before sharing.'
          : 'Choose or record a video to add RepBreak branding and share to your favorite app.'}
      </Text>
      <Text style={styles.note}>
        You review and complete the post yourself — no account linking.
      </Text>
      {Platform.OS === 'ios' ? (
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel="Save video locally"
          accessibilityState={{
            checked: saveLocally,
            disabled: phase === 'busy',
          }}
          disabled={phase === 'busy'}
          onPress={() => setSaveLocally(value => !value)}
          style={styles.saveOption}>
          <Text style={styles.body}>
            {saveLocally ? '☑' : '☐'} Save video locally
          </Text>
          <Text style={styles.note}>
            Save a new copy to Photos when you confirm Save and share. Your
            original stays unchanged.
          </Text>
        </Pressable>
      ) : null}
      <Button
        accessibilityLabel="Create branded workout video"
        disabled={phase === 'busy'}
        label={phase === 'busy' ? 'Preparing video…' : 'Share on social'}
        onPress={begin}
        variant="blue"
      />
      {phase === 'busy' ? (
        <Pressable
          accessibilityLabel="Cancel video export"
          accessibilityRole="button"
          onPress={cancel}
          style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      ) : null}
      {message ? (
        <Text
          accessibilityLiveRegion="polite"
          style={phase === 'error' ? styles.error : styles.status}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.blueSoft,
      borderColor: colors.blue,
      borderRadius: radii.lg,
      borderWidth: 2,
      marginTop: spacing.xl,
      padding: spacing.lg,
    },
    title: {...type.heading, color: colors.blueEdge, marginBottom: spacing.xs},
    body: {color: colors.text, fontSize: 14, fontWeight: '500', lineHeight: 21},
    note: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: '700',
      lineHeight: 18,
      marginBottom: spacing.md,
      marginTop: spacing.xs,
    },
    saveOption: {paddingVertical: spacing.sm},
    cancelButton: {alignSelf: 'center', padding: spacing.sm},
    cancelText: {color: colors.redEdge, fontSize: 14, fontWeight: '800'},
    status: {
      color: colors.blueEdge,
      fontSize: 13,
      fontWeight: '700',
      marginTop: spacing.md,
    },
    error: {
      color: colors.redEdge,
      fontSize: 13,
      fontWeight: '700',
      marginTop: spacing.md,
    },
  });
