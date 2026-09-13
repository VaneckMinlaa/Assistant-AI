import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';

type Mode = 'idle' | 'listening' | 'thinking' | 'speaking';

type Props = {
  size?: number;
  /** 0–1 niveau micro / énergie */
  level?: number;
  mode?: Mode;
};

/**
 * Orbe « light painting » néon — sans react-native-svg (compatible Expo Go).
 * Réagit au volume de la voix via `level`.
 */
export function VoiceFluxOrb({
  size = 320,
  level = 0,
  mode = 'idle',
}: Props) {
  const spin = useRef(new Animated.Value(0)).current;
  const spin2 = useRef(new Animated.Value(0)).current;
  const spin3 = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;
  const clamped = Math.min(1, Math.max(0, level));

  const speedMul =
    mode === 'listening'
      ? 1.9 + clamped
      : mode === 'thinking'
        ? 2.8
        : mode === 'speaking'
          ? 1.5
          : 0.65;

  useEffect(() => {
    spin.setValue(0);
    spin2.setValue(0);
    spin3.setValue(0);

    const mk = (v: Animated.Value, baseMs: number) =>
      Animated.loop(
        Animated.timing(v, {
          toValue: 1,
          duration: Math.max(1600, baseMs / speedMul),
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );

    const a = mk(spin, 11000);
    const b = mk(spin2, 7500);
    const c = mk(spin3, 15000);
    const breatheMs =
      mode === 'listening' ? 550 : mode === 'speaking' ? 900 : 1500;
    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, {
          toValue: 1,
          duration: breatheMs,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathe, {
          toValue: 0,
          duration: breatheMs,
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
  }, [spin, spin2, spin3, breathe, speedMul, mode]);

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

  const scale = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0.97 + clamped * 0.03, 1.05 + clamped * 0.14],
  });

  const rings = [
    { d: 0.92, w: 1.5 + clamped * 2, color: 'rgba(64,145,108,0.55)', dash: true },
    { d: 0.84, w: 2 + clamped * 2.2, color: 'rgba(45,106,79,0.7)', dash: false },
    { d: 0.76, w: 1.2 + clamped, color: 'rgba(116,198,157,0.45)', dash: true },
    { d: 0.68, w: 2.5 + clamped * 1.5, color: 'rgba(149,213,178,0.55)', dash: false },
    { d: 0.58, w: 1.5 + clamped, color: 'rgba(27,67,50,0.6)', dash: true },
    { d: 0.48, w: 1 + clamped, color: 'rgba(64,145,108,0.35)', dash: true },
  ];

  return (
    <Animated.View
      style={[
        styles.wrap,
        { width: size, height: size, transform: [{ scale }] },
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width: size * (0.5 + clamped * 0.3),
            height: size * (0.5 + clamped * 0.3),
            borderRadius: size,
            opacity: 0.2 + clamped * 0.5,
          },
        ]}
      />

      <View
        style={[
          styles.core,
          {
            width: size * (0.28 + clamped * 0.08),
            height: size * (0.28 + clamped * 0.08),
            borderRadius: size,
            opacity: 0.35 + clamped * 0.4,
          },
        ]}
      />

      <Animated.View style={[styles.layer, rot(spin)]}>
        {rings.slice(0, 2).map((r, i) => (
          <Ring key={`a${i}`} size={size} {...r} />
        ))}
        <HotSpot size={size} offset={0.12} />
      </Animated.View>

      <Animated.View style={[styles.layer, rot(spin2, true)]}>
        {rings.slice(2, 4).map((r, i) => (
          <Ring key={`b${i}`} size={size} {...r} />
        ))}
        <ArcSweep size={size} level={clamped} />
      </Animated.View>

      <Animated.View style={[styles.layer, rot(spin3)]}>
        {rings.slice(4).map((r, i) => (
          <Ring key={`c${i}`} size={size} {...r} />
        ))}
        <HotSpot size={size} offset={0.18} bright />
      </Animated.View>
    </Animated.View>
  );
}

function Ring({
  size,
  d,
  w,
  color,
  dash,
}: {
  size: number;
  d: number;
  w: number;
  color: string;
  dash: boolean;
}) {
  const dim = size * d;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        borderWidth: w,
        borderColor: color,
        borderStyle: dash ? 'dashed' : 'solid',
        // faux « trails » : côtés partiellement transparents
        borderTopColor: color,
        borderRightColor: color.replace(/[\d.]+\)$/, '0.15)'),
        borderBottomColor: color.replace(/[\d.]+\)$/, '0.05)'),
        borderLeftColor: color.replace(/[\d.]+\)$/, '0.35)'),
      }}
    />
  );
}

function HotSpot({
  size,
  offset,
  bright,
}: {
  size: number;
  offset: number;
  bright?: boolean;
}) {
  const s = bright ? 12 : 8;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: size * offset,
        width: s,
        height: s,
        borderRadius: s / 2,
        backgroundColor: bright ? '#B9E8F7' : '#4FC3F7',
        shadowColor: '#4FC3F7',
        shadowOpacity: 0.95,
        shadowRadius: bright ? 14 : 8,
        elevation: 6,
      }}
    />
  );
}

function ArcSweep({ size, level }: { size: number; level: number }) {
  const dim = size * 0.72;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        borderWidth: 2 + level * 2.5,
        borderColor: 'transparent',
        borderTopColor: 'rgba(183,228,199,0.95)',
        borderRightColor: 'rgba(64,145,108,0.45)',
        opacity: 0.65 + level * 0.35,
      }}
    />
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
  halo: {
    position: 'absolute',
    backgroundColor: 'rgba(64,145,108,0.28)',
  },
  core: {
    position: 'absolute',
    backgroundColor: 'rgba(45,106,79,0.45)',
  },
});
