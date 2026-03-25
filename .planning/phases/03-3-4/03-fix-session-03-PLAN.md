---
phase: 03-fix-session-validation
plan: 03
type: execute
wave: 2
depends_on: [03-fix-session-01, 03-fix-session-02]
files_modified: []
autonomous: false
requirements: [AUTH-01, AUTH-02]

must_haves:
  truths:
    - "Google 로그인 후 /mypage 접근 가능"
    - "60초 대기 후 페이지 새로고침 시 401 에러 없음"
    - "로그아웃 후 재로그인 시 정상 작동"
  artifacts:
    - path: "running application"
      provides: "세션 검증 통합 테스트 환경"
  key_links:
    - from: "browser AuthContext"
      to: "/api/auth/user"
      via: "useEffect on mount + button clicks"
      pattern: "fetch.*api/auth/user"
    - from: "/mypage"
      to: "logout button"
      via: "user profile section"
      pattern: "handleLogout.*POST.*logout"
---

<objective>
세션 검증 아키텍처 수정 완료 후 전체 흐름 검증

Purpose: access_token 기반 세션 검증이 실제로 작동하는지 확인
Output: 테스트 보고서 및 수정 확인
</objective>

<execution_context>
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/workflows/execute-plan.md
@/Users/yunseo/.openclaw/workspace/today_baseball/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md

# 이전 수정사항 확인용
@src/app/api/auth/user/route.ts
@src/app/api/auth/[provider]/callback/route.ts
@src/app/api/auth/logout/route.ts
</context>

<tasks>

<task type="checkpoint:human-verify" gate="blocking">
  <what-built>
세션 검증 아키텍처 수정:
- Plan 01: /api/auth/user 엔드포인트를 access_token 기반으로 재구성
- Plan 02: OAuth 콜백의 user_data 쿠키 TTL을 60초 → 300초(5분)로 조정
  </what-built>

  <how-to-verify>
**테스트 환경 준비:**
1. 터미널에서 npm run dev 실행
2. http://localhost:3000 접속
3. 브라우저 DevTools 열기 (F12)

**테스트 1: 초기 로그인 흐름**
1. Navbar에서 "로그인" 클릭
2. "Google" 버튼 클릭
3. Google OAuth 로그인 진행
4. /mypage로 리다이렉트됨 (사용자 정보 표시됨)
5. DevTools → Application → Cookies 확인:
   - access_token 존재 (httpOnly, 24시간)
   - user_data 존재 (public, 5분 TTL로 변경됨)
   - active_provider = "google"

**테스트 2: 60초 후 페이지 새로고침 (user_data 만료)**
1. /mypage에서 대기 (60초 경과, user_data 쿠키 만료)
2. 페이지 새로고침 (F5)
3. 예상 결과:
   - 페이지 정상 로드 (401 에러 없음)
   - 사용자 정보 표시됨 (access_token에서 조회)
   - 콘솔에 401 에러 없음
   - 네트워크 탭에서 /api/auth/user 응답 200 (401 아님)

**테스트 3: 로그아웃 후 재로그인**
1. /mypage의 "로그아웃" 버튼 클릭
2. Navbar에서 "로그인" 클릭
3. Google OAuth 다시 진행
4. /mypage로 리다이렉트 (정상 작동)
5. DevTools → Console 에러 없음

**테스트 4: 다른 OAuth 제공자 (Kakao/Naver)**
1. 로그아웃
2. "로그인" → "Kakao" (또는 Naver) 클릭
3. Kakao/Naver 로그인 진행
4. /mypage 도달 (정상)
5. 60초 후 새로고침 → 401 에러 없음

**콘솔 에러 확인:**
- 네트워크 탭에서 /api/auth/user 호출 목록 확인
- 모든 응답이 200 또는 정상 상태 (401 없음)
- 콘솔에 "Not authenticated" 또는 "Invalid session" 에러 없음

**예상 결과:**
- 모든 테스트가 401 에러 없이 정상 작동
- user_data 쿠키 만료 후에도 access_token으로 세션 유지
- 로그아웃 및 재로그인 정상 작동
  </how-to-verify>

  <resume-signal>
테스트 완료 후 다음 중 입력:
- "approved" 또는 "✓" : 모든 테스트 통과, 수정 완료
- "issues: [설명]" : 문제 발생 시, 상세 설명 제공
- "partial: [설명]" : 일부 기능만 작동 시
  </resume-signal>
</task>

</tasks>

<verification>
최종 검증 체크리스트:

1. **세션 검증 로직:**
   - [ ] /api/auth/user가 access_token 기반으로 동작
   - [ ] user_data 쿠키 없어도 401 에러 없음
   - [ ] access_token 없으면 401 반환

2. **쿠키 설정:**
   - [ ] user_data maxAge가 300초(5분)
   - [ ] access_token이 httpOnly (보안)
   - [ ] active_provider가 현재 제공자로 설정됨

3. **로그인 흐름:**
   - [ ] Google 로그인 작동
   - [ ] Kakao 로그인 작동
   - [ ] Naver 로그인 작동
   - [ ] /mypage 접근 가능

4. **로그아웃 흐름:**
   - [ ] 로그아웃 버튼 작동
   - [ ] 모든 쿠키 삭제 (access_token, refresh_token, user_data, oauth_state, active_provider)
   - [ ] 로그아웃 후 재로그인 가능

5. **오류 처리:**
   - [ ] 콘솔 401 에러 없음
   - [ ] TypeScript 타입 에러 없음
   - [ ] Build 성공 (npm run build)
</verification>

<success_criteria>
- access_token 기반 세션 검증이 실제로 작동함
- user_data 쿠키 만료 후에도 로그인 상태 유지
- 모든 OAuth 제공자(Google, Kakao, Naver) 정상 작동
- 로그아웃 및 재로그인 정상 작동
- 콘솔에 인증 관련 에러 없음
- 사용자 경험 개선 (401 에러 해결)
</success_criteria>

<output>
After completion, create `.planning/phases/03-3-4/03-fix-session-03-SUMMARY.md` with test results
</output>
