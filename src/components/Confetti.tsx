import React, {useEffect, useRef} from 'react';
import {Animated, Easing, StyleSheet, View} from 'react-native';

import {colors} from '../theme';

const PIECES = [
  {left: '8%', color: colors.primary, delay: 0, drift: -30},
  {left: '22%', color: colors.gold, delay: 120, drift: 24},
  {left: '38%', color: colors.blue, delay: 40, drift: -18},
  {left: '52%', color: colors.red, delay: 200, drift: 30},
  {left: '66%', color: colors.purple, delay: 80, drift: -26},
  {left: '80%', color: colors.gold, delay: 160, drift: 20},
  {left: '92%', color: colors.primary, delay: 240, drift: -12},
] as const;

function ConfettiPiece({
  left,
  color,
  delay,
  drift,
}: (typeof PIECES)[number]): JSX.Element {
  const animation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animation, {
      toValue: 1,
      duration: 1400,
      delay,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [animation, delay]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.piece,
        {left, backgroundColor: color},
        {
          opacity: animation.interpolate({
            inputRange: [0, 0.7, 1],
            outputRange: [1, 1, 0],
          }),
          transform: [
            {
              translateY: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [-20, 260],
              }),
            },
            {
              translateX: animation.interpolate({
                inputRange: [0, 1],
                outputRange: [0, drift],
              }),
            },
            {
              rotate: animation.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', drift > 0 ? '540deg' : '-540deg'],
              }),
            },
          ],
        },
      ]}
    />
  );
}

/** A light confetti drop for the celebration screen — pure RN Animated. */
export function Confetti(): JSX.Element {
  return (
    <View pointerEvents="none" style={styles.container}>
      {PIECES.map(piece => (
        <ConfettiPiece key={`${piece.left}-${piece.delay}`} {...piece} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  piece: {
    borderRadius: 3,
    height: 14,
    position: 'absolute',
    top: 0,
    width: 10,
  },
});
