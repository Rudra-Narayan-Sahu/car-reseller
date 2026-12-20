import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi.js';
import { refreshAccessToken, setAccessToken, setOnSessionExpired } from '../api/client.js';

const AuthContext = createContext(null);
const SESSION_HINT_KEY = 'autoza_admin_session_hint';

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [bootstrapping, setBootstrapping] = useState(true);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setAdmin(null);
    sessionStorage.removeItem(SESSION_HINT_KEY);
    localStorage.removeItem(SESSION_HINT_KEY);
  }, []);

  useEffect(() => {
    setOnSessionExpired(clearSession);
    return () => setOnSessionExpired(null);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const hasHint =
        localStorage.getItem(SESSION_HINT_KEY) === '1' ||
        sessionStorage.getItem(SESSION_HINT_KEY) === '1';

      if (!hasHint) {
        if (active) setBootstrapping(false);
        return;
      }

      const refreshed = await refreshAccessToken();
      if (active) {
        if (refreshed?.admin) {
          setAdmin(refreshed.admin);
        } else {
          clearSession();
        }
        setBootstrapping(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async ({ email, password, keepSignedIn = true }) => {
    const res = await adminApi.login({ email, password });
    setAccessToken(res.data.accessToken);
    setAdmin(res.data.admin);

    if (keepSignedIn) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
      sessionStorage.removeItem(SESSION_HINT_KEY);
    } else {
      sessionStorage.setItem(SESSION_HINT_KEY, '1');
      localStorage.removeItem(SESSION_HINT_KEY);
    }

    return res.data.admin;
  }, []);

  const logout = useCallback(
    async (revokeAll = false) => {
      try {
        await adminApi.logout(revokeAll);
      } catch {
        // Always clear local state even if network/token already expired
      } finally {
        setAccessToken(null, { broadcastClear: true });
        clearSession();
      }
    },
    [clearSession]
  );

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        bootstrapping,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
