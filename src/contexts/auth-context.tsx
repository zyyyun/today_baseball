'use client';

import React, { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User, AuthContextType } from '@/types';
import apiClient from '@/lib/axios-instance';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeProvider, setActiveProvider] = useState<'google' | 'kakao' | 'naver' | undefined>();
  const [linkedProviders, setLinkedProviders] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        // Call /api/auth/user to check if session exists via httpOnly cookie
        const response = await Promise.race([
          apiClient.get<User>('/api/auth/user'),
          new Promise<{ data: never }>((_resolve, reject) =>
            setTimeout(() => reject(new Error('Session check timeout')), 3000)
          ),
        ]);

        if (mounted) {
          setUser(response.data);
          // Extract activeProvider and linkedProviders from User object
          if (response.data) {
            setActiveProvider(response.data.activeProvider);
            // Convert linkedProviders object keys to array
            if (response.data.linkedProviders) {
              setLinkedProviders(Object.keys(response.data.linkedProviders));
            }
          }
        }
      } catch (error) {
        // Session check failed (no valid token or timeout)
        if (mounted) {
          console.log('[AUTH] Session restore failed:', error instanceof Error ? error.message : 'Unknown error');
          setUser(null);
          setActiveProvider(undefined);
          setLinkedProviders([]);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback((newUser: User) => {
    setUser(newUser);
    setActiveProvider(newUser.activeProvider);
    if (newUser.linkedProviders) {
      setLinkedProviders(Object.keys(newUser.linkedProviders));
    }
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post('/api/auth/logout');
    } catch (error) {
      console.warn('Logout error:', error);
    } finally {
      setUser(null);
      setActiveProvider(undefined);
      setLinkedProviders([]);
      setIsLoading(false);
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
        activeProvider,
        linkedProviders,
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

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
