import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAppRouter } from '../router';
import { useStorage, useStorageState } from '@/src/core';
import { useCleanSearchParamsEffect } from '@/src/hooks';

export interface AuthState {
  token: string | null;
  email: string;
  authenticated: boolean;
  setToken: (token: string | null) => void;
  setEmail: (email: string) => void;
  clearToken: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): ReactNode {
  const [searchParams] = useSearchParams();
  const storage = useStorage();

  const [token, setToken] = useStorageState<string>('authToken', storage.get('authToken', null));
  const [email, setEmail] = useStorageState<string>('authEmail', [
    searchParams.get('otpEmail'),
    storage.get('authEmail', ''),
  ]);

  useCleanSearchParamsEffect(['otpEmail']);

  const clearToken = useCallback(() => {
    setToken(null);
    setEmail('');
  }, [setEmail, setToken]);

  const value: AuthState = {
    token,
    email: email ?? '',
    authenticated: token !== null,
    setToken,
    setEmail,
    clearToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Возвращает auth или null, если вне AuthProvider (не бросает ошибку). */
export function useAuthOptional(): AuthState | null {
  return useContext(AuthContext);
}

export function useAuth() {
  const auth = useAuthOptional();
  const router = useAppRouter();

  if (!auth) {
    throw new Error('useAuth must be used within <AuthProvider>');
  }

  const login = async (token: string): Promise<void> => {
    auth.setToken(token);
  };

  const logout = (): void => {
    auth.clearToken();
    router.navigate.auth.base();
  };

  return {
    ...auth,
    login,
    logout,
  };
}
