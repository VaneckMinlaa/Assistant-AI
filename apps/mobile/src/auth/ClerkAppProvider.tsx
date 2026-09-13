import React, { useMemo } from 'react';
import { ClerkProvider, useUser } from '@clerk/expo';
import { tokenCache } from './tokenCache';
import { getClerkPublishableKey } from './clerkConfig';
import {
  VaneckUserContext,
  type VaneckUserInfo,
} from './vaneckUser';

export type { VaneckUserInfo } from './vaneckUser';
export { emptyUser, useVaneckUser, VaneckUserProvider } from './vaneckUser';
export { isClerkConfigured, isClerkEnabled } from './clerkConfig';

function displayFromUser(user: {
  firstName?: string | null;
  fullName?: string | null;
  username?: string | null;
  primaryEmailAddress?: { emailAddress?: string } | null;
} | null | undefined): string | null {
  if (!user) return null;
  if (user.firstName?.trim()) return user.firstName.trim();
  if (user.fullName?.trim()) return user.fullName.trim().split(/\s+/)[0] ?? null;
  if (user.username?.trim()) return user.username.trim();
  const email = user.primaryEmailAddress?.emailAddress;
  if (email) return email.split('@')[0] ?? null;
  return null;
}

function ClerkUserBridge({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const value = useMemo((): VaneckUserInfo => {
    const displayName = displayFromUser(user);
    return {
      isLoaded,
      isSignedIn: !!isSignedIn,
      displayName,
      firstName: user?.firstName?.trim() || displayName,
      email: user?.primaryEmailAddress?.emailAddress ?? null,
      imageUrl: user?.imageUrl ?? null,
    };
  }, [isLoaded, isSignedIn, user]);

  return (
    <VaneckUserContext.Provider value={value}>{children}</VaneckUserContext.Provider>
  );
}

/** Import only via ClerkEnabledShell when isClerkConfigured() is true. */
export function ClerkAppProvider({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      publishableKey={getClerkPublishableKey()}
      tokenCache={tokenCache}
    >
      <ClerkUserBridge>{children}</ClerkUserBridge>
    </ClerkProvider>
  );
}
