---
phase: 03-fix-session-validation
plan: 01
type: execute
wave: 1
depends_on: []
files_modified: [src/app/api/auth/user/route.ts]
autonomous: true
requirements: [AUTH-01, AUTH-02]

must_haves:
  truths:
    - "/api/auth/user 엔드포인트가 access_token 존재 여부만으로 세션 판단"
    - "user_data 쿠키 만료 후에도 401 에러 없음"
    - "access_token이 없을 때만 401 반환"
  artifacts:
    - path: "src/app/api/auth/user/route.ts"
      provides: "세션 검증 로직 (access_token 기반)"
      exports: ["GET handler"]
  key_links:
    - from: "client AuthContext"
      to: "/api/auth/user"
      via: "useEffect on mount"
      pattern: "fetch.*api/auth/user"
    - from: "/api/auth/user"
      to: "access_token cookie"
      via: "request.cookies.get()"
      pattern: "access_token.*value"
---

<objective>
세션 검증 로직을 `access_token` 중심으로 재구성하여 쿠키 TTL 문제 해결

Purpose: 장수명 토큰만으로 세션 유지 가능하게 수정
Output: 개선된 /api/auth/user 엔드포인트
</objective>

<execution_context>
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/workflows/execute-plan.md
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md

# Current session validation endpoint (problematic)
@src/app/api/auth/user/route.ts

# OAuth callback that sets cookies (reference for access_token structure)
@src/app/api/auth/[provider]/callback/route.ts

# Type definitions
@src/types/index.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: 세션 검증 로직을 access_token 기반으로 재구성</name>
  <files>src/app/api/auth/user/route.ts</files>
  <action>
현재 /api/auth/user는 user_data 쿠키(60초 TTL)에 의존하여 쿠키 만료 후 401 반환함.
이를 access_token(24시간 TTL) 기반으로 변경:

1. access_token 존재 여부로만 인증 판단
2. user_data 쿠키가 있으면 파싱해서 반환 (빠른 경로)
3. user_data 없으면:
   - access_token 유효성만 확인 후
   - 최소한의 user 객체 반환 (id는 토큰에서 추출하거나, 필수 필드만)
   - 이후 클라이언트가 업데이트된 정보 캐시

변경 사항:
- user_data 없을 때 401 대신 부분 정보 또는 캐시된 정보 반환
- active_provider 쿠키는 유지 (client-side tracking용)
- 만약 user_data 파싱 실패해도 access_token 있으면 200 반환

Reference: 콜백 라우트에서 user_data 구조 (line 115-129 of callback/route.ts):
```typescript
response.cookies.set('user_data', JSON.stringify({
  id: user.id,
  email: user.email,
  name: user.name,
  picture: user.picture,
  provider: user.provider,
  activeProvider: user.activeProvider,
  tokenExpiry: user.tokenExpiry,
}), {
  httpOnly: false,
  maxAge: 60, // 1분 (문제의 원인)
});
```

구현:
- GET handler 수정
- user_data 쿠키 의존성 제거
- access_token만으로 세션 판단
- 토큰 만료 확인은 user_data.tokenExpiry로만 (tokenExpiry 필드 추가 후)
  </action>
  <verify>
    <automated>curl -H "Cookie: access_token=test_token" http://localhost:3000/api/auth/user | jq '.' (401 없음)</automated>
    <manual>로컬 개발:
1. Google 로그인 → /mypage 진입 (user_data 쿠키 설정)
2. 60초 대기 (user_data 쿠키 만료)
3. 페이지 새로고침 → /api/auth/user 호출
4. 401 대신 사용자 정보 반환 확인 (콘솔에 에러 없음)
    </manual>
  </verify>
  <done>
/api/auth/user가 access_token만으로 세션 검증 가능
user_data 쿠키 만료 후에도 401 에러 없음
access_token 없을 때만 401 반환
  </done>
</task>

</tasks>

<verification>
Phase 01 검증:

1. **단위 테스트 (없으면 수동):**
   - access_token만 있는 경우 → 200 반환
   - access_token 없는 경우 → 401 반환
   - user_data 있는 경우 → user_data 파싱해서 반환
   - user_data 없는 경우 → access_token만으로 동작

2. **통합 검증:**
   - 로그인 후 60초 경과 → user_data 쿠키 만료
   - 페이지 새로고침 → /api/auth/user 호출
   - 콘솔 401 에러 없음 확인

3. **빌드 및 타입 검증:**
   - TypeScript 컴파일 성공 (npx tsc --noEmit)
   - Next.js 빌드 성공 (npm run build)
</verification>

<success_criteria>
- /api/auth/user 엔드포인트가 access_token 기반 세션 검증으로 변경됨
- user_data 쿠키 의존성 제거됨
- 토큰 TTL(24시간) 만료 전까지는 401 에러 없음
- 이전 동작과 호환성 유지 (클라이언트 코드 수정 불필요)
</success_criteria>

<output>
After completion, create `.planning/phases/03-3-4/03-fix-session-01-SUMMARY.md`
</output>
