import React, { useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  Pressable,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '../theme/tokens';

type Props = {
  onFinished: () => void;
};

const SLIDES = [
  {
    title: 'Bienvenue. Libérez votre quotidien avec l’IA.',
    body: 'V.A.N.E.C.K. vous écoute, répond et agit sur votre téléphone — appels, messages, conseils.',
  },
  {
    title: 'Parlez ou écrivez, comme avec un proche.',
    body: 'Posez une question, demandez une blague, ou dites « appelle Maman ». Il comprend le contexte.',
  },
  {
    title: 'Vous restez maître de vos permissions.',
    body: 'Contacts, micro, SMS… chaque accès se demande clairement. Rien ne part sans votre accord.',
  },
];

// eslint-disable-next-line @typescript-eslint/no-require-imports
const ROBOT = require('../../assets/vaneck-robot-welcome.png');

const BLUE = {
  deep: '#0B1220',
  card: '#80DFFF',
  text: '#0B1220',
};

const topInset =
  Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 44;
const bottomInset = Platform.OS === 'android' ? 20 : 28;

export function OnboardingScreen({ onFinished }: Props) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  const next = () => {
    if (last) onFinished();
    else setIndex((i) => i + 1);
  };

  return (
    <View style={styles.root}>
      <ImageBackground
        source={ROBOT}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            'rgba(11,18,32,0.25)',
            'rgba(11,18,32,0.15)',
            'rgba(11,18,32,0.45)',
            'rgba(11,18,32,0.88)',
          ]}
          locations={[0, 0.35, 0.62, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.spacer} />

        <View style={[styles.card, { paddingBottom: spacing.xl + bottomInset }]}>
          <Text style={styles.cardTitle}>{slide.title}</Text>
          <Text style={styles.cardBody}>{slide.body}</Text>

          <View style={styles.navRow}>
            <Pressable onPress={onFinished} style={styles.skipBtn}>
              <Text style={styles.skipTxt}>Passer</Text>
            </Pressable>

            <View style={styles.dots}>
              {SLIDES.map((_, i) => (
                <View
                  key={i}
                  style={[styles.dot, i === index && styles.dotActive]}
                />
              ))}
            </View>

            <Pressable onPress={next} style={styles.nextBtn} accessibilityLabel="Suivant">
              <Ionicons
                name={last ? 'checkmark' : 'chevron-forward'}
                size={22}
                color={BLUE.deep}
              />
            </Pressable>
          </View>
        </View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BLUE.deep, paddingTop: 0 },
  spacer: { flex: 1, minHeight: topInset },
  card: {
    backgroundColor: BLUE.card,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    minHeight: 240,
  },
  cardTitle: {
    color: BLUE.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    marginBottom: 10,
  },
  cardBody: {
    color: 'rgba(11,18,32,0.72)',
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 28,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipBtn: {
    backgroundColor: BLUE.deep,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  skipTxt: { color: '#F4FBFD', fontWeight: '700', fontSize: 13 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(11,18,32,0.25)',
  },
  dotActive: {
    width: 18,
    backgroundColor: BLUE.deep,
  },
  nextBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F4FBFD',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
