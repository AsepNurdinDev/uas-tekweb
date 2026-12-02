import { createContext, useContext } from 'react';

export const AUTH_STORAGE_KEY = 'community-event-auth';

export const AuthContext = createContext(null);
export const UiContext = createContext(null);

export function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
  };
}

export function readStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw);
    // Kompatibilitas dengan format penyimpanan lama ({ state: { token, user } })
    const source = parsed?.state ?? parsed;
    const token = typeof source?.token === 'string' && source.token ? source.token : null;
    const user = token && source?.user ? sanitizeUser(source.user) : null;
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function writeStoredAuth(token, user) {
  try {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token, user: sanitizeUser(user) }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredAuth() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAuthToken() {
  return readStoredAuth().token;
}

export function isAdminUser(user) {
  return user?.role === 'admin';
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam <AuthProvider>.');
  }
  return ctx;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) {
    throw new Error('useUi harus digunakan di dalam <UiProvider>.');
  }
  return ctx;
}
