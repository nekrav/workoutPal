import React, {useEffect, useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {getCompletedSessionsForDate} from '../database/workoutDatabase';
import type {SessionLog} from '../models';
import {useThemedStyles, type ThemeColors} from '../theme';
import {DailyGoalMeter} from './DailyGoalMeter';

type Props = {completed: number; goal: number; dateKey: string};
export function DailyGoalCard({completed, goal, dateKey}: Props): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const [expanded, setExpanded] = useState(false);
  const [result, setResult] = useState<{
    dateKey: string;
    sessions: SessionLog[];
  } | null>(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!expanded) {
      return;
    }
    let active = true;
    setResult(null);
    setError(false);
    getCompletedSessionsForDate(dateKey)
      .then(sessions => {
        if (active) {
          setResult({dateKey, sessions});
        }
      })
      .catch(() => {
        if (active) {
          setError(true);
        }
      });
    return () => {
      active = false;
    };
  }, [dateKey, completed, expanded, retry]);
  const sessions = result?.dateKey === dateKey ? result.sessions : null;
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Toggle daily goal details"
        accessibilityState={{expanded}}
        onPress={() => setExpanded(value => !value)}>
        <DailyGoalMeter completed={completed} goal={goal} />
        <Text style={styles.hint}>
          {expanded
            ? 'Hide completed exercises ▴'
            : 'View completed exercises ▾'}
        </Text>
      </Pressable>
      {expanded ? (
        <View style={styles.details}>
          {error ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry daily goal details"
              onPress={() => setRetry(value => value + 1)}>
              <Text style={styles.hint}>
                Could not load today’s exercises. Tap to retry.
              </Text>
            </Pressable>
          ) : !sessions ? (
            <Text style={styles.hint}>Loading today’s exercises…</Text>
          ) : sessions.length === 0 ? (
            <Text style={styles.hint}>No completed exercises today.</Text>
          ) : (
            sessions.map(session => {
              const seconds = Math.max(0, Math.round(session.actualSeconds));
              const duration = `${Math.floor(seconds / 60)}m ${String(
                seconds % 60,
              ).padStart(2, '0')}s`;
              return (
                <View key={session.id} style={styles.row}>
                  <Text style={styles.name}>{session.exerciseName}</Text>
                  <Text style={styles.detail}>
                    {session.quantity != null
                      ? `${session.quantity} reps · `
                      : ''}
                    {duration}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      ) : null}
    </View>
  );
}
const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    hint: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 12,
      paddingVertical: 4,
    },
    details: {borderTopWidth: 1, borderColor: colors.border, marginTop: 10},
    row: {
      paddingVertical: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    name: {color: colors.text, fontSize: 14, fontWeight: '700'},
    detail: {color: colors.textSecondary, fontSize: 13, marginTop: 4},
  });
