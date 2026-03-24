# Architecture

## Pattern
**Monolithic Next.js App** — single Next.js 15 application with App Router, no backend services.

## Key Components

### Pages (App Router)
| Route | File | Description |
|---|---|---|
| `/` | `src/app/page.tsx` | Home — today's game + recent results + highlights |
| `/schedule` | `src/app/schedule/page.tsx` | Full game schedule |
| `/highlights` | `src/app/highlights/page.tsx` | YouTube highlights browser |
| `/records` | `src/app/records/page.tsx` | Team rankings + player stats |
| `/mypage` | `src/app/mypage/page.tsx` | User settings / favorite team |

### API Routes
| Route | File | Description |
|---|---|---|
| `/api/youtube` | `src/app/api/youtube/route.ts` | Proxy to YouTube Data API v3 |

### Shared Components
- `Navbar` — sticky top nav with mobile bottom bar, team-color-aware
- `GameCard` — displays a single game (scheduled/live/finished)
- `HighlightCard` — YouTube thumbnail + metadata card
- `TeamSelector` — dropdown to change selected team
- `records/RankingTable` — team standings table
- `records/PlayerStatsTable` — batter/pitcher stats table

### State Management
- **TeamContext** (`src/contexts/team-context.tsx`) — global selected team + favorite teams, persisted to localStorage
- No server-side session state; no database

### Data Layer
- `src/lib/kbo-data.ts` — fetches from KBO web service; falls back to mock data on failure; includes client-side cache via module-level variable
- `src/constants/teams.ts` — static KBO team definitions (code, name, color, logo URL)
- `src/types/index.ts` — all shared TypeScript interfaces

## Data Flow
```
User selects team
  → TeamContext updates selectedTeam
    → Components re-render with team colors/data

Page load (highlights)
  → getCachedHighlights(teamCode) in kbo-data.ts
    → calls /api/youtube (Next.js API route)
      → YouTube Data API v3
    → on error: returns mock/empty data

Page load (records)
  → kbo-data.ts functions
    → KBO web service (koreabaseball.com)
    → on error: returns mock data
```

## Routing
- Next.js App Router (file-system based)
- All navigation via `<Link>` components
- Active route detection via `usePathname()`
- No dynamic routes currently
