import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Easing,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  requestRecordingPermissionsAsync,
} from 'expo-audio';
import { mistralTranscribe, isCloudVoiceConfigured } from '@vaneck/voice';
import { useAgentContext } from '../agent/AgentProvider';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  onBack: () => void;
  onOpenKeyboard: () => void;
  onOpenSettings: () => void;
};

type Mode = 'idle' | 'listening' | 'thinking' | 'speaking';

type Recorder = {
  uri: string | null;
  prepareToRecordAsync: () => Promise<void>;
  record: () => void;
  stop: () => Promise<void>;
  getStatus: () => { metering?: number };
};

function dbToLevel(metering?: number): number {
  if (metering == null || Number.isNaN(metering)) return 0.15;
  return Math.min(1, Math.max(0.08, (metering + 50) / 50));
}

export function VoiceScreen({ onBack, onOpenKeyboard, onOpenSettings }: Props) {
  const { colors, spacing, gradients, isDark } = useTheme();
  const { send, busy, messages } = useAgentContext();
  const [mode, setMode] = useState<Mode>('idle');
  const [level, setLevel] = useState(0.12);
  const [statusLine, setStatusLine] = useState('');
  const recorderRef = useRef<Recorder | null>(null);
  const meterTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdRef = useRef(false);

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const accent = isDark ? colors.accent : colors.primary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: colors.bg },
        topBar: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.md,
          paddingTop:
            spacing.sm +
            (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 8),
        },
        topBtn: {
          width: 40,
          height: 40,
          alignItems: 'center',
          justifyContent: 'center',
        },
        topTitle: {
          color: colors.text,
          fontSize: 17,
          fontWeight: '700',
        },
        statusTop: {
          textAlign: 'center',
          color: colors.textMuted,
          fontSize: 13,
          marginTop: spacing.md,
          paddingHorizontal: 24,
        },
        waveWrap: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 12,
        },
        waveRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          height: 120,
        },
        centerLine: {
          textAlign: 'center',
          color: colors.text,
          fontSize: 18,
          fontWeight: '600',
          paddingHorizontal: 28,
          marginBottom: 8,
        },
        reply: {
          textAlign: 'center',
          color: colors.textMuted,
          fontSize: 13,
          lineHeight: 18,
          paddingHorizontal: 28,
          minHeight: 52,
        },
        bottom: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 40,
          paddingBottom: 36,
          paddingTop: 12,
        },
        sideBtn: {
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: colors.card,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.border,
        },
        micBtn: {
          width: 78,
          height: 78,
          borderRadius: 39,
          backgroundColor: colors.mic,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.mic,
          shadowOpacity: 0.55,
          shadowRadius: 16,
          elevation: 10,
        },
        micBtnLive: {
          backgroundColor: accent,
          transform: [{ scale: 1.06 }],
        },
      }),
    [accent, colors, spacing.md, spacing.sm],
  );

  useEffect(() => {
    if (busy && mode !== 'listening') setMode('thinking');
  }, [busy, mode]);

  const stopMeter = () => {
    if (meterTimer.current) {
      clearInterval(meterTimer.current);
      meterTimer.current = null;
    }
  };

  const startListening = async () => {
    if (busy || holdRef.current) return;
    holdRef.current = true;
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setStatusLine('Autorisez le micro dans Réglages');
        holdRef.current = false;
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        shouldRouteThroughEarpiece: false,
      });
      const recorder = new AudioModule.AudioRecorder({
        ...RecordingPresets.HIGH_QUALITY,
        isMeteringEnabled: true,
      }) as unknown as Recorder;
      await recorder.prepareToRecordAsync();
      recorder.record();
      recorderRef.current = recorder;
      setMode('listening');
      setStatusLine('Allez-y, je vous écoute…');
      stopMeter();
      meterTimer.current = setInterval(() => {
        try {
          setLevel(dbToLevel(recorder.getStatus().metering));
        } catch {
          setLevel((v) => Math.min(0.9, v * 0.85 + 0.1));
        }
      }, 60);
    } catch (e) {
      holdRef.current = false;
      setMode('idle');
      setStatusLine(e instanceof Error ? e.message : 'Micro indisponible');
    }
  };

  const stopListeningAndSend = async () => {
    if (!holdRef.current && !recorderRef.current) return;
    holdRef.current = false;
    stopMeter();
    const recorder = recorderRef.current;
    recorderRef.current = null;
    try {
      if (!recorder) {
        setMode('idle');
        return;
      }
      await recorder.stop();
      const uri = recorder.uri;
      setMode('thinking');
      setStatusLine('Transcription…');
      let text = '';
      if (uri && isCloudVoiceConfigured()) {
        text = await mistralTranscribe(uri);
      }
      if (!text.trim()) {
        setMode('idle');
        setStatusLine('Rien entendu — réessayez');
        return;
      }
      setMode('speaking');
      setStatusLine('');
      await send(text.trim());
      setMode('idle');
    } catch (e) {
      setMode('idle');
      setStatusLine(e instanceof Error ? e.message.slice(0, 80) : 'Erreur vocale');
    }
  };

  const centerCopy =
    mode === 'listening'
      ? 'Allez-y, je vous écoute…'
      : mode === 'thinking'
        ? 'Je réfléchis…'
        : mode === 'speaking'
          ? 'Voici ma réponse'
          : 'Je suis là pour vous aider aujourd’hui';

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />

      <View style={styles.topBar}>
        <Pressable onPress={onBack} style={styles.topBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.topTitle}>Parler à l’IA</Text>
        <Pressable onPress={onOpenSettings} style={styles.topBtn} hitSlop={8}>
          <Ionicons name="ellipsis-horizontal" size={22} color={colors.text} />
        </Pressable>
      </View>

      <Text style={styles.statusTop}>
        {statusLine ||
          (mode === 'idle'
            ? 'Maintenez le micro pour parler'
            : centerCopy)}
      </Text>

      <View style={styles.waveWrap}>
        <VoiceWave
          level={mode === 'thinking' ? 0.55 : level}
          active={mode !== 'idle'}
          waveColors={gradients.wave}
          styles={styles}
        />
      </View>

      <Text style={styles.centerLine}>{centerCopy}</Text>

      {lastAssistant && mode !== 'listening' ? (
        <Text style={styles.reply} numberOfLines={3}>
          {lastAssistant.content.replace(/\*\*/g, '').slice(0, 140)}
        </Text>
      ) : (
        <View style={{ height: 52 }} />
      )}

      <View style={styles.bottom}>
        <Pressable onPress={onOpenKeyboard} style={styles.sideBtn}>
          <Ionicons name="flash-outline" size={22} color={colors.textMuted} />
        </Pressable>

        <Pressable
          onPressIn={() => void startListening()}
          onPressOut={() => void stopListeningAndSend()}
          style={[styles.micBtn, mode === 'listening' && styles.micBtnLive]}
        >
          <Ionicons
            name={mode === 'listening' ? 'mic' : 'mic-outline'}
            size={32}
            color={isDark ? colors.bg : '#FFFFFF'}
          />
        </Pressable>

        <Pressable onPress={onBack} style={styles.sideBtn}>
          <Ionicons name="close" size={24} color={colors.textMuted} />
        </Pressable>
      </View>
    </View>
  );
}

function VoiceWave({
  level,
  active,
  waveColors,
  styles,
}: {
  level: number;
  active: boolean;
  waveColors: string[];
  styles: { waveRow: object };
}) {
  const bars = 28;
  const anims = useRef(
    Array.from({ length: bars }, () => new Animated.Value(0.25)),
  ).current;

  useEffect(() => {
    const loops = anims.map((v, i) => {
      const target = active
        ? 0.25 + ((Math.sin(i * 0.7) + 1) / 2) * 0.45 + level * 0.45
        : 0.2 + (i % 3) * 0.05;
      return Animated.loop(
        Animated.sequence([
          Animated.timing(v, {
            toValue: Math.min(1, target),
            duration: 280 + (i % 5) * 40,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(v, {
            toValue: Math.max(0.12, target * 0.4),
            duration: 280 + (i % 4) * 50,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ]),
      );
    });
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [anims, level, active]);

  return (
    <View style={styles.waveRow}>
      {anims.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            width: 6,
            borderRadius: 4,
            marginHorizontal: 2,
            backgroundColor: waveColors[i % waveColors.length],
            height: v.interpolate({
              inputRange: [0, 1],
              outputRange: [16, 110],
            }),
            opacity: 0.75 + (i % 3) * 0.08,
          }}
        />
      ))}
    </View>
  );
}
