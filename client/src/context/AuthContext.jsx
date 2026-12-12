import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authService.getMe();
      setUser(res.user);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const register = async (formData) => {
    const res = await authService.register(formData);
    setStoredToken(res.token, true);
    setUser(res.user);
    return res;
  };

  const login = async ({ identifier, password, rememberMe = true }) => {
    const res = await authService.login({ identifier, password });
    setStoredToken(res.token, rememberMe);
    setUser(res.user);
    return res;
  };

  const adminLogin = async ({ identifier, password, rememberMe = true }) => {
    const res = await authService.adminLogin({ identifier, password });
    setStoredToken(res.token, rememberMe);
    setUser(res.user);
    return res;
  };

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await authService.logout();
      }
    } catch {
      // Proceed with local logout even if network call fails
    } finally {
      clearStoredToken();
      setUser(null);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUser } : updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        register,
        login,
        adminLogin,
        logout,
        refreshUser: loadUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
