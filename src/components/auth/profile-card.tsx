'use client';

import { useAuth } from '@/hooks/useAuth';
import Image from 'next/image';

export default function ProfileCard() {
  const { user, logout, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 sm:p-4 max-w-md mx-auto">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Not logged in, LoginModal should be shown instead
  }

  const handleLogout = () => {
    logout();
    // Parent component (mypage/page.tsx) re-renders and shows LoginModal automatically
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 sm:p-4 max-w-md mx-auto">
      <div className="flex flex-col items-center">
        {/* User Avatar */}
        {user.picture && (
          <div className="w-24 h-24 sm:w-20 sm:h-20 relative mb-4">
            <Image
              src={user.picture}
              alt={user.name || 'Profile'}
              fill
              className="rounded-full object-cover"
            />
          </div>
        )}

        {/* User Name */}
        <h2 className="text-2xl sm:text-xl font-bold text-gray-900 mb-2">
          {user.name || '사용자'}
        </h2>

        {/* User Email */}
        {user.email && (
          <p className="text-gray-600 text-sm mb-4 sm:mb-3">
            {user.email}
          </p>
        )}

        {/* Provider Badge */}
        <div className="inline-block bg-gray-100 rounded-full px-3 py-1 mb-6 sm:mb-4">
          <p className="text-xs text-gray-700 font-medium capitalize">
            {user.provider}로 로그인됨
          </p>
        </div>

        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="w-full px-4 py-2 rounded-lg font-semibold bg-red-500 text-white hover:bg-red-600 transition-colors duration-200 sm:text-sm"
        >
          로그아웃
        </button>
      </div>
    </div>
  );
}
