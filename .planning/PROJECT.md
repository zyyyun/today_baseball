# Today Baseball - 야구 정보 웹앱

## What This Is

야구팬들을 위한 종합 야구 정보 플랫폼. 경기 일정 조회, 선수 기록 통계, 관련 영상(하이라이트) 찾기 등을 한 곳에서 제공하는 웹 애플리케이션입니다.

## Core Value

**야구팬들이 경기 정보, 통계, 영상을 빠르고 쉽게 찾을 수 있는 경험 제공**

## Requirements (Validated)

### Existing Features
- ✓ 경기 일정 조회 (Schedule 페이지)
- ✓ 선수 기록 및 팀 순위 (Records 페이지)
- ✓ YouTube 하이라이트 영상 검색 및 시청 (Highlights 페이지)
- ✓ 팀 선택 및 맞춤 UI (Team Selector)
- ✓ 반응형 디자인 (Tailwind CSS)

### Completed (Phase 1-3)
- ✓ 사용자 인증 시스템 (Google OAuth, httpOnly 쿠키, 토큰 자동 갱신) — Phase 1 완료
- ✓ 사용자 프로필 관리 및 마이페이지 (프로필 표시, 로그아웃) — Phase 2 완료
- ✓ 즐겨찾기 기능 (추가/제거, 토스트 알림, localStorage 동기화) — Phase 2 완료
- ✓ 다중 소셜 로그인 (Google, Kakao, Naver OAuth, 계정 연동, 세션 검증 수정) — Phase 3 완료

## Context

**Current Codebase:**
- Framework: Next.js 15 (Canary)
- UI: React 19, TypeScript 5, Tailwind CSS v4
- Components: Lucide React icons
- Data Sources: YouTube API, KBO Official API
- State Management: React Context + localStorage

**Constraints:**
- YouTube API key 보안 문제 (현재 하드코딩)
- KBO API CORS 이슈 가능성
- 테스트 커버리지 없음
- 모바일 최적화 필요

**User Base:**
한국 KBO 리그 팬들, 야구 정보 관심자

## Constraints

- **Tech:** Next.js 15 canary (불안정, v1.1 후 stable로 마이그레이션)
- **Security:** API 키는 환경 변수로 관리 필수
- **Performance:** 경기 시간대 실시간 조회 고려
- **Compatibility:** 모바일 반응형 필수 (주 사용층이 모바일)

## Timeline

- **Phase 1:** ✓ 사용자 인증 시스템 (Google OAuth, httpOnly 쿠키, 토큰 자동 갱신) - 완료
- **Phase 2:** ✓ 사용자 프로필 및 즐겨찾기 (FavoritesContext, ProfileContext, MyPage 통합) - 완료
- **Phase 3:** ✓ 다중 소셜 로그인 및 마무리 (Google/Kakao/Naver OAuth, 계정 연동, 세션 수정) - 완료
- **v1.0 shipped:** 2026-03-26 (총 약 2주 소요, 목표 초과달성)

## Decisions

| Decision | Rationale |
|----------|-----------|
| Google OAuth 우선 | 한국 사용자도 쉽게 사용 가능 |
| localStorage v1 | 빠른 출시, 클라우드 DB는 v1.1 |
| React Context 인증 | 간단함, 별도 백엔드 불필요 |
| 마이페이지 전용 로그인 UI | 다른 페이지 간결함 유지 |

## Success Criteria

- [ ] 기본 야구 정보 조회 안정적
- [ ] Google OAuth 완벽히 작동
- [ ] 사용자가 로그인하여 설정 저장 가능
- [ ] 모바일에서 원활하게 작동
- [ ] 초기 로딩 < 3초

---

*Last updated: 2026-03-26 (v1.0 shipped: Multi-provider OAuth, Account Linking, Session Validation Fix)*
