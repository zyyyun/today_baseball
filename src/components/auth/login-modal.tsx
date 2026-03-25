'use client';

import { OAuthProviderSelector } from './oauth-provider-selector';

interface LoginModalProps {
  isOpen?: boolean;
  // onClose reserved for future modal overlay behavior (Phase 2+)
}

export default function LoginModal({ isOpen = true }: LoginModalProps) {
  if (!isOpen) return null;

  return (
    <div>
      <div className="bg-white rounded-lg shadow-lg p-6 sm:p-4 max-w-lg sm:max-w-md mx-auto">
        <h2 className="text-2xl sm:text-xl font-bold mb-4 text-gray-900">
          로그인
        </h2>

        <p className="text-gray-600 mb-6 sm:mb-4 text-base sm:text-sm">
          아래의 소셜 로그인 서비스를 이용하여 로그인 하세요.
        </p>

        <OAuthProviderSelector />

        <p className="text-xs text-gray-500 mt-4 sm:mt-3">
          계정이 없으면 처음 로그인 시 자동으로 생성됩니다.
        </p>
      </div>
    </div>
  );
}
