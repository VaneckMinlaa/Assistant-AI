import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** Orbe cyan — état prêt / écoute. */
export function NeonOrb({ size = 280 }: { size?: number }) {
  const spinA = useRef(new Animated.Value(0)).current;
  const spinB = useRef(new Animated.Value(0)).current;
  const spinC = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = (v: Animated.Value, duration: number, reverse = false) =>
      Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );

    const a = loop(spinA, 14000);
    const b = loop(spinB, 9000);
    const c = loop(spinC, 18000);
    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    a.start();
    b.start();
    c.start();
    p.start();
    return () => {
      a.stop();
      b.stop();
      c.stop();
      p.stop();
    };
  }, [spinA, spinB, spinC, pulse]);

  const rot = (v: Animated.Value, reverse = false) => ({
    transform: [
      {
        rotate: v.interpolate({
          inputRange: [0, 1],
          outputRange: reverse ? ['360deg', '0deg'] : ['0deg', '360deg'],
        }),
      },
    ],
  });

  const glowScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.06],
  });
  const glowOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.7],
  });

  const ring = (diameter: number, thickness: number, color: string) => (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: diameter,
        height: diameter,
        borderRadius: diameter / 2,
        borderWidth: thickness,
        borderColor: color,
        borderStyle: 'dashed',
        opacity: 0.85,
      }}
    />
  );

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.glow,
          {
            width: size * 0.72,
            height: size * 0.72,
            borderRadius: size,
            opacity: glowOpacity,
            transform: [{ scale: glowScale }],
          },
        ]}
      />
      <LinearGradient
        colors={['rgba(64,145,108,0.4)', 'rgba(0,0,0,0)', 'rgba(116,198,157,0.25)']}
        style={[
          styles.core,
          {
            width: size * 0.42,
            height: size * 0.42,
            borderRadius: size,
          },
        ]}
      />
      <Animated.View style={[styles.layer, rot(spinA)]}>
        {ring(size * 0.95, 1.5, 'rgba(64,145,108,0.55)')}
        {ring(size * 0.78, 1, 'rgba(149,213,178,0.35)')}
      </Animated.View>
      <Animated.View style={[styles.layer, rot(spinB, true)]}>
        {ring(size * 0.86, 2, 'rgba(45,106,79,0.7)')}
        <View
          style={{
            position: 'absolute',
            width: size * 0.86,
            height: size * 0.86,
            borderRadius: size,
            borderWidth: 1,
            borderColor: 'transparent',
            borderTopColor: 'rgba(183,228,199,0.95)',
            borderRightColor: 'rgba(64,145,108,0.4)',
          }}
        />
      </Animated.View>
      <Animated.View style={[styles.layer, rot(spinC)]}>
        {ring(size * 0.62, 1.5, 'rgba(116,198,157,0.5)')}
        <View
          style={{
            position: 'absolute',
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: '#4FC3F7',
            top: size * 0.12,
            shadowColor: '#4FC3F7',
            shadowOpacity: 0.9,
            shadowRadius: 8,
            elevation: 6,
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    backgroundColor: 'rgba(64,145,108,0.22)',
  },
  core: {
    position: 'absolute',
  },
});
