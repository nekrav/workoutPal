import React from 'react';
import {Image, StyleSheet} from 'react-native';

/** Decorative Daily Spark mark; adjacent text supplies the accessible name. */
export function BrandMark({size = 36}: {size?: number}): JSX.Element {
  return (
    <Image
      source={require('../assets/brand/daily-spark.png')}
      style={[styles.mark, {width: size, height: size}]}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
      testID="repbreak-brand-mark"
    />
  );
}

const styles = StyleSheet.create({
  mark: {width: 36, height: 36},
});
