import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useVaneckUser } from './vaneckUser';
import { isClerkConfigured } from './clerkConfig';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';

type Props = {
  cardBg: string;
  titleColor: string;
  muted: string;
  radius: number;
};

export function AccountSection({ cardBg, titleColor, muted, radius }: Props) {
  if (!isClerkConfigured()) {
    return (
      <View style={[styles.card, { backgroundColor: cardBg, borderRadius: radius }]}>
        <Text style={[styles.title, { color: titleColor }]}>Compte</Text>
        <Text style={{ color: muted, fontSize: 13, lineHeight: 18 }}>
          Auth Google désactivée. Pour l’activer : EXPO_PUBLIC_CLERK_ENABLED=1
          dans .env.local.
        </Text>
      </View>
    );
  }
  return (
    <AccountSectionClerk
      cardBg={cardBg}
      titleColor={titleColor}
      muted={muted}
      radius={radius}
    />
  );
}

function AccountSectionClerk({ cardBg, titleColor, muted, radius }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useClerk, useSSO } = require('@clerk/expo') as typeof import('@clerk/expo');
  const { signOut } = useClerk();
  const { startSSOFlow } = useSSO();
  const user = useVaneckUser();
  const { colors, isDark } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accent = isDark ? colors.accent : colors.primary;
  const btnText = isDark ? colors.bg : '#FFFFFF';

  const onGoogle = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: 'oauth_google',
        redirectUrl: Linking.createURL('/'),
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
      } else {
        setError('Connexion interrompue. Réessaie.');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!/cancel|dismiss|closed/i.test(msg)) {
        setError(msg.slice(0, 160) || 'Échec Google.');
      }
    } finally {
      setBusy(false);
    }
  }, [startSSOFlow]);

  const onSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderRadius: radius }]}>
      <Text style={[styles.title, { color: titleColor }]}>Compte</Text>
      <View style={styles.row}>
        {user.imageUrl ? (
          <Image source={{ uri: user.imageUrl }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarFallback]}>
            <Ionicons name="person" size={22} color={muted} />
          </View>
        )}
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.name, { color: titleColor }]}>
            {user.isSignedIn
              ? (user.displayName ?? 'Compte Google')
              : 'Non connecté'}
          </Text>
          {user.email ? (
            <Text style={{ color: muted, fontSize: 12 }}>{user.email}</Text>
          ) : (
            <Text style={{ color: muted, fontSize: 12 }}>
              Connecte-toi avec Google pour personnaliser l’assistant
            </Text>
          )}
        </View>
      </View>

      {user.isSignedIn ? (
        <Pressable
          onPress={() => void onSignOut()}
          disabled={busy}
          style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.85 }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.error} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={18} color={colors.error} />
              <Text style={[styles.signOutTxt, { color: colors.error }]}>
                Se déconnecter
              </Text>
            </>
          )}
        </Pressable>
      ) : (
        <Pressable
          onPress={() => void onGoogle()}
          disabled={busy}
          style={({ pressed }) => [
            styles.googleBtn,
            { backgroundColor: accent },
            pressed && { opacity: 0.9 },
            busy && { opacity: 0.6 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={btnText} />
          ) : (
            <>
              <Ionicons name="logo-google" size={18} color={btnText} />
              <Text style={[styles.googleTxt, { color: btnText }]}>
                Continuer avec Google
              </Text>
            </>
          )}
        </Pressable>
      )}

      {error ? (
        <Text style={{ color: colors.error, fontSize: 12 }}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: 12,
    marginBottom: spacing.md,
  },
  title: { fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarFallback: {
    backgroundColor: 'rgba(125,211,234,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 15, fontWeight: '700' },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  signOutTxt: { fontWeight: '700', fontSize: 14 },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  googleTxt: { fontWeight: '800', fontSize: 14 },
});
