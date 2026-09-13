import React from 'react';
import { useAuth } from '@clerk/expo';
import { ClerkAppProvider, useVaneckUser } from './ClerkAppProvider';
import { AgentProvider } from '../agent/AgentProvider';

function AgentTree({ children }: { children: React.ReactNode }) {
  const { displayName } = useVaneckUser();
  return (
    <AgentProvider userDisplayName={displayName}>{children}</AgentProvider>
  );
}

function AuthGateInner({
  children,
}: {
  children: (signedIn: boolean, loaded: boolean) => React.ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  return <>{children(!!isSignedIn, isLoaded)}</>;
}

/** Loaded only when Clerk is configured — keeps @clerk/expo out of cold start. */
export function ClerkEnabledShell({
  children,
}: {
  children: (signedIn: boolean, loaded: boolean) => React.ReactNode;
}) {
  return (
    <ClerkAppProvider>
      <AgentTree>
        <AuthGateInner>{children}</AuthGateInner>
      </AgentTree>
    </ClerkAppProvider>
  );
}
