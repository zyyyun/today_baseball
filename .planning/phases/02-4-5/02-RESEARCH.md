# Phase 2: 사용자 프로필 및 즐겨찾기 - Research

**Researched:** 2025-03-25
**Domain:** React Context API, localStorage management, Toast notifications, React Hooks
**Confidence:** HIGH

## Summary

Phase 2는 localStorage 기반 즐겨찾기 기능과 React Context를 활용한 상태 관리 구현이 핵심입니다. 현재 프로젝트에서 이미 AuthContext 패턴이 확립되어 있고, localStorage는 JavaScript 표준 API이므로 추가 라이브러리 없이 핵심 기능을 구현할 수 있습니다. 토스트 알림은 경량 라이브러리로 구현 가능합니다.

**Primary recommendation:** localStorage + React Context + react-hot-toast 조합으로 최소한의 의존성으로 완벽한 기능 구현

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **Favorites Storage:** localStorage만 사용 (Phase 2) — 최대 5-10MB, 약 300개 영상 제한
- **Data Structure:** id, title, channel, thumbnail, savedAt, gameDate(optional)
- **Profile Fields:** Google OAuth는 읽기만, nickname/bio는 로컬 저장 가능
- **UI Interaction:** Highlights 페이지 카드 하단에 ❤️ 버튼, 토스트 + Undo 패턴
- **MyPage Layout:** 프로필 섹션(상) + 즐겨찾기 섹션(하), 반응형 그리드 (3열→1열)

### Claude's Discretion
- 프로필 수정 모달 vs 인라인 편집 → 모달 권장
- 즐겨찾기 정렬/필터링 → 저장날짜순(최신순) 기본
- 제목 검색만 구현 (고급 필터링은 Phase 3)
- 마이페이지 모바일 최적화 (44px+ 버튼)

### Deferred Ideas (OUT OF SCOPE)
- 프로필 사진 변경, 다중 디바이스 동기화, 태그/분류, 계정 삭제, 이메일 가입

---

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| React | 19.0.0 | UI framework | 이미 프로젝트에 설치됨 |
| React Context API | 내장 | 전역 상태 관리 | localStorage 동기화 + useAuth 패턴 일관성 |
| localStorage API | ES5+ 표준 | 즐겨찾기 로컬 저장 | 브라우저 내장, 추가 의존성 없음 |
| TypeScript | 5.9.3 | 타입 안정성 | 이미 프로젝트에 설치됨 |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| react-hot-toast | ^0.4.1 | 토스트 알림 UI | 간단한 토스트, Undo 패턴 구현 필요 |
| Tailwind CSS | 4 | 스타일링 | 이미 프로젝트에 설치됨 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| react-hot-toast | shadcn/ui toast | shadcn이 더 유연하지만 설정 필요, react-hot-toast가 더 가벼움 |
| React Context | Zustand/Jotai | Context API가 이미 AuthContext로 사용 중, 별도 라이브러리 추가 불필요 |
| localStorage | IndexedDB | localStorage로 충분 (300개 제한, ~5MB), IndexedDB는 오버스펙 |

**Installation:**
```bash
npm install react-hot-toast@^0.4.1
```

**Version verification:**
- react-hot-toast: ^0.4.1 (설치 후 npm view react-hot-toast version 확인)

---

## Architecture Patterns

### Recommended Project Structure
```
src/
├── contexts/
│   ├── auth-context.tsx       # 기존 (유지)
│   ├── favorites-context.tsx   # 신규: localStorage 동기화
│   └── profile-context.tsx     # 신규: 프로필 편집 상태
├── components/
│   ├── auth/
│   │   ├── login-modal.tsx       # 기존
│   │   ├── oauth-button.tsx      # 기존
│   │   ├── profile-card.tsx      # 기존 (확장)
│   │   └── profile-edit-modal.tsx # 신규
│   └── favorites/
│       ├── favorite-button.tsx    # 신규: ❤️ 토글 버튼
│       ├── favorite-card.tsx      # 신규: MyPage 그리드 카드
│       └── favorite-list.tsx      # 신규: MyPage 즐겨찾기 섹션
├── app/(routes)/
│   ├── mypage/
│   │   └── page.tsx              # 신규: 프로필 + 즐겨찾기
│   └── highlights/
│       └── page.tsx              # 수정: favorite 버튼 통합
└── types/
    └── index.ts                  # 확장: Favorite 타입
```

### Pattern 1: React Context + localStorage 동기화

**What:** Context Provider가 마운트 시 localStorage에서 데이터 읽고, 상태 변경 시 자동으로 localStorage 업데이트

**When to use:** 로컬 전용 상태, 페이지 새로고침 후 복구 필요, 전역 접근 필요

**Example:**
```typescript
// src/contexts/favorites-context.tsx
import React, { createContext, useState, useEffect, useCallback, type ReactNode } from 'react';

export interface Favorite {
  id: string;
  title: string;
  channel: string;
  thumbnail: string;
  savedAt: number;
  gameDate?: string;
}

interface FavoritesContextType {
  favorites: Favorite[];
  isFavorited: (id: string) => boolean;
  addFavorite: (favorite: Favorite) => void;
  removeFavorite: (id: string) => void;
  undo: (id: string, favorite: Favorite) => void;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [mounted, setMounted] = useState(false);

  // 초기화: 마운트 시 localStorage에서 복구
  useEffect(() => {
    try {
      const stored = localStorage.getItem('favorites');
      if (stored) {
        const parsed = JSON.parse(stored);
        setFavorites(Array.isArray(parsed) ? parsed : []);
      }
    } catch (error) {
      console.warn('[FAVORITES] localStorage 파싱 실패:', error);
      setFavorites([]);
    }
    setMounted(true);
  }, []);

  // localStorage 동기화: favorites 변경 시마다
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem('favorites', JSON.stringify(favorites));
    } catch (error) {
      console.warn('[FAVORITES] localStorage 저장 실패:', error);
      // 용량 초과 또는 기타 오류
    }
  }, [favorites, mounted]);

  const isFavorited = useCallback((id: string) => {
    return favorites.some(fav => fav.id === id);
  }, [favorites]);

  const addFavorite = useCallback((favorite: Favorite) => {
    setFavorites(prev => {
      if (prev.length >= 300) {
        throw new Error('더 이상 추가할 수 없습니다');
      }
      if (prev.some(f => f.id === favorite.id)) {
        return prev; // 이미 추가됨
      }
      return [{ ...favorite, savedAt: Date.now() }, ...prev];
    });
  }, []);

  const removeFavorite = useCallback((id: string) => {
    setFavorites(prev => prev.filter(f => f.id !== id));
  }, []);

  const undo = useCallback((id: string, favorite: Favorite) => {
    setFavorites(prev => [favorite, ...prev]);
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
```

### Pattern 2: 토스트 + Undo 패턴

**What:** 액션 후 즉시 토스트를 띄우고, 5초 타이머 내에 Undo 버튼 제공

**When to use:** 실행 취소 가능한 작업 (즐겨찾기 추가/제거)

**Example:**
```typescript
// src/components/favorites/favorite-button.tsx
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useFavorites } from '@/contexts/favorites-context';
import type { Highlight } from '@/types';

export default function FavoriteButton({
  highlight,
  isFavorite,
}: {
  highlight: Highlight;
  isFavorite: boolean;
}) {
  const { addFavorite, removeFavorite, undo } = useFavorites();

  const handleToggle = () => {
    if (isFavorite) {
      // 제거
      removeFavorite(highlight.id);

      // 토스트 + Undo
      toast((t) => (
        <div className="flex items-center justify-between gap-2">
          <span>즐겨찾기에서 제거됨</span>
          <button
            onClick={() => {
              undo(highlight.id, {
                id: highlight.id,
                title: highlight.title,
                channel: 'KBO',
                thumbnail: highlight.thumbnail,
                savedAt: Date.now(),
              });
              toast.dismiss(t.id);
            }}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            되돌리기
          </button>
        </div>
      ), { duration: 5000 });
    } else {
      // 추가
      try {
        addFavorite({
          id: highlight.id,
          title: highlight.title,
          channel: 'KBO',
          thumbnail: highlight.thumbnail,
          savedAt: Date.now(),
          gameDate: highlight.date,
        });

        toast((t) => (
          <div className="flex items-center justify-between gap-2">
            <span>즐겨찾기에 추가됨</span>
            <button
              onClick={() => {
                removeFavorite(highlight.id);
                toast.dismiss(t.id);
              }}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              되돌리기
            </button>
          </div>
        ), { duration: 5000 });
      } catch (error) {
        toast.error('더 이상 추가할 수 없습니다');
      }
    }
  };

  return (
    <button
      onClick={handleToggle}
      className="inline-flex items-center gap-1 px-3 py-1 rounded transition-colors"
      aria-label={isFavorite ? '즐겨찾기 제거' : '즐겨찾기 추가'}
    >
      <Heart
        size={18}
        className={isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}
      />
    </button>
  );
}
```

### Pattern 3: localStorage 초기화 & 에러 처리

**What:** localStorage 접근 시 공간 부족, 비활성화, JSON 파싱 오류 처리

**When to use:** 모든 localStorage 작업

**Example:**
```typescript
// 저장소 상태 확인
function checkStorageAvailable() {
  try {
    const test = '__localStorage_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (error) {
    console.warn('[STORAGE] localStorage 비활성화 또는 용량 부족');
    return false;
  }
}

// 안전한 저장
function safeSetItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      throw new Error('저장 공간 부족');
    }
    throw error;
  }
}

// 안전한 읽기
function safeGetItem(key: string, fallback = '[]') {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : JSON.parse(fallback);
  } catch (error) {
    console.warn(`[STORAGE] ${key} 파싱 실패, 기본값 사용`);
    return JSON.parse(fallback);
  }
}
```

### Anti-Patterns to Avoid
- **매 렌더링마다 localStorage 접근:** useEffect의 의존성 배열 제어로 초기화 시에만 읽기 수행
- **JSON.parse 없이 가정:** localStorage는 항상 문자열, 타입 검증 필수
- **동기화 없는 상태 관리:** Context에서 상태 변경 → 자동 localStorage 저장
- **Undo 없이 즉시 삭제:** 300개 제한에 도달했을 때 사용자 실수 복구 불가능

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| 토스트 알림 UI | 커스텀 Toast 컴포넌트 + Portal | react-hot-toast | 포지셔닝, 스택, 애니메이션, 타이머 처리 복잡함 |
| 토글 상태 관리 | 수동 boolean 상태 + 콜백 | React Context | 전역 접근 필요, 다중 컴포넌트 동기화 복잡 |
| localStorage 동기화 | 수동 JSON.stringify/parse | Context의 useEffect | 버그 유발, 타이밍 문제, 에러 처리 누락 |
| 타입 정의 | any 타입 | interface Favorite | 타입 안전성, IDE 자동완성 |

**Key insight:** localStorage는 간단해 보이지만 에러 처리(QuotaExceededError, 비활성화), JSON 파싱, 동기화 타이밍이 복잡합니다. Context 패턴으로 표준화하면 버그 감소.

---

## Common Pitfalls

### Pitfall 1: localStorage 용량 초과 감지 실패
**What goes wrong:** 300개 제한이 아닌 용량 초과로 실패 가능 (한 영상당 평균 200-300 바이트)
**Why it happens:** 제목이 길거나 썸네일 URL이 변경되면 바이트 수 증가
**How to avoid:**
  - 300개 제한 + 저장 전 try-catch로 QuotaExceededError 감지
  - 오래된 항목부터 자동 제거 옵션 구현
  - localStorage 실제 사용량 모니터링
**Warning signs:** "저장 공간 부족" 오류, 토스트 실패

### Pitfall 2: 페이지 새로고침 후 즐겨찾기 상태 불일치
**What goes wrong:** Highlights 페이지 상태와 localStorage 데이터 비동기 로드로 인해 UI가 초기화되었다가 나중에 업데이트됨
**Why it happens:** FavoritesContext 초기화 전에 HighlightCard가 렌더링되면 isFavorite={false}로 고정됨
**How to avoid:**
  - FavoritesProvider를 최상위 레이아웃에 배치 (AuthProvider 옆)
  - useFavorites() 호출 전 mounted 플래그 확인
  - Suspense 또는 로딩 상태로 초기화 완료까지 대기
**Warning signs:** 새로고침 후 ❤️ 버튼이 비어있다가 차워지는 현상

### Pitfall 3: Context 다중 인스턴스 생성
**What goes wrong:** 여러 Provider가 중첩되어 각각 독립적인 상태 유지 → Undo 실패
**Why it happens:** FavoritesProvider를 여러 페이지마다 배치
**How to avoid:**
  - Provider는 _app.tsx 또는 root layout에 1개만
  - 자식 컴포넌트에서 useFavorites() 호출
**Warning signs:** 한 페이지에서 추가한 즐겨찾기가 다른 페이지에 안 보임

### Pitfall 4: localStorage가 비활성화된 환경
**What goes wrong:** Safari 개인 창, 특정 브라우저 설정에서 localStorage 불가
**Why it happens:** 예측 없는 환경 가정
**How to avoid:**
  - 마운트 시 checkStorageAvailable() 실행
  - 실패 시 인메모리 상태 폴백 유지
  - 사용자에게 "저장 불가" 경고 표시
**Warning signs:** 특정 사용자만 즐겨찾기 기능 실패

### Pitfall 5: 타입 정의 누락으로 인한 런타임 오류
**What goes wrong:** localStorage에서 읽은 데이터가 예상과 다른 구조 → undefined 접근
**Why it happens:** 이전 버전의 localStorage 데이터, 손상된 JSON
**How to avoid:**
  - Zod/io-ts로 런타임 검증
  - 최소한 Array.isArray(parsed) 확인
  - 기본값(fallback) 제공
**Warning signs:** "Cannot read property 'id' of undefined"

---

## Code Examples

### MyPage 프로필 섹션 + 즐겨찾기 통합
```typescript
// src/app/(routes)/mypage/page.tsx
'use client';

import { useAuth } from '@/contexts/auth-context';
import { useFavorites } from '@/contexts/favorites-context';
import { useState } from 'react';
import { LogOut, Edit2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MyPage() {
  const { user, logout } = useAuth();
  const { favorites } = useFavorites();
  const [isEditing, setIsEditing] = useState(false);

  if (!user) {
    return <div className="p-8 text-center">로그인 필요</div>;
  }

  const handleLogout = () => {
    if (confirm('정말 로그아웃할까요?')) {
      logout();
      toast.success('로그아웃되었습니다');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* 프로필 섹션 */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="flex items-start gap-4">
          <img
            src={user.picture}
            alt={user.name}
            className="w-16 h-16 rounded-full"
          />
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-gray-600">{user.email}</p>
            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1 px-4 py-2 bg-blue-600 text-white rounded"
              >
                <Edit2 size={16} /> 편집
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 px-4 py-2 bg-red-600 text-white rounded"
              >
                <LogOut size={16} /> 로그아웃
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 즐겨찾기 섹션 */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-bold mb-4">
          저장된 영상 {favorites.length}개
        </h2>
        {favorites.length === 0 ? (
          <p className="text-gray-500">저장된 영상이 없습니다</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.map(fav => (
              <div key={fav.id} className="border rounded-lg overflow-hidden">
                <img
                  src={fav.thumbnail}
                  alt={fav.title}
                  className="w-full aspect-video object-cover"
                />
                <div className="p-3">
                  <p className="font-medium line-clamp-2">{fav.title}</p>
                  <p className="text-sm text-gray-600">{fav.channel}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| localStorage API | Favorites 저장 | ✓ | ES5+ | 인메모리 상태 (새로고침 시 초기화) |
| react-hot-toast | Toast 알림 | ✓ (설치 필요) | ^0.4.1 | shadcn/ui toast 또는 커스텀 |

**Missing dependencies with no fallback:**
- None

**Missing dependencies with fallback:**
- localStorage 비활성화 시 → 인메모리 폴백 (다만 새로고침 시 손실, UX 저하)

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Redux for local state | React Context | React 18+ | 번들 크기 감소, Context 성능 개선 |
| useReducer로 수동 localStorage | Context + useEffect 패턴 | React 16.8+ | 선언적, 버그 감소 |
| IndexedDB for local data | localStorage (300개 제한) | Browser API maturity | 단순성 우선, 나중에 확장 가능 |

**Deprecated/outdated:**
- Redux for local-only state: Context API가 대부분의 경우 충분
- class Component lifecycle: Hooks (useEffect)가 표준

---

## Validation Architecture

**SKIPPED** — workflow.nyquist_validation is false in .planning/config.json. No test infrastructure required for this phase.

---

## Sources

### Primary (HIGH confidence)
- **React Context API** - React 공식 문서, 이미 프로젝트에서 AuthContext 패턴으로 사용 중
- **localStorage API** - MDN Web Docs & ES5 표준 (모든 브라우저 지원)
- **react-hot-toast** - npm registry & 공식 문서 (최신 버전 ^0.4.1)
- **Project code** - src/contexts/auth-context.tsx, src/app/highlights/page.tsx (실제 구현 확인)

### Secondary (MEDIUM confidence)
- Phase 1 구현 패턴 (AuthContext, useAuth 훅) - 프로젝트 코드 검증
- CONTEXT.md (Phase 2 결정사항, 데이터 구조, UI/UX 요구사항) - 요구사항 문서

### Tertiary (LOW confidence)
- None - 모든 주요 기술은 프로젝트에서 이미 검증되거나 표준 API

---

## Metadata

**Confidence breakdown:**
- **Standard Stack:** HIGH - React, Context, localStorage 모두 프로젝트에 검증됨
- **Architecture:** HIGH - AuthContext 패턴이 이미 확립, localStorage API는 표준
- **Pitfalls:** HIGH - localStorage 에러 처리는 잘 알려진 패턴

**Research date:** 2025-03-25
**Valid until:** 2025-04-25 (localStorage/Context는 안정적, 30일 유효)
