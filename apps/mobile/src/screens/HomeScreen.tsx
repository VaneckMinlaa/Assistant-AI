import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  StatusBar,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { useVaneckUser } from '../auth/vaneckUser';

type Props = {
  onOpenChat: () => void;
  onOpenVoice: () => void;
  onOpenSettings: () => void;
  onOpenSos: () => void;
};

const topInset =
  (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 12) + 12;

const SHORTCUTS = [
  {
    id: 'call',
    title: 'Appeler',
    subtitle: 'Contact ou numéro',
    icon: 'call' as const,
  },
  {
    id: 'sms',
    title: 'SMS',
    subtitle: 'Message rapide',
    icon: 'chatbubble' as const,
  },
  {
    id: 'help',
    title: 'Aide',
    subtitle: 'Ce que je peux faire',
    icon: 'help-circle' as const,
  },
  {
    id: 'sos',
    title: 'Urgence',
    subtitle: 'SOS & position',
    icon: 'warning' as const,
  },
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

export function HomeScreen({
  onOpenChat,
  onOpenVoice,
  onOpenSettings,
  onOpenSos,
}: Props) {
  const { colors, radii, spacing, gradients, isDark } = useTheme();
  const { displayName, imageUrl } = useVaneckUser();
  const who = displayName || 'avec V.A.N.E.C.K.';
  const accent = isDark ? colors.accent : colors.primary;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: colors.bg },
        scroll: {
          paddingHorizontal: spacing.lg,
          paddingBottom: spacing.xxl,
        },
        topRow: {
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: spacing.md,
        },
        profileRow: {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          flex: 1,
        },
        avatar: {
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.cardSoft,
        },
        avatarFallback: {
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1,
          borderColor: colors.border,
        },
        hello: { color: colors.textMuted, fontSize: 13 },
        name: { color: colors.text, fontSize: 16, fontWeight: '700' },
        headline: {
          color: colors.text,
          fontSize: 28,
          lineHeight: 34,
          fontWeight: '800',
          marginBottom: spacing.lg,
        },
        iconBtn: {
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.cardSoft,
          borderWidth: 1,
          borderColor: colors.border,
          alignItems: 'center',
          justifyContent: 'center',
        },
        chatCard: {
          backgroundColor: colors.card,
          borderRadius: radii.lg,
          padding: spacing.lg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          marginBottom: spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
        },
        chatTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
        chatSub: {
          color: colors.textMuted,
          fontSize: 13,
          marginTop: 4,
          marginBottom: 14,
        },
        askBtn: {
          alignSelf: 'flex-start',
          backgroundColor: accent,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
        },
        askTxt: {
          color: isDark ? colors.bg : '#FFFFFF',
          fontWeight: '800',
          fontSize: 13,
        },
        row2: { flexDirection: 'row', gap: 12, marginBottom: spacing.lg },
        miniCard: {
          backgroundColor: colors.card,
          borderRadius: radii.lg,
          padding: spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          minHeight: 110,
        },
        miniIcon: {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.cardSoft,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 10,
        },
        miniTitle: { color: colors.text, fontWeight: '700', fontSize: 15 },
        miniSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
        histHead: {
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        },
        histTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
        seeAll: { color: accent, fontSize: 13, fontWeight: '600' },
        listCard: {
          backgroundColor: colors.card,
          borderRadius: radii.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
        },
        listRow: {
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 14,
          paddingVertical: 14,
          gap: 12,
        },
        listBorder: {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        listIcon: {
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.cardSoft,
          alignItems: 'center',
          justifyContent: 'center',
        },
        listTitle: { color: colors.text, fontWeight: '600', fontSize: 15 },
        listSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
      }),
    [accent, colors, isDark, radii.lg, spacing],
  );

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: topInset }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.profileRow}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={20} color={accent} />
              </View>
            )}
            <View>
              <Text style={styles.hello}>{greeting()},</Text>
              <Text style={styles.name}>{who}</Text>
            </View>
          </View>
          <Pressable onPress={onOpenSettings} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name="settings" size={22} color={accent} />
          </Pressable>
        </View>

        <Text style={styles.headline}>
          Comment puis-je{'\n'}
          {displayName ? `t’aider, ${displayName} ?` : 'vous aider aujourd’hui ?'}
        </Text>

        <Pressable onPress={onOpenChat} style={styles.chatCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.chatTitle}>Discuter avec l’assistant</Text>
            <Text style={styles.chatSub}>
              Questions, conseils, code, recherches…
            </Text>
            <View style={styles.askBtn}>
              <Ionicons
                name="chatbubbles"
                size={16}
                color={isDark ? colors.bg : '#FFFFFF'}
              />
              <Text style={styles.askTxt}>Demander</Text>
            </View>
          </View>
          <Ionicons name="chatbubbles" size={42} color={accent} />
        </Pressable>

        <View style={styles.row2}>
          <Pressable onPress={onOpenVoice} style={[styles.miniCard, { flex: 1 }]}>
            <View style={styles.miniIcon}>
              <Ionicons name="mic" size={22} color={accent} />
            </View>
            <Text style={styles.miniTitle}>Parler</Text>
            <Text style={styles.miniSub}>Échange vocal</Text>
          </Pressable>
          <Pressable onPress={onOpenSettings} style={[styles.miniCard, { flex: 1 }]}>
            <View style={styles.miniIcon}>
              <Ionicons name="settings" size={22} color={accent} />
            </View>
            <Text style={styles.miniTitle}>Réglages</Text>
            <Text style={styles.miniSub}>Permissions</Text>
          </Pressable>
        </View>

        <View style={styles.histHead}>
          <Text style={styles.histTitle}>Raccourcis</Text>
          <Pressable onPress={onOpenChat}>
            <Text style={styles.seeAll}>Tout voir</Text>
          </Pressable>
        </View>

        <View style={styles.listCard}>
          {SHORTCUTS.map((item, i) => (
            <Pressable
              key={item.id}
              onPress={() => {
                if (item.id === 'sos') onOpenSos();
                else if (
                  item.id === 'help' ||
                  item.id === 'call' ||
                  item.id === 'sms'
                )
                  onOpenChat();
              }}
              style={[
                styles.listRow,
                i < SHORTCUTS.length - 1 && styles.listBorder,
              ]}
            >
              <View style={styles.listIcon}>
                <Ionicons name={item.icon} size={20} color={accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listTitle}>{item.title}</Text>
                <Text style={styles.listSub}>{item.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
