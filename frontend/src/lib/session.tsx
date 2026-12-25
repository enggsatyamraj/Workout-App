import Storage from 'expo-sqlite/kv-store';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { api, clearTokens, hasStoredSession, publicApi, saveTokens, setSessionEndHandler, type Tokens } from './api';
import { queryClient } from './query-client';
import type { User } from './types';

interface Session {
  status: 'loading' | 'signedOut' | 'signedIn';
  user: User | null;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  register: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
}

const USER_KEY = 'user';
const SessionContext = createContext<Session | null>(null);

function readUser(): User | null {
  try {
    return JSON.parse(Storage.getItemSync(USER_KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [{ status, user }, setState] = useState<Pick<Session, 'status' | 'user'>>({ status: 'loading', user: null });

  const end = async () => {
    await clearTokens().catch(() => {});
    Storage.removeItemSync(USER_KEY);
    queryClient.clear();
    setState({ status: 'signedOut', user: null });
  };

  useEffect(() => {
    setSessionEndHandler(end);
    // The saved profile opens the app without waiting for the network
    hasStoredSession()
      .catch(() => false)
      .then((stored) => {
        const saved = readUser();
        if (stored && saved) setState({ status: 'signedIn', user: saved });
        else end();
      });
  }, []);

  const begin = async (path: string, input: object) => {
    const { user: next, ...tokens } = await publicApi<Tokens & { user: User }>(path, input);
    await saveTokens(tokens);
    Storage.setItemSync(USER_KEY, JSON.stringify(next));
    setState({ status: 'signedIn', user: next });
  };

  return (
    <SessionContext
      value={{
        status,
        user,
        signIn: (input) => begin('/auth/login', input),
        register: (input) => begin('/auth/register', input),
        signOut: async () => {
          // Offline sign-out still clears this phone
          await api('/auth/logout', { method: 'POST' }).catch(() => {});
          await end();
        },
      }}
    >
      {children}
    </SessionContext>
  );
}

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession must be used inside <SessionProvider>');
  return session;
}
