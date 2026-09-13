import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Easing } from 'react-native';

type Props = {
  active?: boolean;
  size?: number;
  color?: string;
};

/** Anneaux / smoke cyan façon UI voice premium. */
export function VoiceWaveform({
  active = false,
  size = 280,
  color = '#4FC3F7',
}: Props) {
  const a1 = useRef(new Animated.Value(0)).current;
  const a2 = useRef(new Animated.Value(0)).current;
  const a3 = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spin = (v: Animated.Value, duration: number) =>
      Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );

    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: active ? 900 : 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: active ? 900 : 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const s1 = spin(a1, active ? 6000 : 14000);
    const s2 = spin(a2, active ? 9000 : 18000);
    const s3 = spin(a3, active ? 12000 : 22000);
    s1.start();
    s2.start();
    s3.start();
    p.start();
    return () => {
      s1.stop();
      s2.stop();
      s3.stop();
      p.stop();
    };
  }, [a1, a2, a3, pulse, active]);

  const ring = (
    anim: Animated.Value,
    dim: number,
    opacity: number,
    border: number,
  ) => {
    const rotate = anim.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '360deg'],
    });
    const scale = pulse.interpolate({
      inputRange: [0, 1],
      outputRange: [1, active ? 1.08 : 1.03],
    });
    return (
      <Animated.View
        style={[
          styles.ring,
          {
            width: dim,
            height: dim,
            borderRadius: dim / 2,
            borderColor: color,
            borderWidth: border,
            opacity,
            transform: [{ rotate }, { scale }],
          },
        ]}
      />
    );
  };

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <View
        style={[
          styles.glow,
          {
            width: size * 0.7,
            height: size * 0.7,
            borderRadius: size,
            backgroundColor: color,
            opacity: active ? 0.22 : 0.1,
          },
        ]}
      />
      {ring(a1, size * 0.92, active ? 0.55 : 0.25, 1.5)}
      {ring(a2, size * 0.72, active ? 0.4 : 0.18, 1)}
      {ring(a3, size * 0.52, active ? 0.7 : 0.3, 2)}
      <View
        style={[
          styles.core,
          {
            width: size * 0.18,
            height: size * 0.18,
            borderRadius: size,
            backgroundColor: color,
            opacity: active ? 0.95 : 0.45,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
  },
  ring: {
    position: 'absolute',
    borderStyle: 'solid',
  },
  core: {
    position: 'absolute',
  },
});
