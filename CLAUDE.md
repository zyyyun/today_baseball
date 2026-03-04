# CLAUDE.md — Today Baseball (KBO Fan App)

This document provides an overview of the codebase for AI assistants working on this project.

## Project Overview

**Today Baseball** is a KBO (Korean Baseball Organization) fan web application built with Next.js 15. It lets fans select their favorite KBO team and provides:
- Today's game and recent results
- Game schedule with date navigation and team filtering
- YouTube highlight browsing with search, categories, and infinite scroll
- Team standings and player statistics (batting/pitching)
- User profile page with favorites and activity

The app defaults to SSG Landers and dynamically applies that team's brand color throughout the UI.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router, Turbopack) |
| UI Library | React 19 |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS 4 + tailwindcss-animate |
| Icons | lucide-react |
| Linting | ESLint 9 (next/core-web-vitals, next/typescript) |
| External APIs | YouTube Data API v3, KBO official API |

---

## Directory Structure

```
today_baseball/
├── src/
│   ├── app/                        # Next.js App Router pages
│   │   ├── api/
│   │   │   └── youtube/
│   │   │       └── route.ts        # YouTube API route handler
│   │   ├── highlights/
│   │   │   ├── page.tsx            # Highlights browsing page
│   │   │   └── loading.tsx         # Loading placeholder
│   │   ├── records/
│   │   │   └── page.tsx            # Standings & player stats page
│   │   ├── schedule/
│   │   │   └── page.tsx            # Game schedule page
│   │   ├── mypage/
│   │   │   └── page.tsx            # User profile page
│   │   ├── page.tsx                # Home page
│   │   ├── layout.tsx              # Root layout (wraps everything)
│   │   └── globals.css             # Global styles & Tailwind imports
│   ├── components/
│   │   ├── records/
│   │   │   ├── ranking-table.tsx   # Team standings table
│   │   │   └── player-stats-table.tsx  # Batting/pitching stats table
│   │   ├── game-card.tsx           # Game info card
│   │   ├── highlight-card.tsx      # YouTube video card
│   │   ├── navbar.tsx              # Navigation bar
│   │   └── team-selector.tsx       # Team selector dropdown
│   ├── contexts/
│   │   └── team-context.tsx        # Global team selection + favorites state
│   ├── lib/
│   │   └── kbo-data.ts             # Data fetching utilities + caching
│   ├── types/
│   │   └── index.ts                # All TypeScript interfaces
│   └── constants/
│       └── teams.ts                # All 10 KBO teams with colors, logos, codes
├── public/
│   └── teams/                      # SVG logos for all 10 KBO teams
├── next.config.ts                  # Next.js config (YouTube image domains)
├── tsconfig.json                   # TypeScript config (@ alias → src/)
├── eslint.config.mjs               # ESLint config
├── postcss.config.mjs              # PostCSS config
└── package.json
```

---

## Development Commands

```bash
npm run dev      # Start dev server with Turbopack (http://localhost:3000)
npm run build    # Production build
npm run start    # Run production server
npm run lint     # Run ESLint
```

No test suite is currently configured.

---

## Environment Variables

Create a `.env.local` file at the project root:

```
YOUTUBE_API_KEY=your_youtube_data_api_v3_key
```

**Important:** The code includes a hardcoded fallback API key in `src/app/api/youtube/route.ts:11`. This key should be rotated and the fallback removed before any production deployment. Always set `YOUTUBE_API_KEY` in the environment instead.

---

## Key Architectural Patterns

### App Router (Next.js 15)
All pages live under `src/app/` using the file-system routing convention. Pages that use hooks or browser APIs declare `"use client"` at the top. API routes use the Route Handler pattern (`route.ts`).

### Global State — Team Context
`src/contexts/team-context.tsx` manages:
- `selectedTeam` — the currently active KBO team
- `favoriteTeams` — list of bookmarked teams

State is persisted to `localStorage`. Every page reads from this context to apply the correct team color. Wrap components in `useTeam()` to access state:

```ts
const { selectedTeam, setSelectedTeam, favoriteTeams } = useTeam()
```

The `TeamProvider` is mounted in the root layout, so it's available everywhere.

### Data Fetching — `src/lib/kbo-data.ts`
All external data access goes through this module:

| Function | Source | Fallback |
|----------|--------|---------|
| `getCurrentSeasonRankings()` | KBO official API | Mock standings |
| `getTopBatters()` | KBO official API | Mock batter list |
| `getTopPitchers()` | KBO official API | Mock pitcher list |
| `getHistoricalRankings()` | KBO official API | Mock 2020–2024 data |
| `getHighlights()` | Internal `/api/youtube` route | Empty array + error flag |

Each function has a corresponding `getCached*()` variant that uses a 5-minute in-memory cache (`getCachedData()`). Prefer the cached variants in page components.

### YouTube API — `src/app/api/youtube/route.ts`
Accepts query parameters: `query`, `maxResults`, `teamCode`, `publishedAfter`, `sortOrder`.
- Fetches from YouTube Data API v3 (`search` + `videos` endpoints)
- Filters out Shorts (duration ≤ 60 seconds or `#shorts` in title/description)
- Returns `{ data: Highlight[], error: boolean, message?: string }`
- Returns `{ error: true, data: [] }` gracefully when the API key is disabled (403)

### Caching
In-memory `Map`-based cache in `kbo-data.ts` with a 5-minute TTL. Cache is not shared across server restarts. This is fine for a development build; for production, consider Redis or Next.js `fetch` caching.

---

## Types — `src/types/index.ts`

Core interfaces you will use throughout the codebase:

```ts
Team           // code, name, color (hex), logoUrl
Game           // id, homeTeam, awayTeam, scores, status, time, stadium
Highlight      // id, title, thumbnail, videoUrl, date, views, category, teamCode
TeamRanking    // rank, team, games, wins, losses, draws, winRate, gameBehind
PlayerStats    // playerId, name, team, position, games, battingAverage|era, homeRuns|wins, rbis|saves, strikeouts
HistoricalRanking  // year, rankings: TeamRanking[], champion: Team
User           // basic auth fields (not yet wired to a backend)
```

---

## KBO Teams — `src/constants/teams.ts`

The `TEAMS` array holds all 10 KBO teams. Team codes used throughout:

| Code | Name | Primary Color |
|------|------|--------------|
| SSG | SSG 랜더스 | #E41E2B |
| LG | LG 트윈스 | #C30452 |
| KT | KT 위즈 | #000000 |
| KIA | KIA 타이거즈 | #EA0029 |
| NC | NC 다이노스 | #315288 |
| DOOSAN | 두산 베어스 | #131230 |
| SAMSUNG | 삼성 라이온즈 | #074CA1 |
| LOTTE | 롯데 자이언츠 | #041E42 |
| KIWOOM | 키움 히어로즈 | #570514 |
| HANWHA | 한화 이글스 | #FF6600 |

Team logos are SVG files at `public/teams/{code_lowercase}_sym.svg`.

Use `TEAMS.find(t => t.code === "SSG")` to look up a team object.

---

## Code Conventions

### Naming
- Components: PascalCase (`GameCard`, `HighlightCard`)
- Functions and variables: camelCase (`getTopBatters`, `selectedTeam`)
- Types/Interfaces: PascalCase (`TeamRanking`, `Highlight`)
- Constants arrays: UPPER_SNAKE_CASE (`TEAMS`)

### Components
- Prefer functional components with explicit TypeScript prop types
- Use `"use client"` only when required (hooks, browser APIs)
- Keep components focused; delegate data fetching to `lib/kbo-data.ts`

### Styling
- Use Tailwind utility classes exclusively; avoid inline `style=` except for dynamic team colors
- Dynamic team colors are the only case where `style={{ color: team.color }}` or `style={{ backgroundColor: team.color }}` is acceptable
- Responsive breakpoints: `md:` (≥768px) and `lg:` (≥1024px)
- Mobile navigation collapses to a bottom tab bar

### Error Handling
- All `async` data functions use try-catch and return mock/empty data on failure
- Pages show a yellow warning banner when the YouTube API is unavailable
- Never let an API failure crash the page; always provide a fallback UI state

### Path Aliases
The `@/` alias maps to `src/`. Always use it for imports:
```ts
import { TEAMS } from "@/constants/teams"
import type { Highlight } from "@/types"
```

---

## Pages Reference

| Route | File | Description |
|-------|------|-------------|
| `/` | `src/app/page.tsx` | Home: today's game, recent results, highlights |
| `/highlights` | `src/app/highlights/page.tsx` | Browse/search highlights with infinite scroll |
| `/schedule` | `src/app/schedule/page.tsx` | 3-week game schedule with filters |
| `/records` | `src/app/records/page.tsx` | Standings, historical rankings, player stats |
| `/mypage` | `src/app/mypage/page.tsx` | User profile, favorites, activity |
| `/api/youtube` | `src/app/api/youtube/route.ts` | Internal API: YouTube highlight search |

---

## Known Issues / TODOs

1. **Hardcoded YouTube API key** in `src/app/api/youtube/route.ts:11` — must be removed before production deployment.
2. **KBO official API** (`https://www.koreabaseball.com/ws`) calls are untested and likely blocked due to CORS or authentication requirements; all data currently falls back to mock.
3. **Schedule page** generates mock data client-side; there is no `/api/schedule` route yet (the `getScheduleData()` call in `kbo-data.ts` would fail).
4. **No test suite** — no unit or integration tests are present.
5. **User authentication** (`User` type exists but is not wired to any auth system).
6. **Favorites** (liked highlights) are stored in component state only — they reset on page navigation.
