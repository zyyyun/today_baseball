'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface OAuthErrorModalProps {
  provider?: string;
  errorReason?: string;
}

export function OAuthErrorModal({
  provider = 'OAuth',
  errorReason = 'auth_failed',
}: OAuthErrorModalProps) {
  const router = useRouter();
  const [isRetrying, setIsRetrying] = useState(false);

  const getErrorMessage = () => {
    if (errorReason === 'network_error') {
      return `${provider} 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.`;
    } else if (errorReason === 'config_error') {
      return '로그인 설정에 문제가 있습니다. 관리자에게 문의하세요.';
    }
    return '로그인 요청이 거부되었습니다. 다시 시도하세요.';
  };

  const handleRetry = () => {
    setIsRetrying(true);
    // 로그인 모달로 돌아가기
    router.push('/');
  };

  const handleTryAnother = () => {
    // 로그인 모달로 돌아가기
    router.push('/');
  };

  const handleCancel = () => {
    router.push('/');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-6 sm:max-w-[425px] w-full mx-4">
        <div className="flex items-start gap-4">
          <div className="text-red-600 text-2xl flex-shrink-0">❌</div>
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-gray-900">
              {provider} 로그인 실패
            </h2>
            <p className="text-sm text-gray-600 mt-2">
              {getErrorMessage()}
            </p>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={handleRetry}
            disabled={isRetrying}
            className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isRetrying ? '재시도 중...' : '다시 시도'}
          </button>
          <button
            onClick={handleTryAnother}
            className="flex-1 border border-gray-300 rounded-lg py-2 hover:bg-gray-50 transition-colors"
          >
            다른 방법
          </button>
        </div>

        <button
          onClick={handleCancel}
          className="w-full mt-3 text-gray-600 hover:text-gray-800 text-sm transition-colors"
        >
          취소
        </button>
      </div>
    </div>
  );
}
