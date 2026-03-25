# Today Baseball - 요구사항 명세서

## Functional Requirements

### F1. 경기 일정 조회
- 오늘의 경기 및 예정된 경기 정보 표시
- 경기 시간, 대전팀, 경기장 정보 포함
- 팀 선택 시 해당 팀 경기만 강조 표시
- **Status:** ✓ 구현됨

### F2. 선수 기록 및 순위 조회
- KBO 팀 순위 (승패율, 게임차 등)
- 개별 선수 통계 (타율, 홈런, RBI 등)
- 검색 및 필터링 기능
- **Status:** ✓ 구현됨

### F3. 경기 하이라이트 검색 및 시청
- YouTube에서 경기 하이라이트 영상 검색
- 팀별 최신 영상 자동 표시
- 영상 플레이어 제공
- **Status:** ✓ 구현됨

### F4. 팀 선택 및 맞춤 경험
- 사용자가 선호 팀 선택
- 선호 팀 UI 테마 적용 (팀 색상)
- 선호도 localStorage에 저장
- **Status:** ✓ 구현됨

### F5. 사용자 인증 (Google OAuth)
- Google 로그인 버튼 제공
- OAuth 2.0 표준 프로토콜 사용
- 사용자 정보 (이름, 이메일, 프로필사진) 저장
- 토큰 기반 세션 관리
- **Status:** ⏳ 진행 중

### F6. 사용자 프로필 및 마이페이지
- 로그인한 사용자의 프로필 정보 표시
- 로그아웃 기능
- 프로필 수정 페이지
- **Status:** ⏳ 진행 중

### F7. 즐겨찾기 기능
- 사용자가 즐겨하는 영상/경기 저장
- 마이페이지에서 즐겨찾기 목록 조회
- 즐겨찾기 추가/제거
- **Status:** ⏳ 계획 중

## Non-Functional Requirements

### NF1. 성능
- 초기 페이지 로딩: < 3초
- 경기 일정 조회: < 1초
- 영상 검색: < 2초
- 반응형 - 모바일(320px), 태블릿(768px), 데스크톱(1024px)

### NF2. 보안
- API 키는 환경 변수로 관리
- 사용자 토큰은 httpOnly 쿠키 또는 localStorage 저장
- CSRF 보호 (OAuth state parameter)
- 민감한 정보는 백엔드에서만 처리

### NF3. 호환성
- 최신 Chrome, Firefox, Safari, Edge 지원
- iOS Safari 및 Android Chrome 지원
- IE 미지원

### NF4. 확장성
- 향후 추가 소셜 로그인 (Kakao, Naver) 대비
- 데이터베이스 연동 대비
- 푸시 알림 기능 대비

## Out of Scope (v1.0)

- [ ] 푸시 알림
- [ ] 클라우드 데이터베이스 (v1.1 이상)
- [ ] 경기 실시간 알림
- [ ] 다른 소셜 로그인 (Kakao, Naver) - Phase 2 이상
- [ ] 사용자 커뮤니티 기능
- [ ] 광고
- [ ] 결제 기능

## Acceptance Criteria

### Phase 1 (Google OAuth)
- [ ] AuthContext 구현 및 useAuth 훅 제공
- [ ] Google OAuth 콜백 라우트 구현
- [ ] LoginModal 및 OAuthButton 컴포넌트 제공
- [ ] 토큰 저장 및 세션 관리 (localStorage)
- [ ] 토큰 만료 시 재인증
- [ ] CSRF 보호 (state parameter)

### Phase 2 (프로필 및 즐겨찾기)
- [ ] 마이페이지 레이아웃 구현
- [ ] 사용자 프로필 표시 (이름, 이메일, 사진)
- [ ] 로그아웃 기능
- [ ] 즐겨찾기 CRUD 기능
- [ ] 즐겨찾기 UI 통합

### Phase 3 (추가 로그인 및 마무리)
- [ ] Kakao OAuth 구현
- [ ] Naver OAuth 구현
- [ ] 계정 연동 (동일 이메일)
- [ ] 전체 테스트
- [ ] 배포 준비

## Success Metrics

- 사용자가 5초 이내에 경기 정보 조회 가능
- 로그인 프로세스 < 30초
- 모바일에서 100점 이상의 Lighthouse 성능 점수
- 0 콘솔 에러

---

*Last updated: 2025-03-25*
