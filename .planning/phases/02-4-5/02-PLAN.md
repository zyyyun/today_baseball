---
phase: 02-4-5
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/contexts/favorites-context.tsx
  - src/contexts/profile-context.tsx
  - src/components/favorites/favorite-button.tsx
  - src/app/highlights/page.tsx
  - src/types/index.ts
autonomous: true
requirements:
  - F6
  - F7
user_setup: []

must_haves:
  truths:
    - "사용자가 로그인 후 마이페이지에서 프로필 정보(이름, 이메일, 프로필사진) 확인 가능"
    - "사용자가 Highlights 페이지에서 영상 카드의 ❤️ 버튼으로 즐겨찾기 토글 가능"
    - "즐겨찾기 추가/제거 시 토스트 알림 + Undo 버튼(5초) 표시"
    - "마이페이지 즐겨찾기 섹션에서 저장된 영상 목록 그리드로 조회 가능"
    - "localStorage에 즐겨찾기 데이터 자동 저장/복구"
    - "페이지 새로고침 후 즐겨찾기 상태 유지"
  artifacts:
    - path: "src/contexts/favorites-context.tsx"
      provides: "Favorites 전역 상태 관리, localStorage 동기화"
      exports:
        - "FavoritesProvider"
        - "useFavorites()"
        - "Favorite 인터페이스"
    - path: "src/contexts/profile-context.tsx"
      provides: "프로필 편집 상태 관리"
      exports:
        - "ProfileProvider"
        - "useProfile()"
    - path: "src/components/favorites/favorite-button.tsx"
      provides: "Highlights 카드 내 ❤️ 토글 버튼"
      min_lines: 40
    - path: "src/app/highlights/page.tsx"
      provides: "FavoritesProvider 통합, 버튼 배치"
    - path: "src/types/index.ts"
      provides: "Favorite, UserProfile 타입 정의"
  key_links:
    - from: "src/contexts/favorites-context.tsx"
      to: "localStorage"
      via: "useEffect + JSON.stringify/parse"
      pattern: "localStorage.getItem.*favorites"
    - from: "src/components/highlights/page.tsx"
      to: "FavoritesContext"
      via: "useFavorites() 훅"
      pattern: "const.*useFavorites"
    - from: "src/components/favorites/favorite-button.tsx"
      to: "react-hot-toast"
      via: "toast() 호출"
      pattern: "toast\\("
    - from: "src/app/mypage/page.tsx"
      to: "useFavorites()"
      via: "favorites 데이터 렌더링"
      pattern: "favorites\\.map"
---

<objective>
Phase 2: 사용자 프로필 및 즐겨찾기 기능 - 첫 번째 계획 (컨텍스트 + 상태 관리)

**목표:**
- FavoritesContext 구현으로 즐겨찾기 전역 상태 관리
- ProfileContext 구현으로 프로필 편집 상태 관리
- localStorage 자동 동기화 패턴 확립
- 타입 정의 (Favorite, UserProfile) 추가
- Highlights 페이지에 FavoritesProvider 통합

**목적:**
Phase 2의 기초를 마련하기 위해 상태 관리 구조를 먼저 구축. 이후 계획에서 UI 컴포넌트(MyPage, FavoriteCard, ProfileEditModal)를 이 컨텍스트 위에 구현할 수 있도록.

**산출물:**
- FavoritesContext + 훅 (useFavorites)
- ProfileContext + 훅 (useProfile)
- 타입 정의 파일 업데이트
- react-hot-toast 설치
- 초기화된 Highlights 페이지 (FavoritesProvider 래핑)
</objective>

<execution_context>
@/Users/yunseo/.openclaw/workspace/today_baseball/.planning/phases/02-4-5/02-CONTEXT.md
@/Users/yunseo/.openclaw/workspace/today_baseball/.planning/phases/02-4-5/02-RESEARCH.md
@/Users/yunseo/.openclaw/workspace/today_baseball/.planning/REQUIREMENTS.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md

## 기존 패턴 참조

Phase 1 AuthContext 패턴 (`src/contexts/auth-context.tsx`):
- React.createContext() 기반 전역 상태
- useState + useEffect로 localStorage 동기화
- useCallback으로 액션 메모이제이션
- TypeScript 인터페이스로 컨텍스트 타입 정의
- Provider 컴포넌트 + 커스텀 훅

## 타입 정의

기존 `src/types/index.ts` 확인 필요. Favorite, UserProfile 타입 추가:

```typescript
// 기존 User 타입 (Phase 1)
export interface User {
  id: string;
  email: string;
  name: string;
  picture: string;
  provider: 'google' | 'kakao' | 'naver';
  tokenExpiry: number;
}

// Phase 2 추가
export interface Favorite {
  id: string;                    // YouTube video ID
  title: string;
  channel: string;
  thumbnail: string;
  savedAt: number;               // Date.now()
  gameDate?: string;             // "2025-03-25"
}

export interface UserProfile extends User {
  nickname?: string;             // 로컬 저장 (localStorage)
  bio?: string;                  // 로컬 저장 (localStorage)
}
```

## 레이아웃 통합 위치

`src/app/layout.tsx` 또는 `src/app/(routes)/layout.tsx` 확인:
- AuthProvider 이미 존재 → FavoritesProvider/ProfileProvider를 AuthProvider 안쪽에 배치
- 순서: `<AuthProvider><FavoritesProvider><ProfileProvider>{children}</ProfileProvider></FavoritesProvider></AuthProvider>`
</context>

<tasks>

<task type="auto">
  <name>Task 1: 타입 정의 추가 (Favorite, UserProfile)</name>
  <files>src/types/index.ts</files>
  <action>
기존 `src/types/index.ts` 읽고, User 인터페이스 아래에 Favorite과 UserProfile 인터페이스 추가.

**추가할 타입:**
```typescript
export interface Favorite {
  id: string;                    // YouTube video ID (e.g., "dQw4w9WgXcQ")
  title: string;                 // "삼성 라이온즈 vs LG 트윈스"
  channel: string;               // "KBO리그 공식"
  thumbnail: string;             // YouTube 썸네일 URL
  savedAt: number;               // timestamp from Date.now()
  gameDate?: string;             // optional, format: "2025-03-25"
}

export interface UserProfile extends User {
  nickname?: string;             // 사용자 정의 이름 (최대 20자)
  bio?: string;                  // 자기소개 (최대 100자)
  // name, email, picture, id, provider, tokenExpiry는 User에서 상속
}
```

**주의:**
- User 인터페이스는 그대로 유지 (Google OAuth 정보)
- UserProfile은 User 확장 (추가 편집 가능 필드)
- Favorite은 독립 인터페이스 (YouTube 데이터)
  </action>
  <verify>
  - `src/types/index.ts` 파일 존재
  - Favorite 인터페이스 정의됨 (id, title, channel, thumbnail, savedAt, gameDate)
  - UserProfile 인터페이스 정의됨 (User 확장)
  - TypeScript 컴파일 오류 없음: `npm run build 2>&1 | head -20`
  </verify>
  <done>
타입 정의 추가 완료. Favorite, UserProfile 모두 정의되고, TypeScript 오류 없음.
  </done>
</task>

<task type="auto">
  <name>Task 2: FavoritesContext 구현 (localStorage 동기화)</name>
  <files>src/contexts/favorites-context.tsx</files>
  <action>
신규 파일 생성. React Context + localStorage 패턴으로 즐겨찾기 전역 상태 관리.

**구현 요구사항 (02-RESEARCH.md Pattern 1 참조):**

1. **FavoritesContext 인터페이스:**
   - favorites: Favorite[] (저장된 즐겨찾기 목록)
   - isFavorited(id: string): boolean
   - addFavorite(favorite: Favorite): void (300개 제한 체크)
   - removeFavorite(id: string): void
   - undo(id: string, favorite: Favorite): void (Undo 패턴)

2. **FavoritesProvider 컴포넌트:**
   - 마운트 시 localStorage에서 'favorites' 키 읽기
   - mounted 플래그로 hydration 문제 방지
   - favorites 변경 시마다 자동으로 localStorage 저장
   - try-catch로 QuotaExceededError, 파싱 오류 처리
   - addFavorite: 300개 제한 초과 시 에러 throw

3. **useFavorites 훅:**
   - useContext로 FavoritesContext 접근
   - context가 undefined면 에러: 'useFavorites must be used within FavoritesProvider'

4. **에러 처리:**
   - localStorage 비활성화: 콘솔 경고, 기본값 []로 초기화
   - JSON 파싱 실패: 콘솔 경고, 기본값 [] 사용
   - 저장 공간 부족: throw new Error('저장 공간 부족') → UI는 Task 4에서 토스트로 처리

**코드 구조 (02-RESEARCH.md 예제 참고):**
- createContext, useState, useEffect, useCallback 임포트
- Favorite 타입 임포트 (from @/types)
- FavoritesProvider, useFavorites 내보내기

**주의:**
- addFavorite에서 중복 체크: 이미 존재하면 return (상태 변경 없음)
- savedAt는 addFavorite 내에서 Date.now() 설정 (클라이언트 호출 시점)
- undo는 제거된 항목을 목록 맨 앞에 다시 추가
  </action>
  <verify>
  - 파일 생성됨: `test -f src/contexts/favorites-context.tsx && echo OK`
  - FavoritesProvider 컴포넌트 존재
  - useFavorites 훅 존재
  - 임포트 가능성 확인: `grep -n "export function FavoritesProvider\|export function useFavorites" src/contexts/favorites-context.tsx`
  - addFavorite에서 300개 제한 체크: `grep -n "prev.length >= 300" src/contexts/favorites-context.tsx`
  </verify>
  <done>
FavoritesContext 구현 완료. FavoritesProvider와 useFavorites 훅 모두 정의, localStorage 동기화 및 에러 처리 포함.
  </done>
</task>

<task type="auto">
  <name>Task 3: ProfileContext 구현 (프로필 편집 상태)</name>
  <files>src/contexts/profile-context.tsx</files>
  <action>
신규 파일 생성. 프로필 편집(nickname, bio) 상태를 관리하는 Context.

**구현 요구사항:**

1. **ProfileContext 인터페이스:**
   - profileData: UserProfile (현재 사용자 프로필 + 편집 필드)
   - updateNickname(nickname: string): void (최대 20자 검증)
   - updateBio(bio: string): void (최대 100자 검증)
   - saveProfile(): void (localStorage에 저장)
   - discardChanges(): void (변경 취소)

2. **ProfileProvider 컴포넌트:**
   - User 정보는 AuthContext에서 받아 병합
   - nickname, bio는 localStorage의 'profile' 키에서 읽기
   - 마운트 시 localStorage 복구
   - saveProfile 호출 시 localStorage 업데이트
   - discardChanges로 초기 상태 복구

3. **useProfile 훅:**
   - useContext로 ProfileContext 접근
   - context undefined 시 에러 메시지

4. **검증:**
   - nickname: 1-20자 (한글/영문/숫자 허용)
   - bio: 0-100자 (공백 허용)

**코드 구조:**
- createContext, useState, useEffect, useCallback 임포트
- UserProfile, User 타입 임포트
- ProfileProvider, useProfile 내보내기

**주의:**
- User(Google OAuth 정보) + 로컬 편집 필드 병합
- 초기 로드 시 AuthContext의 user 필요 (Task 4에서 래핑 시 자동)
- localStorage 키: 'profile' (변경하지 말 것)
  </action>
  <verify>
  - 파일 생성: `test -f src/contexts/profile-context.tsx && echo OK`
  - ProfileProvider 컴포넌트 존재
  - useProfile 훅 존재
  - 검증 로직 확인: `grep -n "nickname.length\|bio.length" src/contexts/profile-context.tsx`
  </verify>
  <done>
ProfileContext 구현 완료. ProfileProvider와 useProfile 훅 정의, nickname/bio 검증 및 localStorage 통합.
  </done>
</task>

<task type="auto">
  <name>Task 4: react-hot-toast 설치 + Toaster 통합</name>
  <files>package.json, src/app/layout.tsx</files>
  <action>
1. **npm 설치:**
   ```bash
   npm install react-hot-toast@^0.4.1
   ```

2. **Toaster 컴포넌트 통합 (src/app/layout.tsx 또는 src/app/providers.tsx):**
   - "use client" 선언 필요 (클라이언트 컴포넌트)
   - import { Toaster } from 'react-hot-toast'
   - JSX: `<Toaster position="top-right" />`
   - 위치: AuthProvider/FavoritesProvider 아래 (모든 페이지에서 접근 가능하도록)

3. **레이아웃 구조:**
   ```
   <html>
     <body>
       <AuthProvider>
         <FavoritesProvider>
           <ProfileProvider>
             {children}
           </ProfileProvider>
         </FavoritesProvider>
         <Toaster position="top-right" />
       </AuthProvider>
     </body>
   </html>
   ```

**주의:**
- Toaster는 최상위 레이아웃에 1개만 (중복 금지)
- position: "top-right" 권장 (모바일도 충돌 없음)
- "use client" 선언 필수
  </action>
  <verify>
  - 설치 확인: `npm list react-hot-toast 2>&1 | grep "react-hot-toast"`
  - package.json 업데이트: `grep "react-hot-toast" package.json`
  - Toaster import 확인: `grep -n "import.*Toaster\|from 'react-hot-toast'" src/app/layout.tsx`
  - Toaster 렌더링 확인: `grep -n "<Toaster" src/app/layout.tsx`
  </verify>
  <done>
react-hot-toast 설치 완료, Toaster 컴포넌트 레이아웃에 통합됨.
  </done>
</task>

<task type="auto">
  <name>Task 5: 레이아웃 Provider 통합 (AuthProvider → FavoritesProvider → ProfileProvider)</name>
  <files>src/app/layout.tsx</files>
  <action>
현재 레이아웃에서 AuthProvider가 이미 존재. 그 내부에 FavoritesProvider, ProfileProvider를 추가.

**현재 구조 확인:**
```tsx
// 예상 구조
export default function RootLayout() {
  return (
    <html>
      <body>
        <AuthProvider>
          {/* 여기에 FavoritesProvider, ProfileProvider 추가 */}
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
```

**수정:**
```tsx
'use client';

import { AuthProvider } from '@/contexts/auth-context';
import { FavoritesProvider } from '@/contexts/favorites-context';
import { ProfileProvider } from '@/contexts/profile-context';
import { Toaster } from 'react-hot-toast';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        <AuthProvider>
          <FavoritesProvider>
            <ProfileProvider>
              {children}
              <Toaster position="top-right" />
            </ProfileProvider>
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
```

**주의:**
- "use client" 선언 필수
- Provider 순서 중요: 내부 Provider가 외부 컨텍스트에 접근 가능하도록
- Toaster는 모든 자식 컴포넌트가 접근 가능한 위치에 배치
  </action>
  <verify>
  - 파일 수정: `grep -n "FavoritesProvider\|ProfileProvider" src/app/layout.tsx | head -5`
  - Provider 중첩 확인: `grep -n "<AuthProvider>\|<FavoritesProvider>\|<ProfileProvider>" src/app/layout.tsx`
  - Toaster 존재: `grep -n "Toaster" src/app/layout.tsx`
  - TypeScript 오류 없음: `npm run build 2>&1 | head -20`
  </verify>
  <done>
레이아웃 Provider 통합 완료. AuthProvider 내에 FavoritesProvider, ProfileProvider 중첩, Toaster 통합.
  </done>
</task>

<task type="auto">
  <name>Task 6: FavoriteButton 컴포넌트 (Highlights 카드용)</name>
  <files>src/components/favorites/favorite-button.tsx</files>
  <action>
신규 컴포넌트. Highlights 페이지의 카드 하단에 배치될 ❤️ 토글 버튼.

**구현 요구사항:**

1. **Props:**
   ```typescript
   interface FavoriteButtonProps {
     highlight: Highlight;        // YouTube 영상 정보
     isFavorite: boolean;         // 즐겨찾기 여부
     onToggle?: () => void;       // 부모 컴포넌트 동기화 (선택)
   }
   ```

2. **동작:**
   - 클릭 → toggleFavorite() 함수 호출
   - isFavorite=false → 추가 → useFavorites.addFavorite() → 토스트 + Undo
   - isFavorite=true → 제거 → useFavorites.removeFavorite() → 토스트 + Undo

3. **토스트 알림 (02-RESEARCH.md Pattern 2 참조):**
   - **추가 성공:** "즐겨찾기에 추가됨" + [되돌리기] 버튼 (5초)
   - **제거 성공:** "즐겨찾기에서 제거됨" + [되돌리기] 버튼 (5초)
   - **300개 초과:** toast.error('더 이상 추가할 수 없습니다')

4. **UI:**
   - Heart 아이콘 (lucide-react)
   - 미저장: `<Heart className="text-gray-400" />`
   - 저장됨: `<Heart className="fill-red-500 text-red-500" />`
   - 버튼 라벨: aria-label 포함 ("즐겨찾기 추가" / "즐겨찾기 제거")

5. **에러 처리:**
   - addFavorite에서 Error throw → catch해서 toast.error 표시

**코드 구조:**
- "use client" 선언
- useFavorites 훅 사용
- toast from 'react-hot-toast'
- Heart from 'lucide-react'
- Highlight, Favorite 타입 임포트

**주의:**
- Favorite 객체 생성: id, title, channel, thumbnail은 highlight에서, savedAt는 Date.now()
- Undo 토스트: removeFavorite + undo 로직 분리
- 200-300바이트 데이터 → 30개 정도만 저장해도 ~5-10MB 소요
  </action>
  <verify>
  - 파일 생성: `test -f src/components/favorites/favorite-button.tsx && echo OK`
  - 컴포넌트 함수 정의: `grep -n "export default function FavoriteButton" src/components/favorites/favorite-button.tsx`
  - useFavorites 훅 사용: `grep -n "useFavorites()" src/components/favorites/favorite-button.tsx`
  - Heart 아이콘: `grep -n "import.*Heart\|<Heart" src/components/favorites/favorite-button.tsx`
  - toast 호출: `grep -n "toast(" src/components/favorites/favorite-button.tsx | head -3`
  </verify>
  <done>
FavoriteButton 컴포넌트 구현 완료. ❤️ 토글, 토스트 + Undo, 에러 처리 모두 포함.
  </done>
</task>

<task type="auto">
  <name>Task 7: Highlights 페이지 수정 (FavoritesProvider 래핑 + 버튼 통합)</name>
  <files>src/app/highlights/page.tsx</files>
  <action>
기존 src/app/highlights/page.tsx 수정 (현재 상태: favorites 상태 수동 관리).

**수정 요구사항:**

1. **FavoritesProvider는 레이아웃 단계에서 이미 감싼 상태 (Task 5) → 여기서는 useFavorites() 사용만**

2. **상태 변경:**
   - 현재: `const [favorites, setFavorites] = useState<string[]>([])`
   - 수정: `const { favorites, isFavorited } = useFavorites()`
   - favorites는 이제 Favorite[] (string[] 아님)

3. **HighlightCard에 FavoriteButton 추가:**
   - 카드 하단 버튼 영역에 FavoriteButton 컴포넌트 추가
   - Props: `highlight={highlight}, isFavorite={isFavorited(highlight.id)}`
   - 레이아웃: [▶️ 시청] [❤️ 저장] (나란히)

4. **카테고리 필터링:**
   - "favorite" 카테고리 클릭 → useFavorites().favorites 사용
   - 현재: `if (activeCategory === "favorite") setHighlights([])`
   - 수정: 자동 (isFavorited로 필터링)

5. **검색 로직:**
   - filteredHighlights 계산에서 favorites.map으로 ID 비교

**코드 구조:**
```typescript
'use client'

import { useFavorites } from '@/contexts/favorites-context'
import FavoriteButton from '@/components/favorites/favorite-button'

export default function HighlightsPage() {
  const { favorites, isFavorited } = useFavorites()
  // ... 기존 로직

  // 카테고리별 필터
  const displayHighlights = activeCategory === 'favorite'
    ? highlights.filter(h => isFavorited(h.id))
    : highlights
}
```

**주의:**
- useFavorites()는 FavoritesProvider 내에서만 사용 가능 (레이아웃에서 래핑됨)
- Favorite[] vs string[] 타입 일관성 유지
- HighlightCard 컴포넌트 확인 후 FavoriteButton 위치 결정
  </action>
  <verify>
  - useFavorites import 확인: `grep -n "import.*useFavorites\|from '@/contexts/favorites-context'" src/app/highlights/page.tsx`
  - FavoriteButton import 확인: `grep -n "import.*FavoriteButton\|from '@/components/favorites" src/app/highlights/page.tsx`
  - favorites 상태 제거: `grep -n "setFavorites\|useState.*favorites" src/app/highlights/page.tsx | wc -l` (0이어야 함)
  - isFavorited 사용: `grep -n "isFavorited(" src/app/highlights/page.tsx`
  - TypeScript 오류 없음: `npm run build 2>&1 | head -20`
  </verify>
  <done>
Highlights 페이지 수정 완료. FavoritesProvider 통합, useFavorites 훅 사용, FavoriteButton 추가.
  </done>
</task>

</tasks>

<verification>
**Phase 2-01 완료 확인:**

1. 타입 정의 (Task 1)
   - [ ] `src/types/index.ts`에 Favorite, UserProfile 타입 정의
   - [ ] TypeScript 컴파일 성공

2. FavoritesContext (Task 2)
   - [ ] `src/contexts/favorites-context.tsx` 파일 존재
   - [ ] FavoritesProvider, useFavorites 내보내기
   - [ ] localStorage 동기화 (useEffect)
   - [ ] 300개 제한 체크
   - [ ] Undo 로직

3. ProfileContext (Task 3)
   - [ ] `src/contexts/profile-context.tsx` 파일 존재
   - [ ] ProfileProvider, useProfile 내보내기
   - [ ] nickname (1-20자), bio (0-100자) 검증

4. react-hot-toast (Task 4)
   - [ ] package.json에 react-hot-toast@^0.4.1 추가
   - [ ] npm install 완료
   - [ ] Toaster 컴포넌트 레이아웃 통합

5. 레이아웃 통합 (Task 5)
   - [ ] `src/app/layout.tsx` 수정
   - [ ] AuthProvider → FavoritesProvider → ProfileProvider → children
   - [ ] Toaster 통합

6. FavoriteButton (Task 6)
   - [ ] `src/components/favorites/favorite-button.tsx` 생성
   - [ ] ❤️ 토글, 토스트 + Undo 구현
   - [ ] aria-label 포함

7. Highlights 통합 (Task 7)
   - [ ] FavoritesProvider 내에서 useFavorites() 사용
   - [ ] FavoriteButton 컴포넌트 추가
   - [ ] favorites 상태 제거 (Context 사용)

8. 빌드 검증
   - [ ] `npm run build` 성공
   - [ ] 콘솔 에러 없음
</verification>

<success_criteria>
1. **FavoritesContext 작동:**
   - FavoritesProvider로 감싼 컴포넌트에서 useFavorites() 호출 가능
   - favorites 배열 조회, addFavorite/removeFavorite 함수 작동
   - localStorage에 자동 저장/복구

2. **토스트 알림 작동:**
   - react-hot-toast 설치 완료
   - Toaster 컴포넌트 레이아웃에 렌더링
   - toast() 함수 사용 가능

3. **Highlights 페이지 통합:**
   - FavoriteButton 렌더링
   - ❤️ 클릭 → 토스트 + localStorage 업데이트

4. **타입 안전성:**
   - Favorite, UserProfile 타입 정의
   - TypeScript 컴파일 에러 없음
   - IDE 자동완성 작동

5. **다음 계획 준비:**
   - FavoritesContext/ProfileContext 기반 위에 MyPage, FavoriteCard, ProfileEditModal 컴포넌트 구현 가능 상태
</success_criteria>

<output>
After completion, create `.planning/phases/02-4-5/02-01-SUMMARY.md`

Summary should include:
- 각 Task별 구현 완료 상태
- FavoritesContext, ProfileContext 기본 API
- 다음 계획(02-02)에서 의존할 컴포넌트 위치
- 주요 타입 정의 위치
- localStorage 키 정리 (favorites, profile)
</output>
