'use client';

import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFavorites } from '@/contexts/favorites-context';
import type { Highlight, Favorite } from '@/types';

interface FavoriteButtonProps {
  highlight: Highlight;
  isFavorite: boolean;
  onToggle?: () => void;
}

export default function FavoriteButton({ highlight, isFavorite, onToggle }: FavoriteButtonProps) {
  const { addFavorite, removeFavorite, undo } = useFavorites();

  const handleToggle = () => {
    try {
      if (isFavorite) {
        // Remove favorite
        removeFavorite(highlight.id);

        // Create favorite object for undo
        const favorite: Favorite = {
          id: highlight.id,
          title: highlight.title,
          channel: 'KBO리그 공식',
          thumbnail: highlight.thumbnail,
          savedAt: Date.now(),
        };

        // Show toast with undo button (custom JSX)
        toast.custom(
          (t) => (
            <div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3">
              <span className="text-gray-700">즐겨찾기에서 제거됨</span>
              <button
                onClick={() => {
                  undo(highlight.id, favorite);
                  toast.dismiss(t.id);
                  toast.success('즐겨찾기에 다시 추가됨');
                }}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                되돌리기
              </button>
            </div>
          ),
          {
            duration: 5000,
          }
        );
      } else {
        // Add favorite
        const favorite: Omit<Favorite, 'savedAt'> = {
          id: highlight.id,
          title: highlight.title,
          channel: 'KBO리그 공식',
          thumbnail: highlight.thumbnail,
        };

        addFavorite(favorite);

        // Show toast with undo button (custom JSX)
        toast.custom(
          (t) => (
            <div className="bg-white rounded-lg shadow-lg p-4 flex items-center gap-3">
              <span className="text-gray-700">즐겨찾기에 추가됨</span>
              <button
                onClick={() => {
                  removeFavorite(highlight.id);
                  toast.dismiss(t.id);
                  toast.success('즐겨찾기 취소됨');
                }}
                className="text-blue-600 hover:text-blue-700 font-medium text-sm"
              >
                되돌리기
              </button>
            </div>
          ),
          {
            duration: 5000,
          }
        );
      }

      onToggle?.();
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error('오류가 발생했습니다');
      }
    }
  };

  return (
    <button
      onClick={handleToggle}
      className={`p-2 rounded-lg transition-colors ${
        isFavorite
          ? 'text-red-500 hover:text-red-600 hover:bg-red-50'
          : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
      }`}
      aria-label={isFavorite ? '즐겨찾기 제거' : '즐겨찾기 추가'}
      title={isFavorite ? '즐겨찾기 제거' : '즐겨찾기 추가'}
    >
      <Heart
        className={`w-5 h-5 ${isFavorite ? 'fill-current' : ''}`}
      />
    </button>
  );
}
