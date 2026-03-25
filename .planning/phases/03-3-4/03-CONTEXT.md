# Phase 3: 추가 소셜 로그인 및 마무리 - Context

**Gathered:** 2026-03-25
**Status:** Ready for planning
**Source:** User discussion & Phase 1-2 decisions

---

<domain>
## Phase Boundary

**What this phase delivers:**
- Kakao OAuth 2.0 구현 및 통합
- Naver OAuth 2.0 구현 및 통합
- 다중 OAuth 제공자 관리 (Google/Kakao/Naver)
- 계정 연동 기능 (동일 이메일 감지 및 병합)
- v1.0 완성 및 배포 준비
- 전체 QA 테스트 및 버그 수정

**What this phase does NOT include:**
- 클라우드 데이터베이스 연동 (Supabase, Firebase) → v1.1
- 프로필 사진 변경 → v1.1+
- 다중 디바이스 동기화 → v1.1
- 사용자 커뮤니티/댓글 → Phase 4+
- 푸시 알림 → v1.1+
- 검색/필터링 고급 기능 → v1.1+

</domain>

---

<decisions>
## Implementation Decisions (Locked)

### 1. 다중 OAuth 제공자 UI 패턴
**Decision:** 모달 선택 방식
**Why:**
- 깔끔한 UX (한 화면에 선택 옵션)
- 모바일 친화적
- 로그인 화면 일관성 유지

**Implementation:**
- [Login] 버튼 클릭 → 모달 팝업 표시
- 모달 내 3개 OAuth 버튼: [Google] [Kakao] [Naver]
- 각 버튼 클릭 → 해당 제공자 OAuth 플로우
- 모달 닫기 버튼 포함

**Responsive:**
- Desktop: 모달 중앙 정렬, 3개 버튼 가로 배열
- Mobile: 모달 내 3개 버튼 세로 스택

### 2. 계정 연동 전략
**Decision:** 사용자 확인 팝업 (Merge with Confirmation)
**Why:**
- 사용자 선택권 명확
- 실수로 인한 계정 혼동 방지
- Phase 3 범위 내 구현 가능

**Implementation:**
```
1. 사용자가 Kakao로 로그인 시도
2. Backend: Kakao 이메일 → 기존 사용자 검색
3. 기존 사용자 발견 시:
   모달: "이미 Google 계정(user@gmail.com)이 있습니다.
          현재 Kakao 계정과 연동하시겠습니까?"
   [연동] [새로운 계정] [취소]

4a. [연동] → 토큰 갱신, 사용자는 Google/Kakao 둘 다 로그인 가능
4b. [새로운 계정] → 별도 계정 생성 (Phase 3.1에서 계정 분리 UI 제공)
4c. [취소] → 로그인 취소, 모달 닫기
```

**Data Structure:**
```typescript
interface User {
  id: string;
  email: string;
  name: string;
  picture: string;

  // 다중 OAuth 지원
  providers: {
    google?: { id: string; tokenExpiry: number };
    kakao?: { id: string; tokenExpiry: number };
    naver?: { id: string; tokenExpiry: number };
  };

  // 다른 필드 (Phase 2에서 추가된)
  nickname?: string;
  bio?: string;
  tokenExpiry: number; // 마지막 로그인 토큰 만료
}
```

**Storage:**
- httpOnly 쿠키: 모든 제공자의 현재 세션 토큰 (Phase 1과 동일)
- Backend: 사용자 providers 배열에 모든 연동된 OAuth 정보 저장

### 3. OAuth 실패 & 에러 처리
**Decision:** 재시도 버튼 제공 + 명확한 에러 메시지
**Why:**
- 사용자 친화적 (재시도 옵션)
- OAuth는 네트워크 의존적 (일시적 오류 가능)
- 다른 제공자로 전환하지 않음 (혼동 방지)

**Implementation:**
```
OAuth 실패 시나리오:
1. 사용자가 Kakao 로그인 클릭
2. Kakao OAuth 서버 오류 또는 네트워크 실패
3. 모달 표시:
   ❌ Kakao 로그인 실패
   "Kakao 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요."
   [다시 시도] [다른 방법] [취소]

4a. [다시 시도] → Kakao OAuth 플로우 재시작
4b. [다른 방법] → 모달 닫기, 다른 OAuth 제공자 선택 가능
4c. [취소] → 모달 닫기
```

**Error Messages:**
- "Kakao 서버에 연결할 수 없습니다" (Network Error)
- "Kakao 계정 정보를 가져올 수 없습니다" (API Error)
- "로그인 요청이 거부되었습니다" (Permission Error)
- "세션 만료. 다시 시도하세요" (Session Timeout)

### 4. v1.0 출시 기준 (Success Criteria)
**Decision:** 3가지 모두 필수

**1) 기능 검증: 3개 OAuth 모두 동작 + 계정 연동**
```
Checklist:
- [ ] Google OAuth: 로그인/로그아웃/토큰 갱신 동작
- [ ] Kakao OAuth: 로그인/로그아웃/토큰 갱신 동작
- [ ] Naver OAuth: 로그인/로그아웃/토큰 갱신 동작
- [ ] 계정 연동: 동일 이메일로 2개 이상 제공자 로그인 가능
- [ ] 다중 로그아웃: 모든 제공자에서 로그아웃
- [ ] MyPage: 프로필 표시 및 즐겨찾기 그리드 동작
- [ ] Favorites: 추가/제거/persist across page reload
- [ ] 에러 처리: 로그인 실패 시 재시도 가능
```

**2) 성능 기준:**
- **초기 페이지 로딩 < 3초** (Time to Interactive)
  - First Contentful Paint < 1.5초
  - Largest Contentful Paint < 2.5초
  - Cumulative Layout Shift < 0.1

- **Lighthouse 모바일 성능 80+ 점수**
  - Performance, Accessibility, Best Practices, SEO 모두 확인
  - 콘솔 에러 0개

- **응답성:**
  - 로그인 모달 열기 < 200ms
  - OAuth 리다이렉트 < 500ms

**3) QA 테스트:**
```
수동 테스트 범위:
- Browser: Chrome, Firefox, Safari, Edge (최신 버전)
- Device: Desktop, Tablet (iPad), Mobile (iPhone/Android)
- Scenarios:
  1. 각 OAuth 제공자로 처음 로그인
  2. 동일 이메일로 다른 제공자 로그인 → 계정 연동
  3. 로그인 오류 시 재시도
  4. 로그아웃 후 다시 로그인
  5. 즐겨찾기 추가/제거/persist
  6. 프로필 정보 표시 (Google 정보)
  7. 토큰 만료 및 자동 갱신 (if time permits)
  8. 모바일에서 모든 기능

결과:
- 버그 0개 (또는 Phase 3.1로 deferred)
- 사용자 경험 일관성 확인
```

### 5. 토큰 저장 및 관리 확장
**Decision:** httpOnly 쿠키 유지 + Backend 다중 제공자 추적
**Why:**
- Phase 1에서 결정된 보안 정책 유지
- 다중 제공자 토큰 구분 필요

**Implementation:**
```typescript
// Frontend: AuthContext 확장
interface AuthContextType {
  user: User | null;
  providers: string[]; // ["google", "kakao", "naver"] 중 연동된 것만
  activeProvider: string; // 현재 로그인한 제공자
  logout(provider?: string): void; // 특정 제공자만 로그아웃
}

// Backend: 각 제공자별 토큰 관리
// httpOnly 쿠키에는 현재 활성 토큰만
// 다른 제공자 토큰은 DB에 암호화하여 저장 (Phase 3+)
```

### Claude's Discretion

**1. 계정 분리 UI**
- Phase 3: 연동 확인 팝업만 (간단)
- Phase 3.1: 마이페이지에 "연동된 계정" 섹션 추가 (계정 관리)

**2. 프로바이더별 사용자 데이터 차이 처리**
- Google: name, email, picture
- Kakao: nickname (kakao_account.profile.nickname), email, picture (kakao_account.profile.profile_image_url)
- Naver: name (response.name), email, picture (response.profile_image)
- Strategy: 제공자별로 정보 정규화 (모든 제공자에서 name, email, picture 추출)

**3. 로그아웃 전략**
- 전체 로그아웃: 모든 제공자 토큰 삭제 + 세션 종료
- 제공자별 로그아웃: 특정 제공자만 제거 (다른 제공자는 유지) - Phase 3.1

**4. 모바일 최적화**
- OAuth 모달: 모바일에서 풀스크린 또는 bottom sheet 가능
- 버튼 터치 영역: 최소 44px × 44px

</decisions>

---

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Prior Phases Context
- `.planning/phases/01-google-oauth-5-7/01-CONTEXT.md` — Phase 1 OAuth 보안 결정 (httpOnly 쿠키, 토큰 갱신)
- `.planning/phases/02-4-5/02-CONTEXT.md` — Phase 2 프로필/즐겨찾기 결정 (localStorage, React Context)

### Project & Requirements
- `.planning/PROJECT.md` — 프로젝트 비전, 기술 스택
- `.planning/REQUIREMENTS.md` — Phase 3 Acceptance Criteria, F5(OAuth) 요구사항
- `.planning/ROADMAP.md` — Phase 3 목표 및 일정

### 기존 구현 (검토 필수)
- `src/contexts/auth-context.tsx` — AuthContext (Phase 1, 확장 필요)
- `src/app/api/auth/callback/route.ts` — OAuth 콜백 (Phase 1, 다중 제공자 확장)
- `src/app/(routes)/mypage/page.tsx` — MyPage (Phase 2, 로그아웃 버튼 추가)
- `src/lib/axios-instance.ts` — Axios 설정

### OAuth Documentation
- Kakao Developers: https://developers.kakao.com/docs/latest/ko/kakaologin/common
- Naver Developers: https://developers.naver.com/docs/login/overview

### Libraries & Patterns
- React Context API (Phase 1-2 패턴 유지)
- TypeScript (기존 User 타입 확장)
- httpOnly 쿠키 (보안)

</canonical_refs>

---

<specifics>
## Specific Ideas

### OAuth 모달 컴포넌트 구조
```typescript
// src/components/auth/oauth-provider-selector.tsx
interface OAuthProviderSelectorProps {
  onSelect: (provider: 'google' | 'kakao' | 'naver') => void;
  isLoading?: boolean;
}

export function OAuthProviderSelector({ onSelect }: OAuthProviderSelectorProps) {
  return (
    <Dialog>
      <h2>로그인</h2>
      <button onClick={() => onSelect('google')}>Google로 로그인</button>
      <button onClick={() => onSelect('kakao')}>Kakao로 로그인</button>
      <button onClick={() => onSelect('naver')}>Naver로 로그인</button>
    </Dialog>
  );
}
```

### 계정 연동 팝업
```typescript
// src/components/auth/account-merge-dialog.tsx
interface AccountMergeDialogProps {
  existingProvider: string; // "google"
  newProvider: string; // "kakao"
  email: string;
  onMerge: () => void;
  onSeparate: () => void;
  onCancel: () => void;
}
```

### API Endpoints (Backend)
```
POST /api/auth/callback/:provider
  - Google, Kakao, Naver 모두 동일 엔드포인트 사용
  - 제공자별 토큰 처리
  - 계정 연동 검사

POST /api/auth/logout
  - 특정 제공자 또는 전체 로그아웃

GET /api/auth/providers
  - 현재 사용자의 연동된 제공자 목록
```

</specifics>

---

<deferred>
## Deferred Ideas

- **계정 분리 UI** → Phase 3.1 (마이페이지 "연동된 계정" 섹션)
- **제공자별 로그아웃** → Phase 3.1 (특정 제공자만 로그아웃)
- **소셜 미디어 프로필 자동 가져오기** → v1.1 (추가 데이터 활용)
- **2FA (Two-Factor Authentication)** → v1.1+ (보안 강화)
- **OAuth 토큰 자동 갱신 UI** → Phase 3.1 (사용자 알림)
- **계정 삭제** → v1.1 (법률 검토 필요)
- **프로바이더 연동 해제** → Phase 3.1

</deferred>

---

**Phase:** 03-3-4
**Context gathered:** 2026-03-25 (User discussion)
**Next step:** `/gsd:plan-phase 3` — 상세 계획 수립 및 task 분해
