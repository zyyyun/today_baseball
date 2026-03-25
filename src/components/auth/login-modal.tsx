'use client';

import OAuthButton from './oauth-button';

interface LoginModalProps {
  isOpen?: boolean;
  // onClose reserved for future modal overlay behavior (Phase 2+)
}

export default function LoginModal({ isOpen = true }: LoginModalProps) {
  if (!isOpen) return null;

  return (
    <div>
      <div className="bg-white rounded-lg shadow-lg p-6 sm:p-4 max-w-md mx-auto">
        <h2 className="text-2xl sm:text-xl font-bold mb-4 text-gray-900">
          로그인
        </h2>

        <p className="text-gray-600 mb-6 sm:mb-4 text-base sm:text-sm">
          아래의 소셜 로그인 서비스를 이용하여 로그인 하세요.
        </p>

        <div className="space-y-3 sm:space-y-2">
          {/* Phase 1: Google only */}
          <OAuthButton provider="google" />

          {/* Phase 2: Kakao will be added */}
          {/* <OAuthButton provider="kakao" /> */}

          {/* Phase 3: Naver will be added */}
          {/* <OAuthButton provider="naver" /> */}
        </div>

        <p className="text-xs text-gray-500 mt-4 sm:mt-3">
          계정이 없으면 처음 로그인 시 자동으로 생성됩니다.
        </p>
      </div>
    </div>
  );
}
