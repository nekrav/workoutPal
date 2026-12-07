import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import type {ImageSourcePropType} from 'react-native';

export type NavigationIconName =
  | 'home'
  | 'plans'
  | 'library'
  | 'reminders'
  | 'stats'
  | 'ranks';

// Original SVG masters are in design/navigation-icons. Density-specific PNGs
// keep the artwork identical across platforms without a native SVG dependency.
const artwork: Record<
  NavigationIconName,
  {
    inactive: ImageSourcePropType;
    active: ImageSourcePropType;
  }
> = {
  home: {
    inactive: require('../assets/navigation/home.png'),
    active: require('../assets/navigation/home-active.png'),
  },
  plans: {
    inactive: require('../assets/navigation/plans.png'),
    active: require('../assets/navigation/plans-active.png'),
  },
  library: {
    inactive: require('../assets/navigation/library.png'),
    active: require('../assets/navigation/library-active.png'),
  },
  reminders: {
    inactive: require('../assets/navigation/reminders.png'),
    active: require('../assets/navigation/reminders-active.png'),
  },
  stats: {
    inactive: require('../assets/navigation/stats.png'),
    active: require('../assets/navigation/stats-active.png'),
  },
  ranks: {
    inactive: require('../assets/navigation/ranks.png'),
    active: require('../assets/navigation/ranks-active.png'),
  },
};

/** Decorative artwork: the parent tab owns its label and selected state. */
export function NavigationIcon({
  name,
  active,
}: {
  name: NavigationIconName;
  active: boolean;
}): JSX.Element {
  const state = active ? 'active' : 'inactive';
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.frame}>
      <Image
        accessible={false}
        testID={`navigation-icon-${name}-${state}`}
        source={artwork[name][state]}
        resizeMode="contain"
        fadeDuration={0}
        style={styles.artwork}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 28,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artwork: {width: 24, height: 24},
});
