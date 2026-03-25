'use client';

import type React from 'react';
import { AuthProvider } from '@/contexts/auth-context';
import { FavoritesProvider } from '@/contexts/favorites-context';
import { ProfileProvider } from '@/contexts/profile-context';
import { TeamProvider } from '@/contexts/team-context';
import { Toaster } from 'react-hot-toast';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <ProfileProvider>
          <TeamProvider>
            {children}
            <Toaster position="top-right" />
          </TeamProvider>
        </ProfileProvider>
      </FavoritesProvider>
    </AuthProvider>
  );
}
