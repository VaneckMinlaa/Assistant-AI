import React, { createContext, useContext } from 'react';
import type { VaneckUserInfo } from './clerkConfig';

export type { VaneckUserInfo } from './clerkConfig';
export { isClerkConfigured, isClerkEnabled } from './clerkConfig';

export const emptyUser: VaneckUserInfo = {
  isLoaded: true,
  isSignedIn: false,
  displayName: null,
  firstName: null,
  email: null,
  imageUrl: null,
};

export const VaneckUserContext = createContext<VaneckUserInfo>(emptyUser);

export function VaneckUserProvider({
  children,
  value = emptyUser,
}: {
  children: React.ReactNode;
  value?: VaneckUserInfo;
}) {
  return (
    <VaneckUserContext.Provider value={value}>{children}</VaneckUserContext.Provider>
  );
}

export function useVaneckUser(): VaneckUserInfo {
  return useContext(VaneckUserContext);
}
