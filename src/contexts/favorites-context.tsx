'use client';

import React, { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Favorite } from '@/types';

interface FavoritesContextType {
  favorites: Favorite[];
  isFavorited: (id: string) => boolean;
  addFavorite: (favorite: Omit<Favorite, 'savedAt'>) => void;
  removeFavorite: (id: string) => void;
  undo: (id: string, favorite: Favorite) => void;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

const FAVORITES_KEY = 'favorites';
const MAX_FAVORITES = 300;

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [mounted, setMounted] = useState(false);

  // Hydration: Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(FAVORITES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Favorite[];
        setFavorites(parsed);
      }
    } catch (error) {
      console.warn('[FAVORITES] Failed to parse localStorage:', error);
      setFavorites([]);
    }
    setMounted(true);
  }, []);

  // Auto-sync to localStorage whenever favorites changes
  useEffect(() => {
    if (!mounted) return;

    try {
      if (favorites.length > 0) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      } else {
        localStorage.removeItem(FAVORITES_KEY);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'QuotaExceededError') {
        console.error('[FAVORITES] localStorage quota exceeded');
        throw new Error('저장 공간 부족');
      }
      console.error('[FAVORITES] Failed to save to localStorage:', error);
    }
  }, [favorites, mounted]);

  const isFavorited = useCallback(
    (id: string): boolean => {
      return favorites.some((fav) => fav.id === id);
    },
    [favorites]
  );

  const addFavorite = useCallback(
    (favorite: Omit<Favorite, 'savedAt'>) => {
      setFavorites((prev) => {
        // Check if already favorited
        if (prev.some((fav) => fav.id === favorite.id)) {
          return prev;
        }

        // Check 300-item limit
        if (prev.length >= MAX_FAVORITES) {
          throw new Error('더 이상 추가할 수 없습니다');
        }

        // Add with current timestamp
        return [
          {
            ...favorite,
            savedAt: Date.now(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const removeFavorite = useCallback((id: string) => {
    setFavorites((prev) => prev.filter((fav) => fav.id !== id));
  }, []);

  const undo = useCallback((id: string, favorite: Favorite) => {
    setFavorites((prev) => {
      // Add back to front if not already present
      if (prev.some((fav) => fav.id === id)) {
        return prev;
      }
      return [favorite, ...prev];
    });
  }, []);

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        isFavorited,
        addFavorite,
        removeFavorite,
        undo,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites() {
  const context = React.useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites must be used within FavoritesProvider');
  }
  return context;
}
