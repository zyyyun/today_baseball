'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AccountMergeDialog } from '@/components/auth/account-merge-dialog';

interface MergeRequest {
  existingProvider: string;
  newProvider: string;
  email: string;
  existingName?: string;
}

export default function ConfirmMergePage() {
  const router = useRouter();
  const [mergeRequest, setMergeRequest] = useState<MergeRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // merge_request 쿠키 읽기
    const cookieValue = document.cookie
      .split('; ')
      .find(row => row.startsWith('merge_request='))
      ?.split('=')[1];

    if (cookieValue) {
      try {
        const decoded = JSON.parse(decodeURIComponent(cookieValue));
        setMergeRequest(decoded);
      } catch (err) {
        console.error('Failed to parse merge request:', err);
        router.push('/');
      }
    } else {
      // 쿠키 없음 (만료 또는 직접 접근) → 홈으로
      router.push('/');
    }

    setIsLoading(false);
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">로드 중...</p>
      </div>
    );
  }

  if (!mergeRequest) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">요청이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <AccountMergeDialog
        existingProvider={mergeRequest.existingProvider}
        newProvider={mergeRequest.newProvider}
        email={mergeRequest.email}
        existingName={mergeRequest.existingName}
      />
    </div>
  );
}
