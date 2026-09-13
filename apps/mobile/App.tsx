import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, BackHandler, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { AgentProvider, useAgentContext } from './src/agent/AgentProvider';
import {
  emptyUser,
  VaneckUserProvider,
} from './src/auth/vaneckUser';
import { isClerkConfigured } from './src/auth/clerkConfig';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { SignInScreen } from './src/screens/SignInScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { VoiceScreen } from './src/screens/VoiceScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { SosScreen } from './src/screens/SosScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type Screen =
  | 'onboarding'
  | 'sign-in'
  | 'home'
  | 'voice'
  | 'chat'
  | 'sos'
  | 'settings';

const ONBOARDING_KEY = 'vaneck_onboarding_done';
const AUTH_SKIP_KEY = 'vaneck_auth_skipped';

function Root({
  signedIn,
  authSkipped,
  onSkipAuth,
}: {
  signedIn: boolean;
  authSkipped: boolean;
  onSkipAuth: () => void;
}) {
  const [screen, setScreen] = useState<Screen>('onboarding');
  const [settingsBack, setSettingsBack] = useState<Screen>('home');
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [ready, setReady] = useState(false);
  const agent = useAgentContext();
  const { colors, isDark } = useTheme();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ob = await SecureStore.getItemAsync(ONBOARDING_KEY);
        if (cancelled) return;
        if (ob === '1') {
          setOnboardingDone(true);
          setScreen('home');
        }
        const skip = await SecureStore.getItemAsync(AUTH_SKIP_KEY);
        if (!cancelled && skip === '1') {
          onSkipAuth();
        }
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // intentionally once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onHardwareBack = () => {
      if (screen === 'chat' || screen === 'voice' || screen === 'sos') {
        setScreen('home');
        return true;
      }
      if (screen === 'settings') {
        setScreen(settingsBack);
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBack,
    );
    return () => sub.remove();
  }, [screen, settingsBack]);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={isDark ? colors.accent : colors.primary} size="large" />
      </View>
    );
  }

  const needSignIn =
    isClerkConfigured() && !signedIn && !authSkipped;

  const effective: Screen = (() => {
    if (!onboardingDone && screen === 'onboarding') return 'onboarding';
    if (needSignIn) return 'sign-in';
    if (screen === 'onboarding' || screen === 'sign-in') return 'home';
    return screen;
  })();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {effective === 'onboarding' && (
        <OnboardingScreen
          onFinished={() => {
            setOnboardingDone(true);
            void SecureStore.setItemAsync(ONBOARDING_KEY, '1');
            setScreen(needSignIn ? 'sign-in' : 'home');
          }}
        />
      )}

      {effective === 'sign-in' && (
        <SignInScreen
          onSignedIn={() => setScreen('home')}
          onSkip={() => {
            onSkipAuth();
            void SecureStore.setItemAsync(AUTH_SKIP_KEY, '1');
            setScreen('home');
          }}
        />
      )}

      {effective === 'home' && (
        <HomeScreen
          onOpenChat={() => setScreen('chat')}
          onOpenVoice={() => setScreen('voice')}
          onOpenSettings={() => {
            setSettingsBack('home');
            setScreen('settings');
          }}
          onOpenSos={() => setScreen('sos')}
        />
      )}

      {effective === 'voice' && (
        <VoiceScreen
          onBack={() => setScreen('home')}
          onOpenKeyboard={() => setScreen('chat')}
          onOpenSettings={() => {
            setSettingsBack('voice');
            setScreen('settings');
          }}
        />
      )}

      {effective === 'chat' && (
        <ChatScreen onBack={() => setScreen('home')} />
      )}

      {effective === 'sos' && (
        <SosScreen
          onBack={() => setScreen('home')}
          onTriggerSos={() => {
            setScreen('chat');
            void agent.send('SOS je suis en danger');
          }}
        />
      )}

      {effective === 'settings' && (
        <SettingsScreen onBack={() => setScreen(settingsBack)} />
      )}
    </View>
  );
}

function AppWithoutClerk() {
  const [authSkipped, setAuthSkipped] = useState(true);
  return (
    <VaneckUserProvider value={emptyUser}>
      <AgentProvider>
        <Root
          signedIn={false}
          authSkipped={authSkipped}
          onSkipAuth={() => setAuthSkipped(true)}
        />
      </AgentProvider>
    </VaneckUserProvider>
  );
}

function AppWithClerk() {
  const [authSkipped, setAuthSkipped] = useState(false);
  const { colors } = useTheme();
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { ClerkEnabledShell } = require('./src/auth/ClerkEnabledShell') as {
    ClerkEnabledShell: React.ComponentType<{
      children: (signedIn: boolean, loaded: boolean) => React.ReactNode;
    }>;
  };

  useEffect(() => {
    // Re-show Google sign-in after auth was re-enabled (clear prior "sans compte").
    void SecureStore.deleteItemAsync(AUTH_SKIP_KEY);
  }, []);

  return (
    <ClerkEnabledShell>
      {(signedIn, loaded) => {
        if (!loaded) {
          return (
            <View
              style={{
                flex: 1,
                backgroundColor: colors.bg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ActivityIndicator color={colors.accent} size="large" />
            </View>
          );
        }
        return (
          <Root
            signedIn={signedIn}
            authSkipped={authSkipped}
            onSkipAuth={() => setAuthSkipped(true)}
          />
        );
      }}
    </ClerkEnabledShell>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      {isClerkConfigured() ? <AppWithClerk /> : <AppWithoutClerk />}
    </ThemeProvider>
  );
}
