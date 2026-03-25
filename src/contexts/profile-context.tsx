'use client';

import React, { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { UserProfile } from '@/types';
import { useAuth } from '@/contexts/auth-context';

interface ProfileContextType {
  profileData: UserProfile | null;
  updateNickname: (nickname: string) => void;
  updateBio: (bio: string) => void;
  saveProfile: () => void;
  discardChanges: () => void;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

const PROFILE_KEY = 'profile';

interface StoredProfile {
  nickname?: string;
  bio?: string;
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState<UserProfile | null>(null);
  const [initialData, setInitialData] = useState<UserProfile | null>(null);

  // Load profile data from localStorage and merge with user
  useEffect(() => {
    try {
      let storedProfile: StoredProfile = {};
      const stored = localStorage.getItem(PROFILE_KEY);
      if (stored) {
        storedProfile = JSON.parse(stored) as StoredProfile;
      }

      if (user) {
        const merged: UserProfile = {
          ...user,
          nickname: storedProfile.nickname,
          bio: storedProfile.bio,
        };
        setProfileData(merged);
        setInitialData(merged);
      } else {
        setProfileData(null);
        setInitialData(null);
      }
    } catch (error) {
      console.warn('[PROFILE] Failed to load profile from localStorage:', error);
      setProfileData(user || null);
      setInitialData(user || null);
    }
  }, [user]);

  const updateNickname = useCallback((nickname: string) => {
    // Validate: 1-20 characters
    if (nickname.length > 20) {
      console.warn('[PROFILE] Nickname too long (max 20 characters)');
      return;
    }

    setProfileData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        nickname,
      };
    });
  }, []);

  const updateBio = useCallback((bio: string) => {
    // Validate: 0-100 characters
    if (bio.length > 100) {
      console.warn('[PROFILE] Bio too long (max 100 characters)');
      return;
    }

    setProfileData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        bio,
      };
    });
  }, []);

  const saveProfile = useCallback(() => {
    if (!profileData) return;

    try {
      const toSave: StoredProfile = {
        nickname: profileData.nickname,
        bio: profileData.bio,
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(toSave));
      setInitialData(profileData);
    } catch (error) {
      console.error('[PROFILE] Failed to save profile:', error);
    }
  }, [profileData]);

  const discardChanges = useCallback(() => {
    setProfileData(initialData);
  }, [initialData]);

  return (
    <ProfileContext.Provider
      value={{
        profileData,
        updateNickname,
        updateBio,
        saveProfile,
        discardChanges,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = React.useContext(ProfileContext);
  if (!context) {
    throw new Error('useProfile must be used within ProfileProvider');
  }
  return context;
}
