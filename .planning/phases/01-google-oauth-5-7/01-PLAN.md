---
phase: 01-google-oauth
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/api/auth/google/callback/route.ts
  - src/app/api/auth/user/route.ts
  - src/app/api/auth/refresh/route.ts
  - src/app/api/auth/logout/route.ts
  - src/lib/axios-instance.ts
  - src/contexts/auth-context.tsx
  - src/types/index.ts
  - src/components/auth/oauth-button.tsx
  - src/components/navbar.tsx
  - .env.local.example
autonomous: true
requirements:
  - F5-auth-google-oauth
  - F6-user-profile-mypage
  - NF2-security-csrf-tokens
must_haves:
  truths:
    - "사용자가 Google 로그인 버튼 클릭 후 Google 계정으로 인증 가능"
    - "인증 성공 후 httpOnly 쿠키에 토큰 저장됨"
    - "사용자 정보(이름, 이메일, 사진)가 AuthContext에 로드됨"
    - "로그인 상태가 새로고침 후에도 유지됨 (/api/auth/user 호출)"
    - "토큰 만료 시 자동으로 갱신됨 (axios interceptor)"
    - "CSRF 공격이 state parameter로 방어됨"
    - "로그아웃 시 모든 쿠키 삭제되고 메인 페이지로 이동"
  artifacts:
    - path: "src/app/api/auth/google/callback/route.ts"
      provides: "Google OAuth 콜백 처리 및 httpOnly 쿠키 설정"
      min_lines: 80
    - path: "src/app/api/auth/user/route.ts"
      provides: "현재 로그인된 사용자 정보 조회"
      min_lines: 30
    - path: "src/app/api/auth/refresh/route.ts"
      provides: "Access Token 갱신 로직"
      min_lines: 40
    - path: "src/app/api/auth/logout/route.ts"
      provides: "쿠키 삭제 및 로그아웃"
      min_lines: 20
    - path: "src/lib/axios-instance.ts"
      provides: "httpOnly 쿠키 자동 포함 + 401 응답 처리"
      min_lines: 60
    - path: "src/contexts/auth-context.tsx"
      provides: "localStorage → /api/auth/user 마이그레이션"
      min_lines: 100
  key_links:
    - from: "oauth-button.tsx"
      to: "/api/auth/google/callback"
      via: "Google 로그인 후 콜백 라우트 호출"
      pattern: "redirect_uri.*callback"
    - from: "/api/auth/google/callback"
      to: "httpOnly cookie"
      via: "토큰 저장 (액세스 + 리프레시)"
      pattern: "cookies.set.*httpOnly"
    - from: "auth-context.tsx (useEffect)"
      to: "/api/auth/user"
      via: "세션 복구 (axios 호출)"
      pattern: "instance.get.*auth/user"
    - from: "axios-instance.ts"
      to: "/api/auth/refresh"
      via: "401 에러 시 자동 갱신"
      pattern: "401.*refresh"

---

# Phase 1: Google OAuth 인증 시스템 - 상세 계획

## Phase Goal

**구현:** Google OAuth 2.0 로그인 완벽히 작동하는 상태

**Success Criteria:**
- [ ] 사용자가 Navbar의 "로그인" 버튼으로 Google 로그인 가능
- [ ] 인증 후 httpOnly 쿠키에 토큰 저장
- [ ] 페이지 새로고침 후 로그인 상태 유지
- [ ] 토큰 만료 시 자동 갱신
- [ ] CSRF 공격 방어 (state parameter)
- [ ] 에러 발생 시 명확한 메시지 표시
- [ ] 로그아웃 기능 작동

**예상 소요 시간:** 5-7일 (병렬 작업 고려하면 3-4일)

---

## Implementation Tasks

### Task 1: Google OAuth 콜백 라우트 구현 (httpOnly 쿠키)

**목표:** Google에서 인증 코드를 받아 토큰 교환 후 httpOnly 쿠키에 저장

**예상 시간:** 2시간

**의존성:** 없음

**파일:**
- `src/app/api/auth/google/callback/route.ts` (신규 작성)

**Step-by-step:**

1. Google OAuth 코드 교환 로직 구현
   - `code` & `state` 파라미터 추출
   - state 검증 (CSRF 보호) ← oauth-button.tsx에서 설정한 state와 비교
   - Google token endpoint로 code 교환

2. httpOnly 쿠키 설정
   - `access_token`: 24시간 유효
   - `refresh_token`: 30일 유효 (선택사항, Google에서 제공 시)
   - 옵션: `httpOnly: true`, `secure: true`, `sameSite: 'lax'`, `path: '/'`

3. 사용자 정보 fetch
   - Google userinfo endpoint 호출 (`id`, `email`, `name`, `picture`)
   - 응답을 URL 쿼리로 `/mypage`로 리다이렉트 (임시 - Task 3에서 제거)

**Code Reference (from 01-RESEARCH.md):**
```typescript
// Exchange code for token
const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({
    code, client_id, client_secret, redirect_uri,
    grant_type: 'authorization_code'
  })
});

const tokens = await tokenResponse.json();

// Set httpOnly cookie
const response = NextResponse.redirect(new URL('/mypage', request.url));
response.cookies.set('access_token', tokens.access_token, {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  maxAge: 24 * 60 * 60
});
```

**Acceptance Criteria:**
- [ ] POST `/api/auth/google/callback?code=...&state=...` 응답 200
- [ ] httpOnly 쿠키에 `access_token` & `refresh_token` 저장
- [ ] state 불일치 시 에러 페이지로 리다이렉트
- [ ] 사용자 정보를 응답 헤더 또는 URL에 포함

**Verify:**
```bash
# Manual test: Google 로그인 후 callback 라우트 호출됨
# 브라우저 DevTools → Application → Cookies
# access_token, refresh_token이 httpOnly=true로 저장되었는지 확인
```

---

### Task 2: 인증 API 라우트 구현 (/api/auth/user, /refresh, /logout)

**목표:** 클라이언트가 세션 확인, 토큰 갱신, 로그아웃 할 수 있는 엔드포인트 제공

**예상 시간:** 1.5시간

**의존성:** Task 1 (콜백 라우트 완료)

**파일:**
- `src/app/api/auth/user/route.ts` (신규)
- `src/app/api/auth/refresh/route.ts` (신규)
- `src/app/api/auth/logout/route.ts` (신규)

**Step-by-step:**

1. **GET /api/auth/user** - 현재 사용자 정보 조회
   - Request: httpOnly 쿠키에서 `access_token` 읽음 (자동)
   - Validation: 토큰 유효성 확인
   - Response: `{ user: { id, email, name, picture, tokenExpiry } }`
   - 실패: 401 응답

2. **POST /api/auth/refresh** - Access Token 갱신
   - Request: httpOnly 쿠키에서 `refresh_token` 읽음
   - Logic: Google token endpoint에 `refresh_token` 전송
   - Response: 새 `access_token`을 httpOnly 쿠키에 설정
   - 실패: 401 응답 → 클라이언트는 로그인 페이지로 이동

3. **POST /api/auth/logout** - 로그아웃
   - Request: 없음
   - Logic: `access_token`, `refresh_token` 쿠키 삭제
   - Response: 200 OK
   - 클라이언트 처리: AuthContext 상태 초기화 → 메인 페이지로 이동

**Code Reference:**
```typescript
// GET /api/auth/user
export async function GET(request: NextRequest) {
  const token = request.cookies.get('access_token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Validate token with Google
  const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${token}` }
  });
  const user = await userResponse.json();
  return NextResponse.json({ user });
}

// POST /api/auth/logout
export async function POST(request: NextRequest) {
  const response = NextResponse.json({ success: true });
  response.cookies.delete('access_token');
  response.cookies.delete('refresh_token');
  return response;
}
```

**Acceptance Criteria:**
- [ ] GET /api/auth/user → 200 + user 객체 반환
- [ ] POST /api/auth/refresh → 200 + 새 토큰 쿠키 설정
- [ ] POST /api/auth/logout → 200 + 쿠키 삭제
- [ ] 유효하지 않은 토큰 → 401 응답

**Verify:**
```bash
# Manual test
curl -b "access_token=..." http://localhost:3000/api/auth/user
# → { "user": { "id": "...", "email": "..." } }

curl -X POST http://localhost:3000/api/auth/logout
# → 200, 쿠키 삭제 확인
```

---

### Task 3: Axios 인스턴스 & 토큰 갱신 로직

**목표:** axios 요청 자동으로 httpOnly 쿠키 포함 + 401 에러 시 자동 갱신

**예상 시간:** 1.5시간

**의존성:** Task 2 (/api/auth/refresh 완료)

**파일:**
- `src/lib/axios-instance.ts` (신규)

**Step-by-step:**

1. Axios 인스턴스 생성
   - `withCredentials: true` 설정 (httpOnly 쿠키 자동 포함)
   - `baseURL: '/'`

2. Response interceptor 구현
   - 401 응답 감지 → `/api/auth/refresh` POST 호출
   - 갱신 성공 → 원래 요청 재시도
   - 갱신 실패 → AuthContext로 로그아웃 신호 전송
   - 동시 요청 중 갱신 중복 방지 (failedQueue 사용)

3. 에러 처리
   - 네트워크 에러: 사용자 정의 에러 객체 반환
   - 401: 로그아웃
   - 기타 4xx/5xx: 에러 메시지 그대로 통과

**Code Reference:**
```typescript
import axios from 'axios';

const instance = axios.create({
  baseURL: '/',
  withCredentials: true
});

let isRefreshing = false;
let failedQueue: any[] = [];

instance.interceptors.response.use(
  response => response,
  async error => {
    const { response } = error;
    const originalRequest = error.config;

    if (response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        });
      }

      isRefreshing = true;
      originalRequest._retry = true;

      try {
        await instance.post('/api/auth/refresh');
        failedQueue.forEach(prom => prom.resolve(null));
        failedQueue = [];
        return instance(originalRequest);
      } catch (err) {
        failedQueue.forEach(prom => prom.reject(err));
        failedQueue = [];
        window.location.href = '/?error=session_expired';
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default instance;
```

**Acceptance Criteria:**
- [ ] axios 요청이 httpOnly 쿠키 자동 포함
- [ ] 401 응답 시 /api/auth/refresh 자동 호출
- [ ] 갱신 성공 후 원래 요청 재시도
- [ ] 갱신 실패 시 로그아웃 페이지로 이동

**Verify:**
```bash
# Manual test
# 1. 로그인 후 access_token 쿠키 확인
# 2. DevTools Network → /api/auth/refresh 호출 확인 (401 시뮬레이션)
# 3. 토큰 갱신 후 원래 요청 재시도 확인
```

---

### Task 4: AuthContext 리팩토링 (localStorage → /api/auth/user)

**목표:** localStorage 대신 `/api/auth/user`를 호출하여 세션 복구

**예상 시간:** 1.5시간

**의존성:** Task 2 (/api/auth/user 완료), Task 3 (axios 인스턴스)

**파일:**
- `src/contexts/auth-context.tsx` (수정)

**Step-by-step:**

1. useEffect 리팩토링
   - 마운트 시 `/api/auth/user` 호출 (axios 사용)
   - 성공: user 상태 설정, isLoading false
   - 실패 (401): user = null, isLoading false
   - 타임아웃 (3초 이상): 미로그인으로 간주, isLoading false

2. login 함수 수정
   - localStorage 제거 (이제 httpOnly 쿠키가 저장)
   - OAuth 콜백에서 /api/auth/user 호출하여 사용자 정보 로드

3. logout 함수 수정
   - `/api/auth/logout` POST 호출 (axios)
   - 성공: user = null, localStorage도 제거

4. 타입 정의 확인
   - `User` 타입에 `tokenExpiry` 포함

**Code Reference:**
```typescript
'use client';

import React, { createContext, useState, useEffect, useCallback } from 'react';
import type { User, AuthContextType } from '@/types';
import instance from '@/lib/axios-instance';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await Promise.race([
          instance.get<{ user: User }>('/api/auth/user'),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Timeout')), 3000)
          )
        ]);
        setUser(response.data.user);
      } catch (error) {
        console.log('[AUTH] Session restore failed:', error);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  const login = useCallback((newUser: User) => {
    setUser(newUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await instance.post('/api/auth/logout');
    } catch (error) {
      console.warn('Logout error:', error);
    } finally {
      setUser(null);
      setIsLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export { AuthContext };
```

**Acceptance Criteria:**
- [ ] 마운트 시 `/api/auth/user` 호출
- [ ] 로그인 상태가 쿠키에서 복구됨
- [ ] 새로고침 후에도 상태 유지
- [ ] 로그아웃 시 `/api/auth/logout` 호출 + user 초기화
- [ ] localStorage 의존성 제거

**Verify:**
```bash
# Manual test
# 1. 로그인 → 새로고침 → 상태 유지 확인
# 2. DevTools → Network → /api/auth/user 호출 확인
# 3. 로그아웃 → /api/auth/logout 호출 + user 상태 null
```

---

### Task 5: OAuthButton 최종 조정 (콜백 URL 확인)

**목표:** OAuthButton이 정확한 콜백 URL로 리다이렉트하도록 확인

**예상 시간:** 30분

**의존성:** Task 1 (콜백 라우트 존재)

**파일:**
- `src/components/auth/oauth-button.tsx` (검토 및 소수 수정)

**Step-by-step:**

1. 콜백 URL 검증
   - `buildClientAuthorizationUrl`에서 `/api/auth/google/callback` 확인
   - 환경 변수 `NEXT_PUBLIC_GOOGLE_CLIENT_ID` 확인

2. state/nonce 생성
   - `generateState()` 호출 → sessionStorage 저장
   - oauth_state 쿠키 설정 (콜백 라우트에서 검증)

3. 에러 처리 추가
   - 로그인 중 에러 발생 시 setIsLoading(false) + 에러 메시지

**Code Reference:**
현재 코드 이미 기본 구조 존재. 소수 수정:
- state/nonce 쿠키 설정 확인
- 에러 로깅 추가

**Acceptance Criteria:**
- [ ] Google 버튼 클릭 시 올바른 URL로 리다이렉트
- [ ] state parameter 포함
- [ ] 콜백 라우트 호출됨

**Verify:**
```bash
# Manual test
# 1. 로그인 버튼 클릭
# 2. Google 로그인 페이지로 리다이렉트 확인
# 3. 권한 승인 후 콜백 라우트 호출 확인
```

---

### Task 6: Navbar 로그인 UI 통합

**목표:** Navbar에 로그인/프로필 상태별 UI 표시

**예상 시간:** 1시간

**의존성:** Task 4 (AuthContext 완료)

**파일:**
- `src/components/navbar.tsx` (수정)

**Step-by-step:**

1. useAuth 훅 추가
   - `const { user, isLoading, isAuthenticated } = useAuth();`

2. 조건부 렌더링
   - **로딩 중:** 스피너 표시
   - **미로그인:** "로그인" 버튼 → onClick={() => setLoginModalOpen(true)}
   - **로그인됨:** 프로필 사진 + 사용자명 표시 → 클릭 시 ProfileCard 표시

3. LoginModal 통합
   - 상태 관리: `useState('loginModalOpen')`
   - Navbar에서 LoginModal 렌더링 (조건: isOpen && !isAuthenticated)

4. ProfileCard 통합
   - 사용자명 클릭 시 ProfileCard 표시 (드롭다운 또는 모달)
   - "로그아웃" 버튼: logout() 호출 → 메인 페이지로 이동

**Code Sketch:**
```typescript
'use client';

import { useAuth } from '@/hooks/useAuth';
import LoginModal from './auth/login-modal';
import ProfileCard from './auth/profile-card';
import { useState } from 'react';

export default function Navbar() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [profileCardOpen, setProfileCardOpen] = useState(false);

  return (
    <nav>
      <div className="flex items-center justify-between">
        {/* Logo */}
        <div>Today Baseball</div>

        {/* Auth UI */}
        <div>
          {isLoading && <div>Loading...</div>}
          {!isLoading && !isAuthenticated && (
            <button onClick={() => setLoginModalOpen(true)}>로그인</button>
          )}
          {!isLoading && isAuthenticated && user && (
            <div onClick={() => setProfileCardOpen(!profileCardOpen)}>
              <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full" />
              <span>{user.name}</span>
            </div>
          )}
        </div>
      </div>

      {loginModalOpen && <LoginModal isOpen={true} />}
      {profileCardOpen && <ProfileCard onLogout={() => setProfileCardOpen(false)} />}
    </nav>
  );
}
```

**Acceptance Criteria:**
- [ ] 미로그인 상태: "로그인" 버튼 표시
- [ ] 로그인 상태: 프로필 사진 + 이름 표시
- [ ] 로딩 중: 스피너 표시
- [ ] 프로필 클릭 시 ProfileCard 표시
- [ ] 로그아웃 버튼 클릭 → 로그아웃 완료

**Verify:**
```bash
# Manual test
# 1. 페이지 로드 → "로그인" 버튼 표시
# 2. 로그인 → 프로필 사진 표시
# 3. 프로필 클릭 → ProfileCard 표시
# 4. 로그아웃 → "로그인" 버튼으로 복구
```

---

### Task 7: 환경 변수 설정 & .env.local.example 업데이트

**목표:** 필요한 환경 변수 명시 및 가이드 제공

**예상 시간:** 30분

**의존성:** 없음 (병렬 처리 가능)

**파일:**
- `.env.local.example` (수정)

**Step-by-step:**

1. Google OAuth 환경 변수 추가
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (public, front-end)
   - `GOOGLE_CLIENT_SECRET` (private, back-end)
   - `GOOGLE_REDIRECT_URI` (선택, 기본값: http://localhost:3000/api/auth/google/callback)

2. 주석 추가
   - 각 변수의 용도 설명
   - Google Cloud Console에서 값 가져오는 방법

3. 예시 값 추가 (더미)
   ```
   # Google OAuth
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxxxxxxxxxxx-xxxxxxxxxxxxxxxxxxxxxxxx.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx
   ```

**Acceptance Criteria:**
- [ ] 모든 필수 환경 변수 명시
- [ ] 설명 및 가이드 포함
- [ ] 개발자가 쉽게 설정 가능

**Verify:**
```bash
# Verify file exists
cat .env.local.example | grep -i google
```

---

### Task 8: 통합 테스트 & 에러 처리 검증

**목표:** 전체 OAuth 흐름이 작동하고 에러 시나리오 처리 확인

**예상 시간:** 2시간

**의존성:** Task 1-7 모두 완료

**파일:**
- 기존 파일 검증 (신규 파일 없음)

**Step-by-step:**

1. **Happy Path 테스트**
   - [ ] Google 로그인 시작 → 권한 승인 → 콜백 → 토큰 저장 → 마이페이지 표시
   - [ ] 새로고침 → 로그인 상태 유지 (/api/auth/user 호출)
   - [ ] 로그아웃 → 상태 초기화

2. **에러 시나리오**
   - [ ] CSRF 공격 (state 불일치) → 에러 페이지
   - [ ] 네트워크 에러 (oAuth 공급자 응답 없음) → 사용자 알림
   - [ ] 토큰 만료 → 자동 갱신 후 계속 작동
   - [ ] 갱신 실패 (Refresh Token 만료) → 로그인 페이지로 이동

3. **보안 검증**
   - [ ] httpOnly 쿠키: DevTools에서 직접 읽을 수 없음 확인
   - [ ] Secure 플래그: HTTPS 환경에서 true 확인 (localhost에서는 제외)
   - [ ] SameSite=Lax: CSRF 공격 방어 확인

4. **모바일 반응형 테스트**
   - [ ] iPhone 12 시뮬레이션: LoginModal 바텀시트로 표시
   - [ ] Android Chrome: 동일하게 작동

**Acceptance Criteria:**
- [ ] Happy Path: 전체 로그인 → 로그아웃 흐름 작동
- [ ] CSRF 보호: state 검증
- [ ] 토큰 갱신: 401 → 갱신 → 재시도 성공
- [ ] httpOnly 쿠키: 보안 설정 확인
- [ ] 모바일: 반응형 UI 작동

**Verify:**
```bash
# Manual test (cannot automate fully due to Google login)
# 1. npm run dev
# 2. http://localhost:3000에 접속
# 3. "로그인" 버튼 → Google 로그인 → 콜백
# 4. DevTools → Application → Cookies → access_token 확인 (httpOnly=true)
# 5. 새로고침 → 로그인 상태 유지
# 6. "로그아웃" → 상태 초기화
```

---

## Integration Points

### 1. Google OAuth → Callback → httpOnly Cookie
```
User clicks "로그인"
  ↓
OAuthButton.handleLogin() → Google authorization URL
  ↓
Google consent screen
  ↓
User authorizes
  ↓
Google redirects to /api/auth/google/callback?code=...&state=...
  ↓
Callback route: exchange code for tokens
  ↓
Set httpOnly cookies (access_token, refresh_token)
  ↓
Redirect to /mypage
```

### 2. AuthContext → /api/auth/user → Restore Session
```
App mounts
  ↓
AuthProvider.useEffect()
  ↓
axios.get('/api/auth/user')
  ↓
API reads httpOnly cookies
  ↓
Validates token with Google
  ↓
Returns user object
  ↓
AuthContext.setUser(user)
  ↓
Components re-render with user data
```

### 3. Axios Interceptor → Token Refresh
```
Any API request
  ↓
axios sends request with httpOnly cookies
  ↓
401 response (token expired)
  ↓
Response interceptor catches 401
  ↓
axios.post('/api/auth/refresh')
  ↓
API generates new access_token
  ↓
Set new httpOnly cookie
  ↓
Original request retried with new token
  ↓
Success response
```

### 4. Navbar → LoginModal → OAuthButton → Callback
```
Navbar renders
  ↓
useAuth() → isAuthenticated = false
  ↓
Show "로그인" button
  ↓
Click → setLoginModalOpen(true)
  ↓
LoginModal renders
  ↓
OAuthButton provider="google"
  ↓
User clicks Google button
  ↓
OAuthButton.handleLogin() + generateState()
  ↓
[See Integration Point 1]
```

---

## Testing Strategy

### Unit Tests (Not in Phase 1 scope, but reference)

Would test:
- `generateState()` → random 64-char hex string
- `validateState(state, storedState)` → boolean
- AuthContext `login()`, `logout()`, `checkTokenExpiry()`

### Integration Tests

**Manual testing (Phase 1):**
1. Google 로그인 전체 흐름
2. 세션 복구 (새로고침)
3. 토큰 갱신 (401 시뮬레이션)
4. 로그아웃

**Automated testing (Phase 2+):**
- Playwright E2E tests for login flow
- Jest + MSW for API mocking

### Security Checklist

- [ ] state parameter 검증 (CSRF)
- [ ] httpOnly 쿠키 설정 (XSS)
- [ ] Secure 플래그 (HTTPS)
- [ ] SameSite=Lax (CSRF)
- [ ] client_secret 환경 변수 (not exposed)
- [ ] Refresh token 자동 갱신 (UX + security)

---

## Success Criteria Mapping

| Requirement | Task | Acceptance Criteria |
|-------------|------|-------------------|
| F5-auth-google-oauth | 1, 5, 6 | Google 로그인 버튼 작동 |
| F5-token-storage | 1, 2 | httpOnly 쿠키 저장 |
| F5-token-management | 2, 3 | 토큰 갱신 자동 처리 |
| F5-csrf-protection | 1, 5 | state parameter 검증 |
| F6-user-profile-mypage | 4, 6 | 사용자 정보 표시 |
| NF2-security-csrf-tokens | 1, 5 | CSRF 공격 방어 |
| NF2-security-token-httponly | 1, 2 | XSS 공격 방어 |

---

## Estimated Timeline

| Task | Duration | Dependencies | Start | End |
|------|----------|--------------|-------|-----|
| 1. Callback 라우트 | 2h | None | Day 1 | Day 1 |
| 2. Auth API routes | 1.5h | Task 1 | Day 1 | Day 1 |
| 3. Axios 인스턴스 | 1.5h | Task 2 | Day 1 | Day 1 |
| 4. AuthContext | 1.5h | Task 2, 3 | Day 1-2 | Day 2 |
| 5. OAuthButton | 0.5h | Task 1 | Day 2 | Day 2 |
| 6. Navbar UI | 1h | Task 4 | Day 2 | Day 2 |
| 7. .env 설정 | 0.5h | None | Day 2 | Day 2 |
| 8. 통합 테스트 | 2h | All | Day 2-3 | Day 3 |
| **Total** | **10h** | | | |

**Parallel execution (3-4일):**
- Day 1: Tasks 1, 2, 3 (병렬)
- Day 2: Tasks 4, 5, 6, 7 (병렬)
- Day 3: Task 8 (통합 테스트)

---

## Risk & Mitigation

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Google API 할당량 | High | 조기 테스트, 필요 시 할당량 증설 신청 |
| CORS 이슈 | Low | 같은 도메인(localhost:3000) 사용 |
| 토큰 만료 처리 실패 | High | axios interceptor 철저 테스트 |
| 보안 취약점 (httpOnly) | High | 보안 체크리스트 검증 |
| 모바일 반응형 | Medium | 실제 기기에서 테스트 |

---

## Output

Phase 1 완료 후 생성 파일:
- `.planning/phases/01-google-oauth-5-7/01-SUMMARY.md` — 구현 결과 요약

---

**Phase:** 01-google-oauth
**Plan:** 01
**Status:** Ready for execution
**Created:** 2025-03-25
