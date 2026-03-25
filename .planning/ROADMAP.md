# Today Baseball - 로드맵

## Milestone: v1.0 (2-4주)

목표: 완전히 기능하는 야구 정보 웹앱 + Google OAuth 인증

### Phase 1: 사용자 인증 시스템 (Google OAuth) - 5-7일

**목표:** Google OAuth 로그인 완벽히 구현

**주요 작업:**
1. Google OAuth 구성 (oauth-config.ts)
2. AuthContext 구현 및 useAuth 훅
3. 인증 콜백 라우트 (route.ts)
4. LoginModal 컴포넌트
5. OAuthButton 컴포넌트
6. localStorage 기반 세션 관리
7. 토큰 만료 처리
8. CSRF 보호 (state parameter)
9. 마이페이지 연동

**산출물:**
- ✓ GoogleOAuth 설정 파일
- ✓ auth-context.tsx
- ✓ useAuth.ts 훅
- ✓ /api/auth/callback 라우트
- ✓ 인증 UI 컴포넌트
- ✓ 로그인 상태 관리

**완료 기준:**
- [ ] Google 로그인 버튼 작동
- [ ] 토큰 저장 및 로드
- [ ] 만료된 토큰 자동 제거
- [ ] 로그인 상태 유지 (새로고침 후)
- [ ] CSRF 공격 방어

---

### Phase 2: 사용자 프로필 및 즐겨찾기 - 4-5일

**목표:** 사용자 프로필 관리 및 즐겨찾기 기능 구현

**주요 작업:**
1. ProfileCard 컴포넌트 개선
2. 마이페이지 (MyPage) 레이아웃
3. 프로필 정보 표시
4. 로그아웃 기능
5. 즐겨찾기 CRUD (Create, Read, Update, Delete)
6. 즐겨찾기 UI 통합
7. localStorage 기반 즐겨찾기 저장

**산출물:**
- ✓ ProfileCard 컴포넌트
- ✓ MyPage 페이지
- ✓ 즐겨찾기 관리 로직
- ✓ 즐겨찾기 UI

**완료 기준:**
- [ ] 마이페이지에 사용자 정보 표시
- [ ] 로그아웃 기능 작동
- [ ] 영상 즐겨찾기 추가/제거 가능
- [ ] 즐겨찾기 목록 조회
- [ ] 즐겨찾기 localStorage 동기화

---

### Phase 3: 추가 소셜 로그인 및 마무리 - 3-4일

**목표:** Kakao, Naver 로그인 추가 + 전체 완성

**주요 작업:**
1. Kakao OAuth 설정 및 구현
2. Naver OAuth 설정 및 구현
3. 다중 OAuth 제공자 관리
4. 계정 연동 (동일 이메일)
5. 로그인 버튼 UI 통합
6. 전체 테스트 및 버그 수정
7. 성능 최적화
8. 배포 준비

**산출물:**
- ✓ Kakao OAuth 설정
- ✓ Naver OAuth 설정
- ✓ 다중 OAuth 라우트
- ✓ 로그인 선택 화면
- ✓ 전체 통합 테스트 결과

**완료 기준:**
- [ ] Kakao 로그인 작동
- [ ] Naver 로그인 작동
- [ ] 다중 계정 안전하게 관리
- [ ] 전체 기능 테스트 완료
- [ ] 배포 준비 완료

---

## Milestone v1.1 (향후)

- 클라우드 데이터베이스 연동 (Firebase, Supabase 등)
- 테스트 커버리지 추가 (Unit, E2E)
- 푸시 알림
- 실시간 경기 알림
- Next.js 15 stable 마이그레이션

---

## Timeline Overview

```
Week 1    Week 2    Week 3    Week 4
|---------|---------|---------|
  Phase 1   Phase 2   Phase 3
  (5-7d)    (4-5d)    (3-4d)

Total: 12-16 days (Target: 2-4 weeks)
```

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Google API 할당량 초과 | High | Early testing, 할당량 증설 신청 |
| CORS 이슈 (KBO API) | Medium | API 프록시 서버 구축 (Phase 2) |
| Next.js 15 canary 불안정 | Medium | Stable 버전 업그레이드 계획 (v1.1) |
| YouTube API 비용 | Low | v1.0에서 제한적 사용 |

---

## Success Criteria (v1.0 Shipping)

- [ ] 모든 Phase 완료
- [ ] 3가지 OAuth 제공자 작동
- [ ] 사용자가 로그인하여 설정 저장 가능
- [ ] 보안 취약점 없음
- [ ] 모바일에서 원활하게 작동
- [ ] 초기 로딩 < 3초
- [ ] 문서 완성 (README, Setup Guide)

---

*Last updated: 2025-03-25*
