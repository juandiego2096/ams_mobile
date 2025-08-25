import { api, setAuthTokens } from '@/services/api';
import * as SecureStore from 'expo-secure-store';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Session } from './types';

type AuthCtx = {
  isLoading: boolean;
  isAuthenticated: boolean;
  session: Session | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx>({} as AuthCtx);
export const useAuth = () => useContext(Ctx);

const SESSION_KEY = 'session';

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    (async () => {
      const raw = await SecureStore.getItemAsync(SESSION_KEY);
      if (raw) {
        const stored: Session = JSON.parse(raw);
        setSession(stored);
        setAuthTokens?.({ access: stored.token });
      }
      setBooting(false);
    })();
  }, []);

  const login = async (username: string, password: string) => {
    const { data } = await api.post('/auth/login', { username, password });
    const s: Session = {
      token: data.accessToken,
      userRole: data.user?.role,
      companyId: String(data.user?.companyId),
      user: { id: data.user?.id, username: data.user?.username, name: data.user?.name },
    };
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(s));
    setSession(s);
    setAuthTokens?.({ access: s.token });
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    setSession(null);
    setAuthTokens({ access: null });
  };

  const value = useMemo(
    () => ({
      isLoading: booting,
      isAuthenticated: !!session?.token,
      session,
      login,
      logout,
    }),
    [session, booting]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};