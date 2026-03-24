# Concerns & Technical Debt

## 🔴 Security (Critical)
- **Hardcoded API key** — YouTube API key `AIzaSyBIFbMPggRi5L4J_iiux8X_04MIrS0bOD4` committed directly in `src/app/api/youtube/route.ts` as a fallback value. Must be rotated and moved to env-only.
- **No `.env.example`** — required environment variables not documented

## 🟠 Incomplete Features
- **Home page & schedule page use entirely mock data** — no real KBO game schedule API integration
- **My Page is 100% static** — hardcoded stats, non-functional buttons, no real user data
- **Video favorites not persisted** — lost on page refresh
- **Historical rankings mock data incomplete** — only 1 team per year entry
- **Year 2024 hardcoded** in records page title

## 🟠 Data / API Issues
- **KBO stat API called directly from client** (`kbo-data.ts`) — likely causes CORS failures in production; should be proxied through API routes like YouTube
- **Silent fallback to mock data** — on API failure, users see fabricated stats with no visible error indicator
- **No `/api/schedule` route** exists despite `kbo-data.ts` logic referencing it
- **In-memory cache** (`Map` in module scope) doesn't survive serverless cold starts

## 🟡 Code Quality
- **Pervasive `any` types** across all API response mappings in `kbo-data.ts` and `route.ts`
- **`JSON.parse(savedFavorites)` without try/catch** in `src/contexts/team-context.tsx:28` — crashes if localStorage is corrupted
- **Duplicate `teamNames` map** defined in both `route.ts` and `kbo-data.ts` — should be a single source of truth in `constants/teams.ts`
- **No error boundaries** anywhere in the component tree
- **`TeamSelector` dropdown** has no outside-click-to-close behavior

## 🟡 Architecture
- **No `/api/kbo` proxy route** — KBO data fetching should be server-side to avoid CORS and hide the scraping logic

## 🟡 Dependencies
- **Next.js pinned to canary build** (`^15.4.0-canary.83`) — unstable, should migrate to stable release when available

## 🔵 Testing
- **Zero tests** — no unit, integration, or e2e tests exist
