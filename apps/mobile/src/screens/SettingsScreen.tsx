import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Linking,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { VaneckA11y, isNativeA11yAvailable } from '@vaneck/native-a11y';
import { isCloudChatConfigured } from '@vaneck/llm';
import { isCloudVoiceConfigured } from '@vaneck/voice';
import { useTheme } from '../theme/ThemeProvider';
import { useAgentContext } from '../agent/AgentProvider';
import { isClerkConfigured } from '../auth/clerkConfig';
import { AccountSection } from '../auth/AccountSection';
import {
  type AppPermissionId,
  type PermissionStatus,
  checkAllPermissions,
  requestAllRuntimePermissions,
  requestPermission,
} from '../permissions/requestAppPermissions';

type Props = {
  onBack: () => void;
};

type IconName = keyof typeof Ionicons.glyphMap;

type PermRow = {
  id: AppPermissionId;
  icon: IconName;
  title: string;
};

const PERMS: PermRow[] = [
  { id: 'contacts', icon: 'people-outline', title: 'Contacts' },
  { id: 'phone', icon: 'call-outline', title: 'Téléphone' },
  { id: 'sms', icon: 'chatbubble-outline', title: 'SMS' },
  { id: 'microphone', icon: 'mic-outline', title: 'Microphone' },
  { id: 'location', icon: 'location-outline', title: 'Position' },
  { id: 'accessibility', icon: 'accessibility-outline', title: 'Accessibilité' },
];

function permValue(
  id: AppPermissionId,
  status: PermissionStatus,
  a11yOn: boolean,
): string {
  if (id === 'accessibility') {
    if (!isNativeA11yAvailable()) return 'Indispo.';
    return a11yOn ? 'Activé' : 'À activer';
  }
  if (status === 'granted') return 'Autorisé';
  if (status === 'blocked') return 'Bloqué';
  return 'Autoriser';
}

export function SettingsScreen({ onBack }: Props) {
  const { spacing, radii, toggleDark, isDark, colors } = useTheme();
  const { ttsEnabled, setTtsEnabled } = useAgentContext();
  const [statuses, setStatuses] = useState<Record<string, PermissionStatus>>({});
  const [a11yOn, setA11yOn] = useState(false);
  const [askingId, setAskingId] = useState<AppPermissionId | null>(null);
  const [askingAll, setAskingAll] = useState(false);

  const refresh = useCallback(async () => {
    const [runtime, a11y] = await Promise.all([
      checkAllPermissions(),
      Promise.race([
        VaneckA11y.isAccessibilityEnabled(),
        new Promise<boolean>((r) => setTimeout(() => r(false), 400)),
      ]),
    ]);
    setA11yOn(a11y);
    setStatuses({
      ...runtime,
      accessibility: a11y ? 'granted' : 'denied',
    });
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const onAskOne = async (id: AppPermissionId) => {
    if (askingId || askingAll) return;
    if (id === 'accessibility') {
      void VaneckA11y.openAccessibilitySettings();
      return;
    }
    setAskingId(id);
    try {
      const result = await requestPermission(id);
      if (result === 'blocked') {
        try {
          await Linking.openSettings();
        } catch {
          // ignore
        }
      }
      await refresh();
    } finally {
      setAskingId(null);
    }
  };

  const cardBg = colors.card;
  const pageBg = colors.bg;
  const titleColor = colors.text;
  const muted = colors.textMuted;
  const iconColor = isDark ? colors.accent : colors.primary;
  const rowBorder = colors.border;
  const chevron = colors.textMuted;
  const valueColor = colors.textMuted;

  return (
    <View style={{ flex: 1, backgroundColor: pageBg }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop:
            spacing.lg +
            (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 12),
          paddingBottom: spacing.xxl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable onPress={onBack} hitSlop={12} style={styles.backHit}>
            <Ionicons name="chevron-back" size={24} color={titleColor} />
          </Pressable>
          <Text style={[styles.screenTitle, { color: titleColor }]}>Réglages</Text>
          <View style={{ width: 36 }} />
        </View>

        {isClerkConfigured() ? (
          <AccountSection
            cardBg={cardBg}
            titleColor={titleColor}
            muted={muted}
            radius={radii.lg}
          />
        ) : null}

        <SectionLabel label="Assistant" color={muted} />
        <Card bg={cardBg} radius={radii.lg}>
          <SettingsRow
            icon="volume-high-outline"
            title="Réponses vocales"
            value={ttsEnabled ? 'Activé' : 'Désactivé'}
            onPress={() => setTtsEnabled(!ttsEnabled)}
            titleColor={titleColor}
            valueColor={valueColor}
            iconColor={iconColor}
            chevronColor={chevron}
            borderColor={rowBorder}
            showBorder
          />
          <SettingsRow
            icon="chatbubbles-outline"
            title="Conversation"
            value={isCloudChatConfigured() ? 'Connectée' : 'Hors ligne'}
            titleColor={titleColor}
            valueColor={valueColor}
            iconColor={iconColor}
            chevronColor={chevron}
            borderColor={rowBorder}
            showBorder
            hideChevron
          />
          <SettingsRow
            icon="mic-outline"
            title="Reconnaissance vocale"
            value={isCloudVoiceConfigured() ? 'Prête' : 'Non configurée'}
            titleColor={titleColor}
            valueColor={valueColor}
            iconColor={iconColor}
            chevronColor={chevron}
            borderColor={rowBorder}
            showBorder={false}
            hideChevron
          />
        </Card>

        <SectionLabel label="Préférences" color={muted} />
        <Card bg={cardBg} radius={radii.lg}>
          <SettingsRow
            icon={isDark ? 'moon-outline' : 'sunny-outline'}
            title="Thème"
            value={isDark ? 'Sombre' : 'Clair'}
            onPress={toggleDark}
            titleColor={titleColor}
            valueColor={valueColor}
            iconColor={iconColor}
            chevronColor={chevron}
            borderColor={rowBorder}
            showBorder={false}
          />
        </Card>

        <SectionLabel label="Autorisations" color={muted} />
        <Card bg={cardBg} radius={radii.lg}>
          {PERMS.map((p, idx) => {
            const status =
              p.id === 'accessibility'
                ? a11yOn
                  ? 'granted'
                  : (statuses.accessibility ?? 'denied')
                : (statuses[p.id] ?? 'denied');
            const busy = askingId === p.id;
            return (
              <SettingsRow
                key={p.id}
                icon={p.icon}
                title={p.title}
                value={busy ? '…' : permValue(p.id, status, a11yOn)}
                onPress={() => void onAskOne(p.id)}
                titleColor={titleColor}
                valueColor={valueColor}
                iconColor={iconColor}
                chevronColor={chevron}
                borderColor={rowBorder}
                showBorder={idx < PERMS.length - 1}
                disabled={!!askingId || askingAll}
              />
            );
          })}
        </Card>

        <SectionLabel label="Système" color={muted} />
        <Card bg={cardBg} radius={radii.lg}>
          <SettingsRow
            icon="checkmark-circle-outline"
            title="Autoriser toutes les permissions"
            onPress={() =>
              void (async () => {
                if (askingAll || askingId) return;
                setAskingAll(true);
                try {
                  await requestAllRuntimePermissions();
                  await refresh();
                } finally {
                  setAskingAll(false);
                }
              })()
            }
            titleColor={titleColor}
            valueColor={valueColor}
            iconColor={iconColor}
            chevronColor={chevron}
            borderColor={rowBorder}
            showBorder={Platform.OS === 'android'}
            value={askingAll ? '…' : undefined}
          />
          {Platform.OS === 'android' ? (
            <SettingsRow
              icon="settings-outline"
              title="Réglages Android"
              onPress={() => void Linking.openSettings()}
              titleColor={titleColor}
              valueColor={valueColor}
              iconColor={iconColor}
              chevronColor={chevron}
              borderColor={rowBorder}
              showBorder={false}
            />
          ) : null}
        </Card>

        <Text style={[styles.footerNote, { color: muted }]}>
          Les envois d’argent et les urgences demandent toujours votre confirmation.
        </Text>
      </ScrollView>
    </View>
  );
}

function SectionLabel({ label, color }: { label: string; color: string }) {
  return <Text style={[styles.sectionLabel, { color }]}>{label}</Text>;
}

function Card({
  children,
  bg,
  radius,
}: {
  children: React.ReactNode;
  bg: string;
  radius: number;
}) {
  return (
    <View style={[styles.card, { backgroundColor: bg, borderRadius: radius }]}>
      {children}
    </View>
  );
}

function SettingsRow({
  icon,
  title,
  value,
  onPress,
  titleColor,
  valueColor,
  iconColor,
  chevronColor,
  borderColor,
  showBorder,
  hideChevron,
  disabled,
}: {
  icon: IconName;
  title: string;
  value?: string;
  onPress?: () => void;
  titleColor: string;
  valueColor: string;
  iconColor: string;
  chevronColor: string;
  borderColor: string;
  showBorder: boolean;
  hideChevron?: boolean;
  disabled?: boolean;
}) {
  const clickable = !!onPress && !hideChevron;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || !onPress}
      style={({ pressed }) => [
        styles.row,
        showBorder && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: borderColor,
        },
        pressed && clickable && { opacity: 0.7 },
        disabled && { opacity: 0.5 },
      ]}
    >
      <View style={styles.iconWrap}>
        <Ionicons name={icon} size={22} color={iconColor} />
      </View>
      <Text style={[styles.rowTitle, { color: titleColor }]} numberOfLines={1}>
        {title}
      </Text>
      {value ? (
        <Text style={[styles.rowValue, { color: valueColor }]} numberOfLines={1}>
          {value}
        </Text>
      ) : null}
      {!hideChevron ? (
        <Ionicons name="chevron-forward" size={18} color={chevronColor} />
      ) : (
        <View style={{ width: 8 }} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backHit: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 18,
    marginLeft: 4,
  },
  card: {
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  iconWrap: {
    width: 28,
    alignItems: 'center',
    marginRight: 12,
  },
  rowTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 14,
    marginRight: 6,
    maxWidth: 110,
    textAlign: 'right',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 24,
    paddingHorizontal: 12,
  },
});
