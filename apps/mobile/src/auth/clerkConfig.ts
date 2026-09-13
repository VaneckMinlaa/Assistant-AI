const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';

export type VaneckUserInfo = {
  isLoaded: boolean;
  isSignedIn: boolean;
  displayName: string | null;
  firstName: string | null;
  email: string | null;
  imageUrl: string | null;
};

/**
 * Google auth via Clerk. Set EXPO_PUBLIC_CLERK_ENABLED=1 and a pk_… key.
 */
export function isClerkEnabled(): boolean {
  return process.env.EXPO_PUBLIC_CLERK_ENABLED === '1';
}

export function isClerkConfigured(): boolean {
  if (!isClerkEnabled()) return false;
  return (
    publishableKey.startsWith('pk_') &&
    !/REPLACE|YOUR_KEY|xxx/i.test(publishableKey)
  );
}

export function getClerkPublishableKey(): string {
  return publishableKey;
}
