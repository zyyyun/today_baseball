'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface AccountMergeDialogProps {
  existingProvider: string;
  newProvider: string;
  email: string;
  existingName?: string;
}

export function AccountMergeDialog({
  existingProvider,
  newProvider,
  email,
  existingName,
}: AccountMergeDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleMerge = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'merge',
          existingProvider,
          newProvider,
          email,
        }),
      });

      if (!response.ok) {
        throw new Error('Merge failed');
      }

      // 성공: MyPage로 이동
      router.push('/mypage');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSeparate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'separate',
          existingProvider,
          newProvider,
          email,
        }),
      });

      if (!response.ok) {
        throw new Error('Separate failed');
      }

      // 성공: 새 계정으로 MyPage로 이동
      router.push('/mypage');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white rounded-lg shadow-lg p-6 sm:max-w-[425px] w-full mx-4">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">계정 연동</h2>

        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            이미 {existingName ? existingName : existingProvider} 계정 ({email})
            이 있습니다. {newProvider}로 로그인한 계정과 연동하시겠습니까?
          </p>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleMerge}
              disabled={isLoading}
              className="flex-1 bg-blue-600 text-white rounded-lg py-2 hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? '처리 중...' : '연동'}
            </button>
            <button
              onClick={handleSeparate}
              disabled={isLoading}
              className="flex-1 border border-gray-300 rounded-lg py-2 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              {isLoading ? '처리 중...' : '새로운 계정'}
            </button>
          </div>

          <button
            onClick={handleCancel}
            disabled={isLoading}
            className="w-full text-gray-600 hover:text-gray-800 text-sm disabled:opacity-50 transition-colors"
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
}
