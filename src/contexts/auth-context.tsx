'use client';

import React, { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User, AuthContextType } from '@/types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('auth_user');
      console.log('[AUTH] useEffect mounted - localStorage auth_user:', stored);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          console.log('[AUTH] Parsed user:', parsed);
          setUser(parsed);
        } catch {
          // Corrupted data: remove it
          localStorage.removeItem('auth_user');
          console.warn('auth-context: corrupted auth_user data removed from localStorage');
        }
      }
    } catch (error) {
      // localStorage unavailable (e.g. private browsing with strict settings)
      console.warn('auth-context: localStorage not available, using in-memory state', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((newUser: User) => {
    setUser(newUser);
    setIsLoading(false);
    try {
      localStorage.setItem('auth_user', JSON.stringify(newUser));
    } catch (error) {
      console.warn('auth-context: failed to persist user to localStorage', error);
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setIsLoading(false);
    try {
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_loading');
    } catch (error) {
      console.warn('auth-context: failed to clear auth storage on logout', error);
    }
  }, []);

  const checkTokenExpiry = (): boolean => {
    if (!user) return false;
    if (!user.tokenExpiry) return false;
    return Date.now() > user.tokenExpiry;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        checkTokenExpiry,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { AuthContext };
