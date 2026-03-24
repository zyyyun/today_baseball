# External Integrations

## YouTube Data API v3
- **File:** `src/app/api/youtube/route.ts`
- **Endpoints:** `https://www.googleapis.com/youtube/v3/search`, `/videos`
- **Auth:** `process.env.YOUTUBE_API_KEY`
- **Security concern:** Hardcoded fallback API key present in source code

## KBO Official Web Service
- **File:** `src/lib/kbo-data.ts`
- **Endpoints:** `https://www.koreabaseball.com/ws/Main.asmx/*` (POST)
- **Data:** Team rankings, batter/pitcher stats, historical data
- **Auth:** None
- **Fallback:** Returns mock data on fetch failure

## Google Fonts
- **File:** `src/app/layout.tsx`
- **Font:** Inter (loaded via `next/font/google`)

## YouTube CDN (Image Domains)
- `i.ytimg.com` and `img.youtube.com` whitelisted in `next.config.ts` as remote image patterns

## Environment Variables
| Variable | Required | Purpose |
|---|---|---|
| `YOUTUBE_API_KEY` | Yes | YouTube Data API v3 authentication |

## Not Present
- No database
- No authentication provider
- No file storage
- No error tracking / observability
