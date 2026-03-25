'use client';

import OAuthButton from './oauth-button';

interface OAuthProviderSelectorProps {
  onSelect?: (provider: 'google' | 'kakao' | 'naver') => void;
  isLoading?: boolean;
}

export function OAuthProviderSelector({ onSelect, isLoading = false }: OAuthProviderSelectorProps) {
  const providers: Array<'google' | 'kakao' | 'naver'> = ['google', 'kakao', 'naver'];

  const handleSelect = (provider: 'google' | 'kakao' | 'naver') => {
    onSelect?.(provider);
    // OAuthButton 내부에서 자체적으로 OAuth 플로우 시작
  };

  return (
    <div className="flex flex-col gap-3 w-full sm:flex-row sm:gap-4">
      {providers.map((provider) => (
        <OAuthButton
          key={provider}
          provider={provider}
          disabled={isLoading}
          onClick={() => handleSelect(provider)}
          className="flex-1"
        />
      ))}
    </div>
  );
}
