# KBO 야구 팬앱

## What This Is

KBO 리그 경기 정보, 하이라이트, 팀 순위 통계를 한눈에 보는 앱. 사용자가 선호 팀을 선택하면 맞춤형 정보를 제공합니다. 로그인을 통해 즐겨찾기와 선호도를 저장할 수 있습니다.

## Core Value

**사용자의 선호 팀 기반 맞춤형 야구 정보 경험 제공**

## Requirements

### Validated

✓ 팀별 맞춤 홈페이지 (색상 테마 적용) — existing
✓ 경기 일정 페이지 — existing
✓ YouTube 하이라이트 검색 및 시청 — existing
✓ KBO 팀 순위 및 선수 기록 조회 — existing
✓ localStorage 기반 팀 선택 유지 — existing
✓ Tailwind CSS 반응형 UI — existing

### Active

- [ ] **Google / Kakao / Naver 소셜 로그인**
  - Google OAuth 2.0 연동
  - Kakao 로그인 연동
  - Naver 로그인 연동
  - 로그인 상태 관리 (React Context)

- [ ] **로그인 후 사용자 프로필**
  - 사용자 정보 저장 (이름, 이메일, 프로필 사진)
  - 마이페이지에서 로그인/로그아웃 관리
  - localStorage로 로컬 유지 (v1)

- [ ] **로그인 연동 기능**
  - 하이라이트 즐겨찾기 (로그인 필수)
  - 좋아하는 팀 저장 (로그인 후 동기화)
  - 즐겨찾기 localStorage 저장

### Out of Scope

- 푸시 알림 — v2 이상
- 클라우드 데이터베이스 연동 — v1.1 이상
- 경기 예약/상황알림 — v2 이상
- 다른 소셜 로그인 (Twitter, Facebook 등) — v2 이상
- 사용자 커뮤니티 기능 — v2 이상

## Context

**Current Codebase State:**

- 프레임워크: Next.js 15 canary + React 19 + TypeScript 5
- 스타일링: Tailwind CSS v4 + lucide-react
- 상태 관리: React Context + localStorage
- 데이터 소스:
  - YouTube Data API v3 (하이라이트)
  - KBO 공식 웹서비스 (경기, 순위, 기록)

**Known Issues:**

- YouTube API 키 소스 코드에 하드코딩됨 (보안 문제)
- KBO 데이터 API 호출 CORS 이슈 가능성
- 테스트 커버리지 0% (테스트 없음)
- mock 데이터 범람 (실제 API 미연동 부분 많음)

**User Base:**

한국 KBO 리그 팬들, 특정 팀의 충성도 높은 팬층

## Constraints

- **기술**: Next.js 15 canary 사용 (불안정, 나중에 stable 버전으로 마이그레이션 필요)
- **보안**: 환경 변수로 API 키 관리 필수 (현재 하드코딩 문제)
- **성능**: 경기 시작 시간대의 실시간 조회 고려 필요
- **호환성**: 모바일 반응형 필수 (대부분 앱을 모바일로 사용)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| React Context 기반 인증 | 간단한 프로젝트, 별도 백엔드 없음 | — Pending |
| localStorage 로컬 저장 | v1에서 빠른 출시, 클라우드는 v1.1 | — Pending |
| 마이페이지 전용 로그인 UI | 다른 페이지 간결함 유지 | — Pending |
| Kakao/Naver 우선 | 한국 사용자 대상 | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition:**
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone:**
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---

*Last updated: 2025-03-25 after initialization*
