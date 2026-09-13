import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  FlatList,
  Alert,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ChatBubble } from '../components/ChatBubble';
import { ConfirmModal } from '../components/ConfirmModal';
import { TypingIndicator } from '../components/TypingIndicator';
import { useAgentContext } from '../agent/AgentProvider';
import { useTheme } from '../theme/ThemeProvider';

type Props = {
  onBack?: () => void;
};

const topInset =
  (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 12) + 8;
const bottomInset = Platform.OS === 'android' ? 20 : 28;

const QUICK: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  prompt: string;
}[] = [
  { label: 'Aide', icon: 'help-circle', prompt: 'aide' },
  { label: 'Appeler', icon: 'call', prompt: 'appelle ' },
  { label: 'SMS', icon: 'chatbubble', prompt: 'envoie un SMS à Paul : bonjour' },
  {
    label: 'Mobile Money',
    icon: 'cash',
    prompt: 'envoie 5000 FCFA à Paul',
  },
  {
    label: 'WhatsApp',
    icon: 'logo-whatsapp',
    prompt: 'envoie un WhatsApp à Paul : salut',
  },
  { label: 'Ouvrir WA', icon: 'open', prompt: 'ouvre WhatsApp' },
  { label: 'Wi‑Fi', icon: 'wifi', prompt: 'active le wifi' },
];

export function ChatScreen({ onBack }: Props = {}) {
  const { colors, gradients, isDark } = useTheme();
  const {
    messages,
    busy,
    listening,
    send,
    confirm,
    answerConfirm,
    startVoice,
    stopVoice,
    cloudVoice,
  } = useAgentContext();
  const [message, setMessage] = useState('');
  const [inputH, setInputH] = useState(48);
  const listRef = useRef<FlatList>(null);
  const showChat = messages.length > 0;
  const accent = isDark ? colors.accent : colors.primary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: colors.bg },
        hero: {
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 28,
        },
        backBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 12,
          paddingVertical: 8,
        },
        backBtnHero: {
          position: 'absolute',
          top: 0,
          left: 8,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 8,
        },
        backTxt: {
          color: colors.text,
          fontSize: 15,
          fontWeight: '600',
        },
        title: {
          color: colors.text,
          fontSize: 36,
          fontWeight: '700',
          letterSpacing: 1,
          textAlign: 'center',
        },
        subtitle: {
          marginTop: 10,
          color: accent,
          fontSize: 15,
          lineHeight: 22,
          textAlign: 'center',
          maxWidth: 320,
        },
        bottomBlock: {
          width: '100%',
          paddingHorizontal: 16,
        },
        inputCard: {
          backgroundColor: colors.card,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(125, 211, 234, 0.28)' : colors.border,
          overflow: 'hidden',
        },
        textarea: {
          width: '100%',
          paddingHorizontal: 16,
          paddingTop: 14,
          paddingBottom: 8,
          color: colors.text,
          fontSize: 15,
          lineHeight: 22,
          textAlignVertical: 'top',
        },
        footerRow: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 12,
          paddingBottom: 12,
          paddingTop: 4,
        },
        iconBtn: {
          width: 40,
          height: 40,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: isDark
            ? 'rgba(79, 195, 247, 0.18)'
            : 'rgba(26, 143, 168, 0.12)',
        },
        sendBtn: {
          width: 40,
          height: 40,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
        },
        sendOff: {
          backgroundColor: isDark
            ? 'rgba(51, 65, 85, 0.85)'
            : colors.cardSoft,
        },
        sendOn: {
          backgroundColor: accent,
        },
        quickRow: {
          flexDirection: 'row',
          flexWrap: 'nowrap',
          gap: 10,
          paddingTop: 16,
          paddingBottom: 4,
          paddingRight: 8,
        },
        quickChip: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingVertical: 10,
          paddingHorizontal: 14,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.card,
        },
        quickLabel: {
          color: accent,
          fontSize: 12,
          fontWeight: '500',
        },
      }),
    [accent, colors, isDark],
  );

  const adjustHeight = useCallback((h: number) => {
    setInputH(Math.max(48, Math.min(h, 150)));
  }, []);

  const submit = (text?: string) => {
    const t = (text ?? message).trim();
    if (!t || busy) return;
    setMessage('');
    setInputH(48);
    void send(t);
  };

  const onMic = () => {
    if (listening) {
      void stopVoice();
      return;
    }
    if (cloudVoice) {
      void startVoice();
      return;
    }
    Alert.alert(
      'Dictée V.A.N.E.C.K.',
      'Sans clé Mistral : démo locale uniquement.',
      [
        {
          text: 'Démo',
          onPress: () => {
            void (async () => {
              await startVoice();
              await stopVoice(
                'envoie 5000 FCFA à Paul et dis-lui que c’est pour son anniversaire',
              );
            })();
          },
        },
        { text: 'Annuler', style: 'cancel' },
      ],
    );
  };

  const canSend = message.trim().length > 0 && !busy;

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={gradients.screen}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <KeyboardAvoidingView
        style={{ flex: 1, paddingTop: topInset }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {showChat || busy ? (
          <>
            {onBack ? (
              <Pressable
                onPress={onBack}
                style={styles.backBtn}
                accessibilityLabel="Retour"
              >
                <Ionicons name="chevron-back" size={22} color={colors.text} />
                <Text style={styles.backTxt}>Accueil</Text>
              </Pressable>
            ) : null}
            <FlatList
              ref={listRef}
              style={{ flex: 1 }}
              data={messages}
              keyExtractor={(m) => m.id}
              contentContainerStyle={{ paddingVertical: 8, paddingHorizontal: 8 }}
              onContentSizeChange={() =>
                listRef.current?.scrollToEnd({ animated: true })
              }
              renderItem={({ item }) => (
                <ChatBubble
                  role={item.role}
                  content={item.content}
                  meta={item.meta}
                />
              )}
              ListFooterComponent={
                busy ? (
                  <TypingIndicator
                    label={
                      listening
                        ? 'Écoute…'
                        : 'V.A.N.E.C.K. est en train d’écrire…'
                    }
                  />
                ) : null
              }
            />
          </>
        ) : (
          <View style={styles.hero}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                style={styles.backBtnHero}
                accessibilityLabel="Retour"
              >
                <Ionicons name="chevron-back" size={22} color={colors.text} />
                <Text style={styles.backTxt}>Accueil</Text>
              </Pressable>
            ) : null}
            <Text style={styles.title}>V.A.N.E.C.K.</Text>
            <Text style={styles.subtitle}>
              Votre grand frère numérique — tapez ou parlez ci‑dessous.
            </Text>
          </View>
        )}

        <View style={[styles.bottomBlock, { paddingBottom: bottomInset }]}>
          <View style={styles.inputCard}>
            <TextInput
              value={message}
              onChangeText={setMessage}
              onContentSizeChange={(e) =>
                adjustHeight(e.nativeEvent.contentSize.height)
              }
              placeholder="Écrivez votre demande…"
              placeholderTextColor={colors.textMuted}
              multiline
              editable={!busy}
              style={[styles.textarea, { height: inputH }]}
              onSubmitEditing={() => submit()}
            />

            <View style={styles.footerRow}>
              <Pressable
                onPress={onMic}
                style={styles.iconBtn}
                disabled={busy && !listening}
                accessibilityLabel={listening ? 'Arrêter' : 'Micro'}
              >
                <Ionicons
                  name={listening ? 'stop' : 'mic'}
                  size={20}
                  color={colors.text}
                />
              </Pressable>

              <Pressable
                onPress={() => submit()}
                disabled={!canSend}
                style={[styles.sendBtn, canSend ? styles.sendOn : styles.sendOff]}
                accessibilityLabel="Envoyer"
              >
                <Ionicons
                  name="arrow-up"
                  size={20}
                  color={canSend ? (isDark ? colors.bg : '#FFFFFF') : colors.textMuted}
                />
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.quickRow}
          >
            {QUICK.map((q) => (
              <Pressable
                key={q.label}
                onPress={() => {
                  if (q.label === 'Appeler') {
                    setMessage('appelle ');
                    setInputH(48);
                    return;
                  }
                  submit(q.prompt);
                }}
                style={({ pressed }) => [
                  styles.quickChip,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Ionicons name={q.icon} size={16} color={accent} />
                <Text style={styles.quickLabel}>{q.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={!!confirm}
        summary={confirm?.summary ?? ''}
        onConfirm={() => answerConfirm(true)}
        onCancel={() => answerConfirm(false)}
      />
    </View>
  );
}
