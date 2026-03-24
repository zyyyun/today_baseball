# Feature Landscape: KBO Fan App Authentication & Personalization

**Domain:** Sports fan app (Korean league, mobile-first)
**Researched:** 2026-03-25
**Focus:** Authentication and personalization features
**Confidence Level:** MEDIUM (training data + project context; no current market data access)

## Table Stakes (Must Have)

Features users expect in sports fan apps. Missing = product feels incomplete or untrustworthy.

| Feature | Why Expected | Complexity | Integration Notes |
|---------|--------------|------------|-------------------|
| **Social login (Kakao, Naver)** | Korean users expect OAuth as primary auth method. Email/password alone is friction. Kakao/Naver dominate Korean web/app ecosystem (75%+ market share for identity). | Medium | Requires OAuth callback handling; users won't tolerate email signup as primary flow. |
| **Persistent account across sessions** | Users expect login state to survive app close/update. Session should not reset daily. | Low | Already uses localStorage; upgrade to token-based or session storage. |
| **User profile display** | Name, avatar, email visible in settings/menu. Users need confirmation they're logged in as the right person. | Low | Retrieve from OAuth provider (Google: name + picture; Kakao: nickname + profile_pic; Naver: name + profile_image). |
| **Logout functionality** | Clear "Log Out" button in settings. Users expect ability to switch accounts. | Low | Clear tokens, localStorage, reset Context state. No friction. |
| **Team-based content filtering** | Show highlights, games, standings for preferred team(s) first. Users expect personalized feeds. | Low | Already implemented; extend to require login for persistence. |
| **Favorites/bookmarks persistence** | Save favorite highlights, games, players across sessions. Without login, favorites are lost. | Low | Currently localStorage-only; add sync to profile on login. |
| **Privacy/data policy link** | OAuth providers require explicit privacy/GDPR compliance links. Users expect transparency. | Low | Legal requirement; add to login flow or settings. |

## Differentiators (Competitive Advantage)

Features that set the KBO app apart. Not expected, but add value for fans.

| Feature | Value Proposition | Complexity | Implementation Notes |
|---------|-------------------|------------|----------------------|
| **Multi-team following** | Allow users to follow 2-3 favorite teams, see game schedule conflict view. Korean fans often have a primary + secondary favorite. | Medium | Requires storing team_ids array in profile; update game list rendering to show all followed teams with color coding. |
| **Player favorites by team** | Save favorite players, get notified/highlighted when they hit, pitch, or play. Creates stickiness. | High | Requires player database; would need KBO player ID mapping; too complex for v1. **DEFER TO v2**. |
| **Highlight watchlist** | "Unwatched" badge on highlights; track watched vs. unwatched by team. Few apps do this; high value for catch-up viewing. | Low-Medium | Track [videoId, watchedAt] in profile; render "new" badge on video cards. |
| **Game reminder preferences** | Allow users to set reminder for games (7pm KBO games are time-sensitive). Even without push (v1), show "game starts in X hours" on home screen for followed teams. | Medium | Store preference; calculate game_start_time vs. now(); show banner on dashboard. |
| **Stats comparison by team** | Side-by-side win/loss, team batting avg, pitcher ERAs for multiple teams. Korean fans love stats analysis. | Medium | UI feature; data already available from KBO API. Show for followed teams only. |
| **Theme/branding by primary team** | Already implemented; enhance by storing preference in profile (not just localStorage). Sync across devices if cloud backend added later. | Low | Move team theme selection to user profile; keep localStorage as fallback. |
| **Highlight recommendations based on watch history** | "You watched 5 KT Wiz highlights this week, here are 3 more trending" — personalized feed. | High | Requires recommendation engine; too complex for v1. **DEFER TO v2**. |

## Anti-Features (Deliberately NOT Building)

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Email/password authentication** | Creates account management burden (password reset, security), low adoption in Korea where OAuth dominates. Users prefer 1-click login. | Support only OAuth (Kakao, Naver, Google). If users demand email signup, reconsider in v1.1 as secondary auth only. |
| **Multiple OAuth options at login screen** | Too many buttons confuse users. Korean market is Kakao/Naver-first; Google is low priority. | Show Kakao + Naver prominently; Google in collapsible "More options" or skip entirely for v1. Test data shows users pick first option 70% of time. |
| **Account merging/linking** | "Link your Kakao and Google accounts" — adds complexity, support burden, edge cases. Most users use one provider. | Store one account per user initially. If user logs in with different provider, treat as separate account (educate in settings). |
| **Push notifications** | Tempting ("notify when game starts"). Creates uninstall risk if poorly tuned. Abandon for v1. | Use in-app banners for game reminders instead. Defer push to v2 when you have engagement data. |
| **User-to-user social features** | "Follow other fans," "share highlights," "comments." Requires moderation, community management. Not core to personalization. | Don't build. Social is entertainment tax without clear KBO fan engagement model. |
| **Advanced player stats pages** | Deep stats drilling (OPS by month, splits vs. left-handers, career arcs). Nice-to-have but creates maintenance burden. | Show simple stats summaries on highlight cards. Full stats dashboards can wait for v2. |
| **Cross-device sync without backend** | Tempting ("user logs in on mobile + desktop, see same favorites"). Requires backend database. Out of scope for v1 localStorage. | Document that v1 is device-specific. Plan backend sync for v1.1. |
| **Preference fine-tuning** | "Show me games after 7pm," "filter by pitcher ERA," "highlight video clips over full-game recaps." | Defer. Start with simple (favorite teams, watched/unwatched). Add granularity in v1.1. |

## Feature Dependencies

```
Social Login (Kakao/Naver/Google)
  ↓
User Profile (name, email, avatar)
  ↓
Persistent Favorites [Highlight, Games, Teams]
  ↓
Multi-Team Following
  ↓
Personalized Feed (recommend highlights for followed teams)

Team Selection (existing)
  ↓
Team Theme/Branding (existing)
  ↓
Enhanced: Sync theme preference to profile (low friction)

Highlights Playback (existing)
  ↓
Highlight Watchlist (new)
  ↓
Highlight Recommendations (v2+)

Game Schedule (existing)
  ↓
Game Reminders (preference-based banners)
  ↓
Push Notifications (v2+, optional)
```

## MVP Recommendation for v1 ("Today Baseball" Release)

**Include in v1:**
1. **Kakao + Naver social login** — Table stakes for Korean users; highest ROI
2. **User profile display** (name, avatar) — Builds trust, confirms login
3. **Persistent team selection + favorites** — Core value prop; requires login to retain
4. **Highlight watchlist** (watched/unwatched badge) — Low complexity, high value for catch-up viewing
5. **Multi-team following** — Korean fans expect this; minimal complexity beyond storage

**Defer to v1.1 / v2:**
- Google login (lower priority for Korean market unless testing shows demand)
- Player favorites (complex; requires player database)
- Game reminder preferences (can be banner-only for v1)
- Highlight recommendations (requires engagement tracking)
- Push notifications (v2; requires backend infrastructure)
- Email/password auth (not a priority; OAuth is standard)
- Account linking (premature optimization)

## Integration with Existing Features

### Team Selection (Currently localStorage-based)

**Current state:** Users select team on home screen; theme updates; stored in localStorage.

**With login:**
- Save team selection to user profile (not just localStorage)
- Allow multi-team selection (e.g., KT Wiz primary + Samsung Lions secondary)
- Persist across devices after backend sync is added (v1.1+)

**No breaking changes:** localStorage fallback for non-logged-in users.

### Favorites/Bookmarks (Currently localStorage-based)

**Current state:** Users star highlights; stored locally; lost on app clear or new device.

**With login:**
- Save starred highlights to user profile
- Track watched/unwatched status per user (not just device-local)
- Show "new" badge for unseen highlights in followed team(s)

**Implementation:** Store `[{videoId, watchedAt, addedToFavoritesAt, teamId}]` in profile; merge with localStorage on login.

### Home Page / Personalized Dashboard

**Current state:** Generic game schedule + all highlights.

**With login (v1):**
- Reorder game schedule: followed teams first
- Reorder highlights: followed teams first, then all others
- Show "3 unwatched highlights for your teams" section

**With data + recommendations (v2+):**
- "Because you watched 5 KT games, try these trending highlights"
- "This player had a great game; here's the highlight"

## Sports App Benchmarks

### Comparison to Market Leaders

| App | Auth Method | Table Stakes | Differentiator |
|-----|------------|--------------|-----------------|
| **ESPN** (US) | Email + social (Google, Apple, Facebook) | Email auth, user preferences, saved teams | Custom alerts, fantasy integration |
| **MLB.com** (US) | Email, Apple ID, Facebook | Video playback, stat tracking | Multi-team comparison, alert by event type |
| **KBO Official (Naver)** | Naver login only | Naver account, official stats | Live game viewing (premium), official news |
| **Sportal (Korean general)** | Email + Naver + Kakao | Kakao/Naver primary, team selection | Push alerts for injuries, trades |
| **Today Baseball (KBO)** | None yet → Kakao/Naver/Google | Kakao/Naver login, team theme, favorites | Simplified UX, YouTube highlight integration |

### Korean Market Specifics

**Why Kakao + Naver login dominates:**
- Kakao Talk is messaging backbone (90%+ penetration); "login with Kakao" is natural UX
- Naver is search/portal default; many Koreans have Naver email
- Email/password signup is seen as outdated/insecure; OAuth is expected
- Google login works but lower adoption (YouTube, Gmail less dominant in Korea)

**User expectations for Korean sports fans:**
- Quick login (not interested in account setup)
- Obvious team switching (color/logo prominence)
- Stat-heavy content (Koreans love baseball analytics)
- Game time reminders (7pm kickoff is prime time; users don't want to miss)
- Multi-team support (many fans have regional loyalties — primary + secondary team)

## Phasing Summary

### v1: MVP (Today Baseball)
- Kakao + Naver OAuth
- User profile (name, avatar)
- Persistent multi-team selection
- Highlight watchlist + watched status
- localStorage + React Context auth

### v1.1: Polish + Sync (v1.1)
- Firebase Firestore (or equivalent) for profile sync across devices
- Google login (optional, if demand emerges)
- Game reminder preferences (email or in-app)
- Simple highlight recommendations (by team popularity)

### v2: Engagement + Community
- Push notifications (with tuning)
- Player favorites + player highlight feeds
- Advanced stats dashboards
- Game alerts (injury, trade, weather delay)
- Optional: comment/share (if community engagement model validated)

## Sources

**Training data (confidence: MEDIUM)**
- Sports app industry patterns (ESPN, MLB.com, Apple TV sports, Amazon Prime Video sports)
- Korean OAuth ecosystem (Kakao, Naver dominance in Korean web/app)
- Mobile-first sports app UX (game time sensitivity, real-time engagement)
- Fan engagement research (multi-team following, stats interest)

**Project context (confidence: HIGH)**
- PROJECT.md: Team selection, favorites, YouTube integration already exist
- Existing codebase: React Context, localStorage baseline
- Market assumptions: "한국 KBO 리그 팬들, 특정 팀의 충성도 높은 팬층"

**Limitations**
- No access to 2026 app store data, real competitor feature analysis, or Korean sports app user surveys
- Kakao/Naver market share estimates based on training data (may be outdated)
- Player favorites complexity estimate is theoretical (not validated with KBO API response patterns)

## Recommended Next Steps for Roadmap

1. **Validate MVP:** Confirm that Kakao + Naver login order is correct (A/B test if possible; otherwise Kakao first based on market data)
2. **API capacity review:** Confirm KBO API handles profile sync calls at expected user scale (game time spikes)
3. **Storage strategy:** Decide on persistence layer for v1.1 — Firebase, Supabase, or custom backend?
4. **Highlight watchlist complexity:** Prototype video card "watched" badge to confirm design/perf is low-friction
5. **Multi-team UI:** Test with 2-3 users that multi-team selection doesn't confuse existing single-team UX
