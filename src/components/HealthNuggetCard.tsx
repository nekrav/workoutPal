import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  fetchHealthNuggets,
  isHealthSourceUrl,
  type HealthNuggetsResponse,
} from '../services/api/healthNuggetsApi';
import {radii, spacing, useThemedStyles, type ThemeColors} from '../theme';

/** A compact sourced reading card, not personalized treatment advice. */
export function HealthNuggetCard(): JSX.Element {
  const styles = useThemedStyles(createStyles);
  const [data, setData] = useState<HealthNuggetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [linkError, setLinkError] = useState(false);
  const alive = useRef(false);
  const busy = useRef(false);
  const checkedAt = useRef(0);
  const load = useCallback(async () => {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setLoading(true);
    try {
      const result = await fetchHealthNuggets();
      if (alive.current) {
        setData(result);
        setIndex(0);
        setFailed(false);
        checkedAt.current = Date.now();
      }
    } catch {
      if (alive.current) {
        setFailed(true);
      }
    } finally {
      busy.current = false;
      if (alive.current) {
        setLoading(false);
      }
    }
  }, []);
  useEffect(() => {
    alive.current = true;
    void load();
    const subscription = AppState.addEventListener('change', state => {
      const last = new Date(checkedAt.current).toISOString().slice(0, 10);
      const today = new Date().toISOString().slice(0, 10);
      if (
        state === 'active' &&
        (last !== today || Date.now() - checkedAt.current > 3600000)
      ) {
        void load();
      }
    });
    // Also refresh when the app stays in the foreground across midnight.
    const interval = setInterval(() => {
      void load();
    }, 3600000);
    return () => {
      alive.current = false;
      subscription.remove();
      clearInterval(interval);
    };
  }, [load]);
  const item = data?.items[index];
  const openSource = async () => {
    if (!item || !isHealthSourceUrl(item.sourceUrl)) {
      return;
    }
    setLinkError(false);
    try {
      await Linking.openURL(item.sourceUrl);
    } catch {
      if (alive.current) {
        setLinkError(true);
      }
    }
  };
  return (
    <View style={styles.card} testID="daily-health-nugget">
      <View style={styles.headingRow}>
        <Text style={styles.eyebrow}>💡 DAILY HEALTH NUGGET</Text>
        {item ? (
          <Text style={styles.category}>
            {item.category.replace(/[-_]/g, ' ')}
          </Text>
        ) : null}
      </View>
      {item ? (
        <>
          <Text accessibilityRole="header" style={styles.title}>
            {item.title}
          </Text>
          <Text style={styles.body}>{item.body}</Text>
          <Text style={styles.source}>Source: {item.sourceName}</Text>
          {data?.stale || failed ? (
            <Text style={styles.notice}>Saved tip · checking for updates</Text>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Read ${item.title} on MedlinePlus`}
              onPress={() => {
                void openSource();
              }}
              style={styles.linkButton}>
              <Text style={styles.linkText}>Read more ↗</Text>
            </Pressable>
            {data && data.items.length > 1 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Show next health nugget"
                onPress={() => {
                  setIndex((index + 1) % data.items.length);
                  setLinkError(false);
                }}
                style={styles.nextButton}>
                <Text style={styles.nextText}>
                  {index + 1} / {data.items.length} · Next ›
                </Text>
              </Pressable>
            ) : null}
          </View>
          {linkError ? (
            <Text accessibilityRole="alert" style={styles.notice}>
              Could not open the source. Please try again.
            </Text>
          ) : null}
          <Text style={styles.disclaimer}>
            General wellness information, not personal medical advice.
          </Text>
        </>
      ) : loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator accessibilityLabel="Loading health nugget" />
          <Text style={styles.body}>
            Finding a little inspiration for your health…
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.body}>
            {failed
              ? 'Health nuggets are temporarily unavailable.'
              : 'Your next health nugget is on its way.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading health nuggets"
            onPress={() => {
              void load();
            }}
            style={styles.linkButton}>
            <Text style={styles.linkText}>Try again ↻</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.blue,
      borderWidth: 2,
      borderRadius: radii.lg,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      gap: spacing.sm,
    },
    headingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    eyebrow: {
      color: colors.text,
      fontSize: 12,
      fontWeight: '900',
      letterSpacing: 0.5,
    },
    category: {
      color: colors.text,
      backgroundColor: colors.blueSoft,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: radii.pill,
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'capitalize',
    },
    title: {
      color: colors.text,
      fontSize: 19,
      lineHeight: 25,
      fontWeight: '800',
    },
    body: {color: colors.text, fontSize: 14, lineHeight: 22, flexShrink: 1},
    source: {color: colors.textSecondary, fontSize: 11, lineHeight: 16},
    notice: {color: colors.textSecondary, fontSize: 12, lineHeight: 18},
    disclaimer: {color: colors.textSecondary, fontSize: 11, lineHeight: 16},
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: spacing.sm,
    },
    linkButton: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 12,
      borderRadius: radii.md,
      backgroundColor: colors.blueSoft,
      alignSelf: 'flex-start',
    },
    linkText: {color: colors.text, fontSize: 13, fontWeight: '800'},
    nextButton: {minHeight: 44, justifyContent: 'center', paddingHorizontal: 8},
    nextText: {color: colors.text, fontSize: 12, fontWeight: '700'},
    loadingRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  });
