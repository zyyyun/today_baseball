# Research Summary: KBO Fan App Authentication & Personalization

**Project:** Today Baseball (KBO 야구 팬앱)
**Domain:** Sports fan app with social authentication and personalization
**Researched:** 2026-03-25
**Research Mode:** Features (table stakes vs. differentiators for authentication + personalization)
**Overall Confidence:** MEDIUM (training data + project context; no real-time market validation)

## Executive Summary

Sports fan apps follow a consistent feature hierarchy driven by three forces:

1. **Authentication is gatekeeping, not friction** — Users expect one-click OAuth (not email signup). In Korea, Kakao + Naver are table stakes; Google is optional. Without social login, users won't create accounts.

2. **Personalization is differentiation** — Favorites, team selection, and watchlist status are expectations. Multi-team following is Korean-specific (fans often have primary + secondary team). The differentiator is *frictionless persistence* — users want favorites to survive app updates and device switches.

3. **Engagement features come second** — Player favorites, game alerts, and recommendations are v2+ features. Tempting to build but create support/moderation burden if not validated with real users first.

**For the KBO app:**
- v1 priority: Get Kakao/Naver login + persistent favorites working. That's enough to release.
- v1 risk: Using localStorage for profile sync breaks on device switch; plan Firebase (v1.1) to avoid churn.
- v1.1 opportunity: Multi-team following is easy, high-value. Implement early.
- v2 opportunity: Highlight recommendations engine (simple: "other fans watched this"). Biggest engagement lever without moderation burden.

## Key Findings

### Stack
**Recommended:** React Context + OAuth (Kakao SDK, Naver SDK, Google Identity) + localStorage (v1) → Firebase Firestore (v1.1+)
**Why:** Aligns with existing Next.js 15 + React Context setup; Kakao/Naver SDKs are battle-tested in Korea; Firebase sync is low-ops when ready.

### Features
**Table Stakes (must have for v1):**
- Kakao + Naver OAuth
- User profile display (name, avatar)
- Persistent team selection + favorites
- Highlight watchlist (watched/unwatched)

**Differentiators (v1 if bandwidth, v1.1 if not):**
- Multi-team following
- Team theme sync to profile
- Game reminder preferences (banner-based)

**Anti-features (don't build):**
- Email/password auth (users expect OAuth)
- Account linking (premature; educate users that each provider = separate account for v1)
- Push notifications (v2+; too risky without engagement data)
- Player favorites (complex; defer)
- User-to-user social (community management burden)

### Architecture
**Recommended:** OAuth callback handler → user profile Context → localStorage (v1, with plan for Firestore sync v1.1)
**Pattern:** Minimize re-architecture. Extend existing localStorage logic, add OAuth as gating layer.

### Pitfalls
**Critical:** localStorage sync breaks across devices. Users expect login to preserve state everywhere. Plan v1.1 backend sync.
**Moderate:** Kakao/Naver SDKs have different callback signatures. Handle OAuth errors (token expiry, revocation) explicitly.
**Minor:** Theme persistence—ensure team color/logo updates when profile loads, not just on selection.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Authentication Foundation
**Goal:** Get Kakao + Naver login working, user profile persisted to localStorage, context established.

**Addresses:**
- Kakao + Naver OAuth (table stakes)
- User profile display (table stakes)
- Logout functionality (table stakes)
- Privacy policy link (legal requirement)

**Avoids:**
- Storage complexity (anti-feature: don't build account linking yet)
- Alert fatigue (anti-feature: skip push notifications for v1)
- Recommendation engine (too complex; defer to v2)

**Dependencies:** OAuth SDK setup, secrets management (move API keys to .env)

---

### Phase 2: Personalization & Persistence
**Goal:** Make favorites/preferences survive app close and require login to restore.

**Addresses:**
- Highlight watchlist + watched/unwatched tracking (table stakes)
- Multi-team following (differentiator, high-value for Korean fans)
- Persistent team selection (via profile, not just localStorage)
- Game reminder preferences (banner-based, v1 version)

**Avoids:**
- Backend sync (plan for v1.1, don't build in v1)
- Firebase setup (too much scope; stay with localStorage)
- Player-level personalization (too complex)

**Dependencies:** Phase 1 auth complete; team selection + highlights rendering already exist

---

### Phase 3: Polish & Optional Enhancement
**Goal:** Improve UX (password reset simulation, theme consistency), add optional Google login.

**Addresses:**
- Google login (optional; lower priority for Korean market)
- Theme/branding sync to profile
- Highlight recommendations (simple: "trending in your teams")
- Help documentation for login/profile

**Avoids:**
- Backend infrastructure (still localStorage-based)
- Advanced stats pages (too much data handling)

---

### Phase 4: Backend Sync & Scale (v1.1+)
**Goal:** Enable device cross-sync, prepare for scale.

**Addresses:**
- Firebase Firestore profile sync
- Player database + player favorites
- Push notification infrastructure (if engagement data supports it)
- Advanced game alerts

**Status:** Out of scope for v1; plan for v1.1

---

## Phase Ordering Rationale

1. **Authentication first (Phase 1):** Without login, can't persist anything. Everything downstream depends on OAuth being stable.

2. **Personalization second (Phase 2):** Adds immediate value (favorites survive, multi-team support). High ROI, low complexity. Users expect this in parity with other sports apps.

3. **Polish third (Phase 3):** Improve robustness, add Google login if demand emerges. Lower risk; can iterate based on Phase 1+2 feedback.

4. **Backend sync last (Phase 4):** Defer until you need device cross-sync or push infrastructure. Add too early = complexity tax that delays Phases 1-3.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| **Table stakes identification** | MEDIUM-HIGH | Backed by ESPN, MLB.com, KBO patterns. Korean OAuth dominance (Kakao/Naver) is strong assumption, not real-time validated. |
| **Differentiators** | MEDIUM | Multi-team following is educated guess based on Korean sports culture. Not validated with KBO fan interviews. |
| **Anti-features** | MEDIUM | Email/password rejection is pattern-based (Korean apps favor OAuth), not confirmed by KBO app user research. |
| **Architecture feasibility** | HIGH | OAuth callbacks + React Context is proven pattern. localStorage → Firestore migration is standard. |
| **Pitfalls** | MEDIUM | Device sync problem is industry standard; other pitfalls are theoretical (not based on real OAuth SDK experience with this codebase). |

**Why MEDIUM and not HIGH?**
- No access to 2026 competitor app analysis or Korean sports app user surveys
- Kakao/Naver market share estimates from training data (6-18 months stale)
- Player favorites complexity estimate is theoretical (needs API response time validation)
- Real engagement data (which features drive retention) unavailable

**What would raise to HIGH?**
- Phase 1 completion: Validate OAuth flow, measure signup friction
- User interviews: 3-5 KBO fan tests of multi-team UX
- Competitor audit: Screenshot current ESPN, Apple TV, Naver sports app features

## Gaps to Address

1. **Kakao SDK complexity** — Phase 1 research should include: How does Kakao handle refresh tokens? How to handle revocation? What's the callback error surface?

2. **Storage layer capacity** — Before Phase 2: Confirm localStorage limit (5-10MB) is enough for thousands of users' watchlist + profile data. If not, escalate to Phase 1 backend.

3. **Theme consistency edge cases** — Phase 2 should test: What if user changes theme on mobile, then logs in on desktop? Should theme sync or stay device-local?

4. **Multi-team rendering performance** — Phase 2 should prototype: Does showing 3 teams' highlights in-feed cause scroll jank? Game schedule rendering with color-coded teams?

5. **Privacy policy + data retention** — Before launch: Kakao/Naver require explicit privacy policies. What data does the app collect? How long is it stored? Add to roadmap.

6. **Google login decision** — Phase 1: Decide if Google is v1 MVP or v1.1. Research suggests lower priority (training data: Google penetration in Korea is lower than Kakao/Naver). But validate against actual user signup demand if Phase 1 lands.

## Sources

**High confidence (official/project context):**
- PROJECT.md: Current codebase state, requirements, constraints, key decisions
- Sports app industry patterns: ESPN, MLB.com, Apple TV sports, Naver sports app (training data, 6-18 months stale)

**Medium confidence (training data):**
- Korean OAuth ecosystem: Kakao Talk + Naver dominance (not real-time validated)
- Fan engagement research: Multi-team following, stats interest (not Korea-specific, may differ)
- Mobile app UX patterns: Game time sensitivity, favorite persistence (general mobile UX, not sports-specific)

**Limitations:**
- No 2026 app store data (feature analysis of ESPN, MLB.com, KBO official app)
- No user interviews (KBO fan expectations, pain points with current login)
- No competitor teardown (what features are differentiated in each app)
- No engagement metrics (which features drive retention in sports apps)

---

*Research completed: 2026-03-25*
*Researcher: Claude (Phase 6: Research)*
