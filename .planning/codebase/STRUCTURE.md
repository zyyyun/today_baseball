# Directory Structure

```
today_baseball/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── layout.tsx                # Root layout (TeamProvider + Navbar)
│   │   ├── page.tsx                  # Home page (client component)
│   │   ├── globals.css               # Global styles + Tailwind base
│   │   ├── favicon.ico
│   │   ├── api/
│   │   │   └── youtube/
│   │   │       └── route.ts          # YouTube API proxy route
│   │   ├── highlights/
│   │   │   ├── page.tsx              # Highlights browser
│   │   │   └── loading.tsx           # Suspense loading UI
│   │   ├── mypage/
│   │   │   └── page.tsx              # User settings page
│   │   ├── records/
│   │   │   └── page.tsx              # Team rankings + player stats
│   │   └── schedule/
│   │       └── page.tsx              # Game schedule
│   ├── components/                   # Shared UI components
│   │   ├── game-card.tsx
│   │   ├── highlight-card.tsx
│   │   ├── navbar.tsx
│   │   ├── team-selector.tsx
│   │   └── records/
│   │       ├── player-stats-table.tsx
│   │       └── ranking-table.tsx
│   ├── contexts/
│   │   └── team-context.tsx          # Global team state (Context + Provider + hook)
│   ├── constants/
│   │   └── teams.ts                  # KBO team definitions (10 teams)
│   ├── lib/
│   │   └── kbo-data.ts               # Data fetching (KBO + YouTube), mock fallbacks
│   └── types/
│       └── index.ts                  # All TypeScript interfaces
├── public/                           # Static assets (team logos, etc.)
├── next.config.ts                    # Next.js config (image domains)
├── tsconfig.json                     # TypeScript config (strict, path aliases)
├── postcss.config.mjs                # PostCSS (Tailwind v4)
├── eslint.config.mjs                 # ESLint v9 flat config
└── package.json
```

## Entry Points
- **Web app:** `src/app/layout.tsx` → wraps all pages with providers
- **Home page:** `src/app/page.tsx`
- **API:** `src/app/api/youtube/route.ts`

## Module Organization
- Pages own their page-specific logic
- Reusable UI → `src/components/`
- Global state → `src/contexts/`
- Data fetching / business logic → `src/lib/`
- Static data → `src/constants/`
- Shared types → `src/types/`
