# Phase 1: Google OAuth 인증 시스템 - Context

**Gathered:** 2025-03-25
**Status:** Ready for planning
**Source:** User discussion & requirements analysis

---

<domain>
## Phase Boundary

**What this phase delivers:**
- Google OAuth 2.0 로그인 완벽 구현
- AuthContext를 통한 전역 인증 상태 관리
- Navbar 우측 상단에 로그인/프로필 UI 통합
- 보안 기반 세션 관리 (httpOnly 쿠키)
- 토큰 자동 갱신 및 재인증 로직

**What this phase does NOT include:**
- 앱 자체 회원가입/이메일 로그인 → Phase 2
- Kakao/Naver OAuth → Phase 3
- 데이터베이스 연동 → Phase 2 이상
- 푸시 알림 → v1.1

</domain>

---

<decisions>
## Implementation Decisions (Locked)

### 보안: 토큰 저장소
**Decision:** httpOnly 쿠키 저장
**Why:** XSS 공격으로부터 토큰 보호. localStorage는 JavaScript로 접근 가능한 보안 취약점.
**Implementation:**
- Google OAuth 콜백에서 httpOnly 쿠키로 토큰 설정 (SameSite=Lax)
- 클라이언트는 쿠키 직접 읽기 불가 → `/api/auth/user` 엔드포인트로 사용자 정보 확인
- AuthContext: localStorage 대신 server call로 세션 복구

### 토큰 수명 & 갱신
**Decision:** Access Token 24시간 + Refresh Token 자동 갱신
**Why:**
- 장시간 세션 유지 (사용자 편의)
- Refresh Token으로 조용히 갱신 (사용자 인터럽션 없음)
**Implementation:**
- Google OAuth 갱신 토큰(refresh token) 저장 (httpOnly 쿠키)
- 백엔드 엔드포인트: `/api/auth/refresh` 토큰 갱신 (axios interceptor로 자동 호출)
- 24시간 만료 → 재인증 필요

### UI: 로그인 위치
**Decision:** Navbar 우측 상단에 로그인/프로필 UI
**Why:** 메인 화면 모든 페이지에서 접근 가능, 스탠다드한 배치
**Components:**
- **미로그인:** "로그인" 버튼 → LoginModal 열기
- **로그인됨:** 프로필 사진 + 사용자명 표시 → 클릭 시 ProfileCard(마이페이지/로그아웃 선택)
- **로딩 중:** 스피너 표시

### 에러 처리
**Decision:** Toast notification (하단 우측) + 명확한 에러 메시지
**Why:** 짧은 에러(네트워크, 인증 실패)는 토스트로 충분. 심각한 에러만 모달.
**Implementation:**
- 네트워크 에러: "인터넷 연결을 확인하세요" (재시도 버튼)
- 인증 실패: "Google 로그인 실패. 다시 시도하세요"
- 토큰 만료: "세션이 만료되었습니다. 다시 로그인하세요" (LoginModal 자동 열기)

### CSRF 보호
**Decision:** OAuth state parameter + nonce (OpenID Connect)
**Why:** CSRF 공격 방어, state parameter 재사용 방지
**Implementation:**
- OAuthButton에서 state/nonce 생성 (암호화 난수)
- sessionStorage에 저장 (클라이언트 참조)
- 콜백 라우트에서 검증 (state 일치 확인)

### Scope 분리: 앱 가입은 Phase 2
**Decision:** Phase 1은 Google OAuth만. 이메일/비밀번호 가입은 Phase 2에서.
**Why:** Phase 1 범위 명확화, 빠른 구현 & 배포. OAuth의 안정성 확인 후 진행.
**Implementation:**
- Phase 1 LoginModal: Google 버튼만 표시
- Phase 2: "또는 이메일로 가입" 옵션 추가

### 프로필 데이터
**Decision:** Google OAuth에서 제공하는 정보 사용 (이름, 이메일, 프로필사진)
**Why:** 별도 프로필 입력 폼 불필요, 빠른 로그인 완성
**Fields:**
- `id` (Google UID)
- `email` (이메일)
- `name` (표시 이름)
- `picture` (프로필 이미지 URL)
- `tokenExpiry` (토큰 만료 시간)

### Claude's Discretion

**1. 로그인 실패 재시도 로직**
- 네트워크 에러 시 자동 재시도 vs 수동 재시도 버튼 → 수동 재시도 권장 (UX)

**2. 세션 복구 시 로딩 화면**
- 앱 로드 시 `/api/auth/user` 호출 → AuthContext `isLoading` 표시
- 시간초과 처리 (3초 이상 로딩되지 않으면 미로그인 상태로 진행)

**3. 모바일 반응형 LoginModal**
- 데스크톱: 모달 중앙 표시
- 모바일: 전체 화면 또는 바텀시트 → 바텀시트 권장 (Better UX)

**4. 로그아웃 후 리다이렉트**
- `/api/auth/logout` 호출 → 쿠키 삭제 → 메인 페이지로 이동

</decisions>

---

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Requirements & Roadmap
- `.planning/REQUIREMENTS.md` — Phase 1 Acceptance Criteria
- `.planning/ROADMAP.md` — Phase 1 목표 및 산출물
- `.planning/PROJECT.md` — 프로젝트 비전 및 기술 스택

### 현재 구현된 코드 (검토 필수)
- `src/contexts/auth-context.tsx` — AuthContext 기본 구조 (localStorage → httpOnly로 수정 필요)
- `src/components/auth/oauth-button.tsx` — OAuth 버튼, CSRF 보호 (상태 선택사항)
- `src/components/auth/login-modal.tsx` — LoginModal UI 구조
- `src/components/auth/profile-card.tsx` — ProfileCard (마이페이지 미리보기)
- `src/components/navbar.tsx` — Navbar (로그인 UI 통합 위치)

### OAuth 관련 문서 (필독)
- Google OAuth 2.0 공식 문서: https://developers.google.com/identity/protocols/oauth2
- PKCE 및 Refresh Token: https://developer.okta.com/blog/2018/04/10/oauth-authorization-code-grant-type

### 환경 변수
- `.env.local.example` — 필요한 환경 변수 템플릿
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — Google OAuth Client ID

</canonical_refs>

---

<specifics>
## Specific Ideas & References

### Google OAuth 구성 파일
- 예상 경로: `src/config/oauth-config.ts`
- 포함 내용: provider별 설정, scopes, endpoints

### AuthContext useAuth 훅
- 향후 사용: `const { user, isLoading, isAuthenticated, login, logout } = useAuth();`

### 토큰 갱신 로직
- Axios interceptor 또는 fetch wrapper에서 자동 갱신
- `/api/auth/refresh` 엔드포인트 (백엔드에서 구현)

### Navbar 통합
- 로그인 상태에 따라 조건부 렌더링
- 모바일에서 hamburger menu 고려

</specifics>

---

<deferred>
## Deferred Ideas

- **다중 OAuth 제공자 (Kakao, Naver)** → Phase 3
- **이메일/비밀번호 가입** → Phase 2
- **소셜 계정 연동 (동일 이메일 병합)** → Phase 3
- **2FA (2-factor authentication)** → Phase 4 이상
- **OAuth scope 세밀 조정** → 필요 시 Phase 2에서
- **자동 로그아웃 (일정 시간 비활성)** → Phase 2 프로필 관리에서

</deferred>

---

**Phase:** 01-google-oauth
**Context gathered:** 2025-03-25
**Next step:** `/gsd:plan-phase 1` — 상세 계획 수립 및 task 분해

