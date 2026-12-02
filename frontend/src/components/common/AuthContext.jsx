import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AUTH_STORAGE_KEY,
  AuthContext,
  clearStoredAuth,
  readStoredAuth,
  sanitizeUser,
  UiContext,
  writeStoredAuth,
} from '@/utils/auth';

export function AuthProvider({ children }) {
  const [authState, setAuthState] = useState(() => readStoredAuth());

  const setAuth = useCallback((token, user) => {
    const cleanUser = sanitizeUser(user);
    writeStoredAuth(token, cleanUser);
    setAuthState({ token, user: cleanUser });
  }, []);

  const setUser = useCallback((user) => {
    const cleanUser = sanitizeUser(user);
    setAuthState((prev) => {
      if (prev.token) {
        writeStoredAuth(prev.token, cleanUser);
      }
      return { token: prev.token, user: cleanUser };
    });
  }, []);

  const clearAuth = useCallback(() => {
    clearStoredAuth();
    setAuthState({ token: null, user: null });
  }, []);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === AUTH_STORAGE_KEY) {
        setAuthState(readStoredAuth());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = useMemo(
    () => ({
      token: authState.token,
      user: authState.user,
      isAuthenticated: Boolean(authState.token && authState.user),
      setAuth,
      setUser,
      clearAuth,
    }),
    [authState.token, authState.user, setAuth, setUser, clearAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function UiProvider({ children }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const toggleMobileSidebar = useCallback(() => {
    setMobileSidebarOpen((prev) => !prev);
  }, []);

  const value = useMemo(
    () => ({
      mobileSidebarOpen,
      setMobileSidebarOpen,
      toggleMobileSidebar,
    }),
    [mobileSidebarOpen, toggleMobileSidebar],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}
