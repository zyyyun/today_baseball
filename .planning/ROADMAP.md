# Roadmap

**Version:** 1.0 (Authentication MVP)
**Created:** 2025-03-25
**Status:** Planning phase

---

## Milestone: v1.0 — Authentication & Personalization

**Goal:** Ship KBO fan app with full OAuth support (Google, Kakao, Naver) and favorites/preferences tied to login.

**Timeline:** 10-14 days (3 phases)

**Success Criteria:**
- [ ] All 3 OAuth providers working in production
- [ ] User can login, save favorites, switch teams, persist data across refresh
- [ ] No security vulnerabilities (state validation, token handling)
- [ ] Mobile-friendly UI
- [ ] Documented setup (provider credentials, redirect URLs)

---

## Phase Structure

### Phase 1: Authentication Foundation (Google + Auth Context)

**Goal:** Build foundational OAuth plumbing with Google as primary provider. Establish patterns for Kakao and Naver.

**Why Phase 1 matters:** Authentication is security-critical; build and test thoroughly before multi-provider complexity.

**Requirements addressed:**
- FR-AUTH-001 (Google OAuth)
- FR-PERSIST-001 (Profile persistence via localStorage)
- FR-SECURITY-001 (State parameter validation)
- FR-SECURITY-002 (Token expiry handling)
- FR-UI-001 (Login/logout UI on mypage)

**Key deliverables:**
1. AuthContext hook (useAuth) for global login state
2. OAuth callback API route (/api/auth/google/callback)
3. OAuthButton and LoginModal components
4. Profile card component (logged-in state display)
5. localStorage session management
6. Error handling + graceful token expiry
7. Security checklist: state validation, CSRF protection

**Estimated effort:** 5-7 days

**Definition of Done:**
- [ ] User can login with Google
- [ ] Profile (name, avatar) displays on mypage
- [ ] Session persists across refresh
- [ ] Logout clears session
- [ ] Token expiry handled (show message, not crash)
- [ ] State parameter present + validated
- [ ] Environment variables configured (.env.local)
- [ ] Manual testing on desktop + mobile
- [ ] Error messages user-friendly

---

### Phase 2: Kakao OAuth + Account Linking + Favorites

**Goal:** Add Kakao as second provider with email-based account linking. Integrate with favorites feature (mark highlights watched/favorite).

**Why Phase 2 matters:** Kakao is 40% of Korean market; account linking prevents duplicate accounts.

**Requirements addressed:**
- FR-AUTH-002 (Kakao OAuth with email handling)
- FR-PERSIST-002 (Team selection sync)
- FR-FAV-001 (Highlight favorites, login-gated)
- NFR-COMPAT-001 (Mobile-friendly)

**Key deliverables:**
1. Kakao OAuth callback handler (email scope, permission handling)
2. Account linking logic (same email across providers = one account)
3. Favorites infrastructure (localStorage + UI badges)
4. WatchedBadge component (shows watched/favorite state)
5. Login gate for favorites ("Login to save")
6. Multi-provider logout + session refresh

**Estimated effort:** 3-4 days

**Definition of Done:**
- [ ] User can login with Kakao
- [ ] Kakao email extracted correctly (scope handling)
- [ ] Multiple logins with same email map to one account
- [ ] User can mark highlights as favorite/watched
- [ ] Favorite list persists across refresh
- [ ] Non-logged-in users see login gate
- [ ] Logout from any provider clears all sessions
- [ ] Testing on Kakao sandbox environment

---

### Phase 3: Naver OAuth + Completion

**Goal:** Add Naver as third provider (different token strategy: 20-hour lifetime, no refresh tokens). Complete authentication feature set.

**Why Phase 3 matters:** Naver is 35% of Korean market; completes auth coverage for Korea.

**Requirements addressed:**
- FR-AUTH-003 (Naver OAuth with 20-hour token strategy)
- NFR-COMPAT-002 (Browser compatibility)
- NFR-RELIABILITY-001 (Graceful offline/error behavior)

**Key deliverables:**
1. Naver OAuth callback handler (different token handling)
2. Session refresh for Naver's expired tokens (force re-auth)
3. Multi-provider error handling (provider-specific messages)
4. Cross-provider logout synchronization
5. Final security hardening (headers, content-security-policy)
6. Comprehensive testing matrix (all providers × all scenarios)

**Estimated effort:** 2-3 days

**Definition of Done:**
- [ ] User can login with Naver
- [ ] 20-hour token expiry handled (re-auth gracefully)
- [ ] All 3 providers tested in production
- [ ] Error scenarios tested (network down, invalid token, etc.)
- [ ] UI consistent across all providers
- [ ] Security headers configured
- [ ] Documentation complete (setup, troubleshooting)
- [ ] Browser compatibility verified (Chrome, Firefox, Safari, Edge)

---

## Wave Structure (Parallelization)

**Wave 1 (Days 1-7): Foundation**
- Phase 1: Google OAuth foundation
- (Can run in parallel with Phase 1)

**Wave 2 (Days 8-11): Multi-Provider**
- Phase 2: Kakao + Account linking (depends on Phase 1 patterns)
- (Can run after Phase 1 complete)

**Wave 3 (Days 12-14): Completion**
- Phase 3: Naver + Final polish (depends on Phase 1-2 patterns)

**Granularity:** Coarse (3 phases, ~4 days each)

---

## Technical Decisions

### Stack Choice: NextAuth.js 5.x
**Rationale:** Industry standard for Next.js OAuth; handles complexity (token refresh, CSRF, session management); supports custom providers (Kakao, Naver).
**Alternative considered:** Custom OAuth implementation — rejected (higher complexity, security risk, longer timeline).
**Confidence:** HIGH (Feb 2025 standard, validate versioning March 2026).

### Session Storage: localStorage v1, Backend v1.1
**Rationale:** v1 ships fast without backend. v1.1 adds Firestore for cross-device sync.
**Security:** Acceptable risk (documented in SECURITY.md, targeted timeline for upgrade).
**Migration path:** Dual-write strategy planned for v1 → v1.1 transition.

### Account Linking: Email-Based
**Rationale:** Prevents user confusion ("Did I login with Kakao or Naver?"). Standard UX pattern.
**Alternative:** Provider-based (separate account per provider) — rejected (poor UX, support burden).

### Redirect URL Strategy
**Rationale:** Localhost development → staging → production. Each environment registered with providers.
**Risk:** Redirect URL mismatch breaks login. Mitigated by early provider credential setup + testing.

---

## Dependencies & Assumptions

### External Dependencies
- Google OAuth API (stable, always available)
- Kakao OAuth API (stable, email scope quirks documented)
- Naver OAuth API (stable, no refresh tokens — accepted design constraint)
- NextAuth.js 5.x library (v1.0 uses, future upgrades planned)

### Assumptions
1. **OAuth providers won't change APIs during v1 development** (reasonable 2-week window)
2. **User email is unique across providers** (account linking relies on this)
3. **No regulatory changes** (GDPR, CCPA) require immediate implementation (defer to v1.1)
4. **Browser localStorage always available** (private/incognito mode supported, but not PWA offline)

### Risks
- **Kakao SDK version conflicts** — Mitigation: early vendor lock testing (Phase 2 planning)
- **Naver token expiry surprises** — Mitigation: detailed Phase 3 research before implementation
- **localStorage quota exceeded** — Unlikely (favorites + team selection < 1KB), but monitor
- **OAuth provider quota limits** — Mitigation: test with staging credentials first

---

## Phase Requirements Mapping

| Requirement | Phase | Notes |
|-------------|-------|-------|
| FR-AUTH-001 (Google) | 1 | Core auth foundation |
| FR-AUTH-002 (Kakao) | 2 | Email scope handling |
| FR-AUTH-003 (Naver) | 3 | 20-hour token strategy |
| FR-PERSIST-001 | 1 | localStorage persistence |
| FR-PERSIST-002 | 2 | Team selection sync |
| FR-FAV-001 | 2 | Highlight favorites |
| FR-UI-001 | 1-3 | Mypage login UI |
| FR-SECURITY-001 | 1 | State parameter validation |
| FR-SECURITY-002 | 1 | Token expiry handling |
| NFR-SECURITY-001 | 1 | .env.local credentials |
| NFR-SECURITY-002 | 1 | Password-free only |
| NFR-PERF-001 | 1-3 | OAuth < 3s |
| NFR-COMPAT-001 | 2-3 | Mobile + browser compat |
| NFR-RELIABILITY-001 | 1-3 | Error handling |

---

## Success Metrics (Post-Shipping)

After v1.0 ships:

1. **Adoption:** 80%+ of app sessions are from logged-in users within 2 weeks
2. **Stability:** < 0.1% OAuth-related error rate in production
3. **Performance:** OAuth flow completes < 2s (p95)
4. **Retention:** Favorites feature drives 50%+ retention lift
5. **Support:** < 5% of support tickets OAuth-related (others are feature requests, bugs)

---

## Deferred to v1.1+

- Cloud database sync (Firestore/custom API)
- Push notifications
- Email verification
- Account linking UI (seamless merge for users with multiple providers)
- Two-factor authentication
- OAuth revocation (logout all devices)
- Player favorites (requires player database)
- Social features (sharing, commenting)

---

## Review & Evolution

This roadmap is fixed for v1.0 but evolves after:

1. **Phase 1 complete → Phase 2 approval**: Reassess team selection sync complexity
2. **Phase 2 complete → Phase 3 approval**: Evaluate favorites adoption + roadmap v1.1 scope
3. **v1.0 shipped → Retrospective**: Post-mortem on OAuth design, token strategy, provider choices

---

*Roadmap synthesized from research (STACK.md, ARCHITECTURE.md, FEATURES.md, PITFALLS.md) and PROJECT.md scope.*
