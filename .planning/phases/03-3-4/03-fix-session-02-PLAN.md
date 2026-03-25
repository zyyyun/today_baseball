---
phase: 03-fix-session-validation
plan: 02
type: execute
wave: 1
depends_on: []
files_modified: [src/app/api/auth/[provider]/callback/route.ts]
autonomous: true
requirements: [AUTH-01]

must_haves:
  truths:
    - "OAuth 콜백에서 user_data 쿠키 TTL을 적절한 값으로 설정"
    - "초기 로딩에 필요한 최소 시간(~5분)으로 TTL 설정 또는 제거"
  artifacts:
    - path: "src/app/api/auth/[provider]/callback/route.ts"
      provides: "OAuth 콜백 및 쿠키 설정 로직"
      exports: ["GET handler"]
  key_links:
    - from: "/api/auth/[provider]/callback"
      to: "user_data cookie"
      via: "response.cookies.set()"
      pattern: "maxAge: 60"
---

<objective>
OAuth 콜백에서 `user_data` 쿠키 설정 로직 검토 및 개선

Purpose: 임시 쿠키 TTL 최적화 또는 hydration 메커니즘 개선
Output: 개선된 콜백 라우트
</objective>

<execution_context>
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/workflows/execute-plan.md
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md

# Current OAuth callback implementation
@src/app/api/auth/[provider]/callback/route.ts

# User type definition
@src/types/index.ts

# Related: User data cookie setting (line 114-129)
# Issue: maxAge: 60 (1분) - 너무 짧음
</context>

<tasks>

<task type="auto">
  <name>Task 1: user_data 쿠키 TTL 조정 또는 하이드레이션 메커니즘 개선</name>
  <files>src/app/api/auth/[provider]/callback/route.ts</files>
  <action>
현재 콜백 라우트의 user_data 쿠키 설정 문제점:
- maxAge: 60 (1분) - 너무 짧음
- 콜백 리다이렉트 후 페이지 로딩 중에 쿠키가 만료될 수 있음

개선 방안 선택:

옵션 A) TTL 연장 (권장):
- user_data maxAge를 300초(5분)로 증가
- 초기 페이지 로딩 시간 여유 제공
- 이후 /api/auth/user에서 access_token으로 검증

옵션 B) 하이드레이션 메커니즘 제거:
- user_data 쿠키를 아예 제거
- 클라이언트가 /api/auth/user 호출해서 정보 로드
- 초기 로딩 지연 가능하지만 아키텍처 간결

현재 상황:
- Plan 01 (세션 검증 수정)에서 access_token만으로도 동작하도록 변경됨
- 따라서 user_data는 **최적화 목적**

구현 선택: 옵션 A (TTL 연장)
- 이유: 최소한의 변경, 초기 로딩 성능 유지
- 변경: line 128 "maxAge: 60" → "maxAge: 300" (5분)
- 추가 보안: httpOnly: false (public, 민감한 정보 제거됨)

변경 사항:
- src/app/api/auth/[provider]/callback/route.ts line 128
- maxAge: 60 → maxAge: 300
- 주석 추가: "5분: 초기 페이지 로딩 + hydration 용도"

이유:
- 로그인 후 페이지 로드 타이밍 고려 (보통 1-3초)
- 사용자 정보 새로고침 허용 시간 (5분)
- access_token 기반 세션 검증이므로 보안 영향 없음
  </action>
  <verify>
    <automated>grep -n "maxAge: [0-9]*" src/app/api/auth/[provider]/callback/route.ts | grep user_data -A2 -B2</automated>
    <manual>로컬 개발:
1. Google 로그인 → 콜백 라우트 실행
2. 쿠키 확인 (DevTools → Application → Cookies)
3. user_data 쿠키의 Expires/Max-Age 값이 300초(5분)임 확인
    </manual>
  </verify>
  <done>
user_data 쿠키의 maxAge가 300초(5분)로 설정됨
초기 로딩 중 쿠키 만료 위험 감소
access_token 기반 검증과의 조화
  </done>
</task>

</tasks>

<verification>
Phase 02 검증:

1. **쿠키 설정 확인:**
   - 로컬 DevTools에서 user_data 쿠키 확인
   - Max-Age 또는 Expires 값이 300초(또는 5분)인지 확인

2. **타이밍 검증:**
   - 로그인 직후 (0초) → user_data 쿠키 존재
   - 3분 후 → user_data 쿠키 존재
   - 6분 후 → user_data 쿠키 만료 (정상)
   - (이 검증은 시간이 필요하므로 필요시 스킵 가능)

3. **빌드 검증:**
   - TypeScript 컴파일 성공 (npx tsc --noEmit)
   - Next.js 빌드 성공 (npm run build)
</verification>

<success_criteria>
- user_data 쿠키의 TTL이 300초(5분)로 설정됨
- OAuth 콜백 라우트의 다른 기능에 영향 없음
- 콜백 리다이렉트 후 초기 페이지 로딩 중 쿠키 만료 위험 감소
</success_criteria>

<output>
After completion, create `.planning/phases/03-3-4/03-fix-session-02-SUMMARY.md`
</output>
