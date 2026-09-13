import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { isClerkConfigured } from '../auth/clerkConfig';

WebBrowser.maybeCompleteAuthSession();

const topInset =
  (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 12) + 16;

function useWarmUpBrowser() {
  useEffect(() => {
    void WebBrowser.warmUpAsync();
    return () => {
      void WebBrowser.coolDownAsync();
    };
  }, []);
}

type Props = {
  onSignedIn?: () => void;
  onSkip?: () => void;
};

function SignInShell({
  busy,
  error,
  onGoogle,
  onSkip,
  children,
}: {
  busy: boolean;
  error: string | null;
  onGoogle: () => void;
  onSkip?: () => void;
  children?: React.ReactNode;
}) {
  const { colors, radii, spacing, gradients, isDark } = useTheme();
  const accent = isDark ? colors.accent : colors.primary;
  const btnText = isDark ? colors.bg : '#FFFFFF';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        root: { flex: 1, backgroundColor: colors.bg },
        content: {
          flex: 1,
          paddingHorizontal: spacing.lg,
          justifyContent: 'center',
          gap: 12,
        },
        brand: {
          color: accent,
          fontSize: 18,
          fontWeight: '800',
          letterSpacing: 2,
          marginBottom: 8,
        },
        title: {
          color: colors.text,
          fontSize: 26,
          fontWeight: '800',
          lineHeight: 32,
        },
        body: {
          color: colors.textMuted,
          fontSize: 15,
          lineHeight: 22,
          marginBottom: 20,
        },
        googleBtn: {
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          backgroundColor: accent,
          paddingVertical: 14,
          borderRadius: radii.md,
        },
        googleTxt: {
          color: btnText,
          fontSize: 16,
          fontWeight: '800',
        },
        skipBtn: {
          alignItems: 'center',
          paddingVertical: 12,
        },
        skipTxt: {
          color: colors.textMuted,
          fontSize: 14,
          fontWeight: '600',
        },
        error: {
          color: colors.error,
          fontSize: 13,
          marginTop: 8,
        },
        hint: {
          color: colors.textMuted,
          fontSize: 13,
          lineHeight: 18,
          marginTop: 12,
        },
      }),
    [accent, btnText, colors, radii.md, spacing.lg],
  );

  return (
    <View style={styles.root}>
      <LinearGradient colors={gradients.screen} style={StyleSheet.absoluteFill} />
      <View style={[styles.content, { paddingTop: topInset }]}>
        <Text style={styles.brand}>V.A.N.E.C.K.</Text>
        <Text style={styles.title}>Connecte-toi pour continuer</Text>
        <Text style={styles.body}>
          Une fois avec Google, l’assistant saura à qui il parle — et ta session
          restera ouverte jusqu’à déconnexion.
        </Text>

        <Pressable
          onPress={onGoogle}
          disabled={busy}
          style={({ pressed }) => [
            styles.googleBtn,
            pressed && { opacity: 0.9 },
            busy && { opacity: 0.6 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={btnText} />
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color={btnText} />
              <Text style={styles.googleTxt}>Continuer avec Google</Text>
            </>
          )}
        </Pressable>

        {onSkip ? (
          <Pressable onPress={onSkip} style={styles.skipBtn}>
            <Text style={styles.skipTxt}>Continuer sans compte</Text>
          </Pressable>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {children}
      </View>
    </View>
  );
}

function ClerkGoogleSignIn({ onSignedIn, onSkip }: Props) {
  useWarmUpBrowser();
  // Lazy require so @clerk/expo is not pulled unless this screen mounts with Clerk on.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { useSSO } = require('@clerk/expo') as typeof import('@clerk/expo');
  const { startSSOFlow } = useSSO();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
        onSignedIn?.();
      } else {
        setError('Connexion interrompue. Réessaie.');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (!/cancel|dismiss|closed/i.test(msg)) {
        setError(msg.slice(0, 160) || 'Échec de la connexion Google.');
      }
    } finally {
      setBusy(false);
    }
  }, [startSSOFlow, onSignedIn]);

  return (
    <SignInShell
      busy={busy}
      error={error}
      onGoogle={() => void onGoogle()}
      onSkip={onSkip}
    />
  );
}

export function SignInScreen({ onSignedIn, onSkip }: Props) {
  const { colors } = useTheme();
  if (!isClerkConfigured()) {
    return (
      <SignInShell
        busy={false}
        error={null}
        onGoogle={() => undefined}
        onSkip={onSkip}
      >
        <Text style={{ color: colors.textMuted, fontSize: 13, lineHeight: 18, marginTop: 12 }}>
          Auth Google désactivée. Ajoute EXPO_PUBLIC_CLERK_ENABLED=1 et une clé
          pk_… dans .env.local pour l’activer.
        </Text>
      </SignInShell>
    );
  }
  return <ClerkGoogleSignIn onSignedIn={onSignedIn} onSkip={onSkip} />;
}
