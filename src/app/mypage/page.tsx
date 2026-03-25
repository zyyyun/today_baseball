'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { parseUserFromUrl } from '@/lib/auth-utils';
import LoginModal from '@/components/auth/login-modal';
import ProfileCard from '@/components/auth/profile-card';
import { useTeam } from '@/contexts/team-context';
import { Heart, Calendar, Settings, Trophy, TrendingUp } from 'lucide-react';
import Image from 'next/image';

// OAuth handler component wrapped in Suspense
function OAuthHandler() {
  const { user, login } = useAuth();
  const searchParams = useSearchParams();

  useEffect(() => {
    const encodedUser = searchParams.get('user');
    if (encodedUser && !user) {
      const parsedUser = parseUserFromUrl(encodedUser);
      if (parsedUser) {
        login(parsedUser);
        // Clean up URL (remove ?user= param)
        window.history.replaceState({}, '', '/mypage');
      } else {
        console.error('Failed to parse user from OAuth redirect');
      }
    }
  }, [searchParams, user, login]);

  return null;
}

export default function MyPage() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { selectedTeam, favoriteTeams } = useTeam();

  const stats = [
    { label: '응원한 경기', value: '24', icon: Calendar },
    { label: '즐겨찾기', value: '12', icon: Heart },
    { label: '시청 시간', value: '48h', icon: TrendingUp },
    { label: '획득 배지', value: '5', icon: Trophy },
  ];

  const recentActivity = [
    { type: 'game', title: 'SSG vs LG 경기 응원', date: '2025-01-08' },
    { type: 'highlight', title: '최정 홈런 하이라이트 저장', date: '2025-01-07' },
    { type: 'game', title: 'SSG vs KIA 경기 응원', date: '2025-01-06' },
    { type: 'highlight', title: '박병호 타격 영상 좋아요', date: '2025-01-05' },
  ];

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-center text-gray-500">로딩 중...</p>
        </div>
      </main>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Suspense fallback={null}>
        <OAuthHandler />
      </Suspense>

      {/* Profile Header */}
      <div
        className="rounded-2xl p-8 mb-8 text-white relative overflow-hidden"
        style={{ backgroundColor: selectedTeam.color }}
      >
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center overflow-hidden">
            {isAuthenticated && user?.picture ? (
              <Image
                src={user.picture}
                alt={user.name || 'Profile'}
                width={80}
                height={80}
                className="rounded-full object-cover"
              />
            ) : (
              <span className="text-3xl font-bold">
                {isAuthenticated && user?.name ? user.name.charAt(0).toUpperCase() : '?'}
              </span>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold mb-2">
              {isAuthenticated && user?.name
                ? `${user.name}님의 마이페이지`
                : `${selectedTeam.name} 팬`}
            </h1>
            <p className="opacity-90">
              {isAuthenticated ? user?.email || '로그인됨' : '열정적인 야구 팬입니다!'}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <Image
                src={selectedTeam.logoUrl || '/placeholder.svg'}
                alt={selectedTeam.name}
                width={20}
                height={20}
                className="rounded-full"
              />
              <span className="text-sm">주 응원팀: {selectedTeam.name}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Authentication Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">계정</h2>
          {isAuthenticated ? (
            <ProfileCard />
          ) : (
            <LoginModal />
          )}
        </div>

        {/* Stats Grid */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">활동 통계</h2>
          <div className="grid grid-cols-2 gap-4">
            {stats.map((stat, index) => {
              const Icon = stat.icon;
              return (
                <div key={index} className="text-center p-3 bg-gray-50 rounded-lg">
                  <Icon className="w-6 h-6 mx-auto mb-1" style={{ color: selectedTeam.color }} />
                  <div className="text-xl font-bold text-gray-900">{stat.value}</div>
                  <div className="text-xs text-gray-600">{stat.label}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">최근 활동</h2>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: selectedTeam.color }} />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{activity.title}</div>
                  <div className="text-sm text-gray-500">{activity.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">설정</h2>
          <div className="space-y-4">
            <button className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
              <Settings className="w-5 h-5 text-gray-400" />
              <span>알림 설정</span>
            </button>
            <button className="w-full flex items-center gap-3 p-3 text-left hover:bg-gray-50 rounded-lg transition-colors">
              <Heart className="w-5 h-5 text-gray-400" />
              <span>즐겨찾기 관리</span>
            </button>
          </div>
        </div>
      </div>

      {/* Favorite Teams */}
      {favoriteTeams.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm p-6 mt-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">관심 팀</h2>
          <div className="flex flex-wrap gap-3">
            {favoriteTeams.map((team) => (
              <div key={team.code} className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
                <Image
                  src={team.logoUrl || '/placeholder.svg'}
                  alt={team.name}
                  width={20}
                  height={20}
                  className="rounded-full"
                />
                <span className="text-sm font-medium">{team.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
