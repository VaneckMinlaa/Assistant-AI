import React, { createContext, useContext } from 'react';
import { useAgent } from '../hooks/useAgent';

type AgentApi = ReturnType<typeof useAgent>;

const AgentContext = createContext<AgentApi | null>(null);

export function AgentProvider({
  children,
  userDisplayName,
}: {
  children: React.ReactNode;
  userDisplayName?: string | null;
}) {
  const agent = useAgent(userDisplayName ?? null);
  return <AgentContext.Provider value={agent}>{children}</AgentContext.Provider>;
}

export function useAgentContext(): AgentApi {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error('useAgentContext requires AgentProvider');
  return ctx;
}
