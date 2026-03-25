# Phase 2: 사용자 프로필 및 즐겨찾기 - Context

**Gathered:** 2025-03-25
**Status:** Ready for planning
**Source:** User discussion & requirements analysis

---

<domain>
## Phase Boundary

**What this phase delivers:**
- 마이페이지(MyPage) 완벽 구현 (프로필 표시, 정보 편집)
- 즐겨찾기 기능 완벽 구현 (추가, 조회, 제거)
- Highlights 페이지에 즐겨찾기 버튼 통합
- 로컬 데이터 저장소 기반 즐겨찾기 관리 (localStorage)

**What this phase does NOT include:**
- 클라우드 데이터베이스 연동 (Supabase, Firebase) → Phase 3/v1.1
- 다중 디바이스 동기화 → Phase 3/v1.1
- 프로필 사진 변경 → Phase 3+
- 계정 삭제 → v1.0 범위 초과
- 이메일/비밀번호 회원가입 → Phase 3

</domain>

---

<decisions>
## Implementation Decisions (Locked)

### 1. 즐겨찾기 데이터 저장소
**Decision:** localStorage만 사용 (Phase 2)
**Why:**
- 빠른 구현 (DB 설정 불필요)
- 로컬 전용 저장 (사용자 기대도 낮음, v1.0 특성)
- Phase 3에서 Supabase로 마이그레이션 가능하도록 설계
**Implementation:**
- Key: `favorites` (JSON array)
- localStorage 크기 제한: ~5-10MB (약 500-1000개 영상 저장 가능)
- 최대 300개 즐겨찾기 제한 (성능/UX)
- 초과 시: "더 이상 추가할 수 없습니다" 메시지

### 2. 즐겨찾기 데이터 구조
**Decision:** 제목 + 썸네일 + 채널 + 저장날짜 조합
**Why:**
- 마이페이지 표시에 충분한 정보
- localStorage 용량 효율적
- YouTube 데이터와 일치 (Highlights 페이지)
**Data Structure:**
```typescript
interface Favorite {
  id: string;                    // YouTube video ID
  title: string;                 // "삼성 라이온즈 vs LG 트윈스"
  channel: string;               // "KBO리그 공식"
  thumbnail: string;             // YouTube 썸네일 URL
  savedAt: number;               // timestamp (Date.now())
  gameDate?: string;             // "2025-03-25" (optional)
}

// localStorage 형식
{
  "favorites": [
    {
      "id": "dQw4w9WgXcQ",
      "title": "...",
      "channel": "...",
      "thumbnail": "...",
      "savedAt": 1711270800000
    }
    // ... 최대 300개
  ]
}
```

### 3. 프로필 정보 편집 정책
**Decision:** Google OAuth 정보는 읽기만, 추가 필드만 편집 가능
**Why:**
- Google OAuth로부터의 정보는 신뢰성 높음 (외부 검증됨)
- 사용자 맞춤 정보(닉네임, 자기소개)는 유연하게 편집
- 데이터베이스 없이도 구현 가능 (localStorage)
**Editable Fields:**
- `nickname`: 사용자 정의 이름 (최대 20자)
- `bio`: 자기소개 (최대 100자)
**Read-only Fields:**
- `name`: Google OAuth로부터 (변경 불가)
- `email`: Google OAuth로부터 (변경 불가)
- `picture`: Google OAuth로부터 (변경 불가)
**Storage:**
```typescript
interface UserProfile {
  // From Google OAuth (httpOnly cookie, read-only)
  id: string;
  email: string;
  name: string;
  picture: string;
  provider: 'google' | 'kakao' | 'naver';
  tokenExpiry: number;

  // User-editable (localStorage)
  nickname?: string;
  bio?: string;
}
```

### 4. MyPage 레이아웃 & 섹션
**Decision:** 프로필 섹션 + 즐겨찾기 섹션 (필수)
**Why:**
- F6, F7 요구사항 모두 충족
- 명확한 정보 계층
- 향후 확장 가능한 구조
**Sections:**

**1) 프로필 섹션 (상단)**
- 프로필 사진 (Google)
- 사용자명 (Google, 읽기만)
- 이메일 (Google, 읽기만)
- 닉네임 필드 (편집 가능)
- 자기소개 필드 (편집 가능)
- [편집] 버튼 (모달 열기)
- [로그아웃] 버튼

**2) 즐겨찾기 섹션 (하단)**
- "저장된 영상 {count}개"
- 그리드 형태 (3열, 모바일 1열)
  - 각 카드: 썸네일 + 제목 + 채널명
  - [❤️ 제거] 버튼 (hover 시 표시)

**세부 사항:**
- 반응형: Desktop (3열), Tablet (2열), Mobile (1열)
- 즐겨찾기 없음: "저장된 영상이 없습니다" 메시지
- 로그아웃 확인: "정말 로그아웃할까요?" 팝업

### 5. 즐겨찾기 UI/UX - 버튼 위치 & 상호작용
**Decision:** Highlights 카드 하단에 ❤️ 버튼 + 토스트 알림
**Why:**
- 일관된 카드 레이아웃 (버튼 위치 표준)
- 빠른 토글 (확인창 없음)
- 실수 복구 가능 (토스트의 [되돌리기] 버튼)
**Implementation:**

**Highlights 페이지:**
```
┌─────────────────────┐
│   [썸네일]          │
│   제목              │
│   채널              │
│ [▶️ 시청] [❤️ 저장] │  ← ❤️ 버튼 위치
└─────────────────────┘
```

**동작:**
- 미저장: 빈 하트 (🤍) → 클릭 → 차있는 하트 (❤️)
- 저장됨: 차있는 하트 (❤️) → 클릭 → 빈 하트 (🤍)

**피드백:**
- 저장: 토스트 "즐겨찾기에 추가됨" + [되돌리기] 버튼
- 제거: 토스트 "즐겨찾기에서 제거됨" + [되돌리기] 버튼
- 초과: 토스트 "더 이상 추가할 수 없습니다" (300개 제한)

**MyPage 즐겨찾기:**
- 각 카드 하단에 [❤️ 제거] 버튼
- 클릭 → 즉시 제거 (확인 없음) + 토스트 + Undo

### 6. 데이터 동기화 & 저장 전략
**Decision:** Phase 2는 로컬만 (localStorage), Phase 3에서 클라우드 추가
**Why:**
- Phase 2 범위 명확화 (데이터베이스 불필요)
- 싱글 브라우저 환경에서 완벽히 작동
- Phase 3에서 Supabase 마이그레이션 경로 명확
**Limitations (사용자에게 투명):**
- 브라우저 캐시 삭제 → 즐겨찾기 사라짐
- 다른 브라우저/디바이스 → 즐겨찾기 없음
**Migration Plan (Phase 3):**
```typescript
// Phase 2: localStorage만 사용
const favorites = JSON.parse(localStorage.getItem('favorites') || '[]')

// Phase 3: Supabase + localStorage 하이브리드
const favoritesDb = await fetchFromSupabase(userId)
const favoritesFallback = JSON.parse(localStorage.getItem('favorites') || '[]')
const favorites = favoritesDb?.length > 0 ? favoritesDb : favoritesFallback
```

### Claude's Discretion

**1. 프로필 수정 모달 설계**
- 인라인 편집 vs 별도 모달 → 모달 권장 (명확한 저장)
- [저장] [취소] 버튼 포함
- 바뀐 필드만 localStorage 업데이트

**2. 즐겨찾기 정렬/필터링**
- 저장 날짜순 (최신순) 기본
- 향후 정렬 옵션 추가 가능

**3. 즐겨찾기 검색**
- Phase 2: 제목 검색만 (간단)
- Phase 3+: 채널 필터링, 고급 검색

**4. 마이페이지 모바일 최적화**
- 프로필 섹션: 세로 레이아웃
- 즐겨찾기: 1열 그리드
- 버튼: 큰 터치 영역 (44px+)

</decisions>

---

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase 1 결정사항 (유지해야 함)
- `.planning/phases/01-google-oauth-5-7/01-CONTEXT.md` — Phase 1 보안/인증 결정
- Phase 1 구현 상태: httpOnly 쿠키, AuthContext, useAuth 훅 모두 준비됨

### Requirements & Roadmap
- `.planning/REQUIREMENTS.md` — Phase 2 Acceptance Criteria (F6, F7)
- `.planning/ROADMAP.md` — Phase 2 목표 및 산출물

### 프로젝트 문서
- `.planning/PROJECT.md` — 프로젝트 비전 및 기술 스택

### 현재 구현된 코드 (검토 필수)
- `src/app/(routes)/mypage/page.tsx` — MyPage 페이지 구조 (존재 여부 확인)
- `src/components/auth/profile-card.tsx` — ProfileCard 컴포넌트 (기본 UI)
- `src/contexts/auth-context.tsx` — AuthContext (useAuth 훅 제공)
- `src/app/(routes)/highlights/page.tsx` — Highlights 페이지 (즐겨찾기 버튼 통합 위치)
- `src/lib/axios-instance.ts` — Axios 설정 (API 호출)

### 라이브러리 & 패턴
- React Context API (이미 사용 중)
- TypeScript types (기존 User 타입 확장)
- Tailwind CSS (일관된 스타일)
- localStorage API (JavaScript 표준)

</canonical_refs>

---

<specifics>
## Specific Ideas & References

### MyPage 컴포넌트 구조
```typescript
// src/app/(routes)/mypage/page.tsx
export default function MyPage() {
  return (
    <div>
      <ProfileSection />        // 프로필 표시 + 편집
      <FavoritesSection />      // 즐겨찾기 그리드
    </div>
  )
}
```

### 즐겨찾기 Context (선택사항)
- FavoritesContext 추가로 전역 상태 관리
- useAuth와 병렬로 제공 (훅 패턴)
- localStorage 동기화 자동화

### 토스트 알림 구현
- react-hot-toast 또는 shadcn/ui toast
- [되돌리기] 버튼: 5초 타임아웃
- 여러 토스트 동시 표시 가능

### 에러 처리
- localStorage 부족: "저장 공간 부족" 메시지
- JSON 파싱 실패: 자동 복구 (기본값 사용)
- API 호출 실패: Phase 3에서 고려

</specifics>

---

<deferred>
## Deferred Ideas

- **프로필 사진 변경** → Phase 3+ (이미지 업로드, 크롭 필요)
- **다중 디바이스 동기화** → Phase 3/v1.1 (Supabase 연동)
- **즐겨찾기 태그/분류** → Phase 3+ (고급 기능)
- **즐겨찾기 공유** → Phase 4+ (소셜 기능)
- **자동 백업** → Phase 3/v1.1 (DB 연동)
- **계정 삭제** → 법률 검토 후 (GDPR, 개인정보보호)
- **이메일/비밀번호 가입** → Phase 3
- **알림 설정** → Phase 3+
- **다크 모드** → v1.1+ (전사 기능)

</deferred>

---

**Phase:** 02-4-5
**Context gathered:** 2025-03-25
**Next step:** `/gsd:plan-phase 2` — 상세 계획 수립 및 task 분해

