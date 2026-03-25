# Docker 환경 설정 가이드

## 📋 목차

- [사전 요구사항](#사전-요구사항)
- [빠른 시작](#빠른-시작)
- [서비스별 접근](#서비스별-접근)
- [개발 워크플로우](#개발-워크플로우)
- [Docker 명령어](#docker-명령어)
- [문제 해결](#문제-해결)

---

## 사전 요구사항

- Docker 20.10+
- Docker Compose 2.0+
- macOS, Linux, 또는 Windows (WSL2)

**설치:**
- macOS/Windows: [Docker Desktop](https://www.docker.com/products/docker-desktop)
- Linux: `curl -fsSL https://get.docker.com -o get-docker.sh && sh get-docker.sh`

---

## 빠른 시작

### 1️⃣ 환경 변수 설정

```bash
# .env.local 파일을 .env.local.example에서 복사
cp .env.local.example .env.local

# 다음 항목을 실제 값으로 수정:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
# - GOOGLE_CLIENT_ID
# - GOOGLE_CLIENT_SECRET
```

### 2️⃣ Docker 컨테이너 시작

```bash
# 개발 환경 실행 (권장)
docker-compose up -d

# 또는 빌드 후 실행
docker-compose up --build -d

# 로그 확인
docker-compose logs -f app
```

### 3️⃣ 애플리케이션 접근

| 서비스 | URL | 설명 |
|--------|-----|------|
| **Next.js App** | http://localhost:3000 | 메인 애플리케이션 |
| **pgAdmin** | http://localhost:5050 | PostgreSQL 관리 UI |

---

## 서비스별 접근

### Next.js 애플리케이션

```
포트: 3000
명령어: docker-compose logs -f app
```

**핫 리로드:** `npm run dev` 명령어로 파일 변경 감지

### PostgreSQL 데이터베이스

```
호스트: localhost (또는 postgres)
포트: 5432
사용자: postgres
암호: postgres (기본값)
데이터베이스: baseball_db
```

**연결 문자열:**
```
postgresql://postgres:postgres@localhost:5432/baseball_db
```

### pgAdmin (DB 관리)

```
URL: http://localhost:5050
이메일: admin@example.com (기본값)
암호: admin (기본값)
```

**PostgreSQL 서버 추가:**
1. pgAdmin 접속
2. "Add New Server" 클릭
3. 이름: `baseball_db`
4. 호스트: `postgres`
5. 포트: `5432`
6. 사용자명: `postgres`
7. 암호: `postgres`

---

## 개발 워크플로우

### 🔄 핫 리로드로 개발하기

1. **Docker 실행:**
   ```bash
   docker-compose up -d
   ```

2. **코드 수정:** 파일을 수정하면 자동으로 Next.js가 새로고침
   ```
   src/components/navbar.tsx 수정
   → 자동 컴파일
   → 브라우저 자동 새로고침
   ```

3. **로그 모니터링:**
   ```bash
   docker-compose logs -f app
   ```

### 📦 패키지 추가하기

```bash
# 컨테이너 내에서 npm install
docker-compose exec app npm install [package-name]

# 또는 호스트에서 설치 후 재빌드
npm install [package-name]
docker-compose up --build -d
```

### 🧪 명령어 실행하기

```bash
# 빌드
docker-compose exec app npm run build

# 린트
docker-compose exec app npm run lint

# Next.js 재시작
docker-compose restart app
```

---

## Docker 명령어

### 컨테이너 관리

```bash
# 모든 서비스 시작
docker-compose up -d

# 모든 서비스 중지
docker-compose down

# 서비스 재시작
docker-compose restart

# 특정 서비스만 재시작
docker-compose restart app

# 볼륨을 포함해 모든 것 제거
docker-compose down -v
```

### 로그 확인

```bash
# 모든 서비스 로그
docker-compose logs

# 특정 서비스 로그 (실시간)
docker-compose logs -f app

# 마지막 100줄만 표시
docker-compose logs --tail=100 app
```

### 컨테이너 접속

```bash
# Next.js 컨테이너 접속
docker-compose exec app sh

# PostgreSQL 접속
docker-compose exec postgres psql -U postgres -d baseball_db

# 컨테이너 종료 후 접속
docker run -it --rm --network baseball_network postgres:16-alpine psql -h postgres -U postgres -d baseball_db
```

---

## 문제 해결

### 포트가 이미 사용 중

```bash
# 사용 중인 포트 확인
lsof -i :3000    # Next.js
lsof -i :5432    # PostgreSQL
lsof -i :5050    # pgAdmin

# 프로세스 종료 (macOS/Linux)
kill -9 <PID>

# 또는 docker-compose에서 포트 변경
# docker-compose.yml에서 ports 수정:
# ports:
#   - "3001:3000"  # 3001로 변경
```

### 컨테이너가 시작되지 않음

```bash
# 에러 로그 확인
docker-compose logs app

# 재빌드 및 재시작
docker-compose down -v
docker-compose up --build -d
```

### 데이터베이스 연결 실패

```bash
# PostgreSQL 서비스 상태 확인
docker-compose exec postgres pg_isready

# 데이터베이스 재시작
docker-compose restart postgres

# 데이터 초기화 (주의!)
docker-compose down -v
docker-compose up -d
```

### 권한 오류 (Permission denied)

```bash
# Linux에서 docker 권한 설정
sudo usermod -aG docker $USER
# 로그아웃 후 다시 로그인
```

---

## 프로덕션 배포 준비

### 멀티 스테이지 빌드 최적화

현재 Dockerfile은 이미 멀티 스테이지 빌드를 사용합니다:
- Stage 1: 모든 의존성 설치 및 빌드
- Stage 2: 프로덕션 의존성만 포함한 최종 이미지

**이미지 크기:** ~500MB (프로덕션)

### 보안 체크리스트

- [ ] 환경 변수 마스킹 (`.env` 파일 git 제외)
- [ ] API 키 안전 저장 (Secret Manager 사용)
- [ ] 헬스 체크 설정 (HEALTHCHECK 정의됨)
- [ ] 로그 레벨 설정 (프로덕션에서는 ERROR만)
- [ ] HTTPS 설정 (Nginx 리버스 프록시)

---

## 참고 자료

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Next.js Docker Documentation](https://nextjs.org/docs/deployment/docker)
- [Supabase Docker Setup](https://supabase.com/docs/guides/local-development)

---

*마지막 업데이트: 2025-03-25*
