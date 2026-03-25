# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

# 패키지 파일 복사
COPY package*.json ./

# 의존성 설치
RUN npm ci

# 소스 코드 복사
COPY . .

# Next.js 빌드
RUN npm run build

# Stage 2: Runtime
FROM node:20-alpine

WORKDIR /app

# 런타임 필수 패키지만 설치
COPY package*.json ./
RUN npm ci --only=production

# 빌드된 애플리케이션 복사
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/next.config.ts ./next.config.ts

# 포트 노출
EXPOSE 3000

# 환경 변수
ENV NODE_ENV=production

# 헬스 체크
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# 애플리케이션 시작
CMD ["npm", "start"]
