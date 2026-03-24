# OAuth Pitfalls Research Summary

**Domain:** Adding OAuth 2.0 authentication to Next.js fan app
**Researched:** 2026-03-25
**Research Mode:** Pitfalls (security & implementation risks)
**Confidence:** HIGH

---

## Executive Summary

OAuth implementation is deceptively simple to start but has 16+ failure modes that cause security breaches, broken authentication, or poor user experience. This project faces specific risks from:

1. **Token management** — localStorage leaks tokens to XSS; v1 design (no backend) constrains security
2. **Multi-provider complexity** — Each of Google, Kakao, Naver behaves differently (especially Kakao email handling, Naver no-refresh-tokens)
3. **Redirect misconfiguration** — Most common reason "login doesn't work" in early stages
4. **Session/state validation** — CSRF vulnerability if state parameter skipped

The fan app's v1 constraint (localStorage + React Context, no backend) forces acceptance of lower security. This is acceptable for v1 if documented and planned for upgrade in v1.1.

---

## Key Findings

### Stack Impact
- **Next.js 15 advantage:** API routes in same origin avoid CORS complexity
- **localStorage constraint:** Requires short token lifetime (15-30 min), forces frequent re-auth for v1
- **React Context + no backend:** Cannot implement secure refresh tokens; plan migration to API route with httpOnly cookies for v1.1

### Critical Path Blockers (Before Phase 1 Launch)
1. Redirect URL testing in ALL environments (dev, staging, prod)
2. State parameter validation in OAuth callback (CSRF protection)
3. Token expiry handling (at minimum, graceful "please re-login" message)
4. Email handling per provider (Kakao requires extra scope)

### Provider-Specific Gotchas
- **Google:** Most predictable; standard OAuth 2.0 flow
- **Kakao:** Email in separate scope (`account_email`), requires permission request, response format differs
- **Naver:** No refresh tokens (access token valid 20 hours), email in response not ID token

---

## Implications for Roadmap

### Phase 1: Implement Google OAuth

**Must address before launch:**
- [ ] Redirect URLs configured and tested (localhost, staging, prod)
- [ ] State parameter generated + validated in callback
- [ ] Token expiry logic (even if just showing "session expired" message)
- [ ] Error handling for OAuth failures (network, provider down, etc.)
- [ ] Security audit: check state validation, token storage decision, CORS config

**Can defer to Phase 2:**
- Account linking across providers
- Email verification (v1: accept email from provider as-is)
- Refresh token implementation (v1: require re-auth after 30-60 min)

**Tests before Phase 1 launch:**
```
[ ] Manual test: OAuth flow from login → consent → callback → logged in
[ ] Redirect URL mismatch: change localhost port, verify error is clear
[ ] CORS: test with frontend on different domain (if not same-origin)
[ ] Token expiry: wait past token lifetime, verify graceful handling
[ ] Logout: verify tokens cleared and session invalidated
```

---

### Phase 2: Add Kakao OAuth

**Must address before adding Kakao:**
- [ ] Read Kakao OAuth documentation (email scope, response format)
- [ ] Email field handling: `userInfo.email || userInfo.kakao_account?.email`
- [ ] Permission request UI: Kakao requires explicit email permission
- [ ] Account linking: detect existing account by email, link instead of duplicate
- [ ] Testing: use real Kakao test account, verify email is returned

**Watch for:**
- Email missing until user grants permission (handle gracefully)
- Response structure differs from Google (nested objects)

---

### Phase 3: Add Naver OAuth

**Must address before adding Naver:**
- [ ] Naver doesn't issue refresh tokens — plan 20-hour re-auth strategy
- [ ] Email location: read from response, not ID token
- [ ] Account linking with existing Google/Kakao users
- [ ] No refresh token means simpler session management for v1 (token = session)

**Trade-off:** Naver's lack of refresh tokens actually simplifies v1 (no refresh logic needed), but forces re-auth more frequently

---

## Risk Assessment by Severity

| Risk | Severity | Phase | Mitigation |
|------|----------|-------|-----------|
| Token expiry without handling | HIGH | Phase 1 | Implement token refresh or accept 30-min re-auth |
| Redirect URL mismatch | HIGH | Phase 1 | Test in all environments before launch |
| State parameter CSRF | CRITICAL | Phase 1 | Non-negotiable; use library or explicit validation |
| localStorage token exposure | MEDIUM | Phase 1 | Accept for v1, document risk, plan httpOnly for v1.1 |
| Kakao email missing | MEDIUM | Phase 2 | Verify scope + nullable field handling |
| Naver refresh token absence | MEDIUM | Phase 3 | Re-auth after 20 hrs, simpler than Google/Kakao |
| Account deduplication | MEDIUM | Phase 2 | Implement email-based linking before Phase 2 launch |
| Session lingering on logout | LOW | Phase 1 | Must properly clear tokens/cookies |
| CORS misconfiguration | MEDIUM | Phase 1 | Test cross-origin if frontend/API split |

---

## Tests to Implement Before Each Phase

### Before Phase 1 Launch (Google OAuth)
```
Manual testing:
[ ] Test OAuth flow: login → consent → redirect → logged in state
[ ] Test redirect URL mismatch (use wrong port, verify error)
[ ] Test logout: verify tokens gone, session cleared
[ ] Test token expiry: wait 1hr+ (or manually expire), verify re-auth needed
[ ] Network failure: kill provider during flow, verify graceful error
[ ] CORS test (if frontend/API separate): verify headers correct

Code review:
[ ] State parameter generated (random, crypto-safe)
[ ] State validated in callback handler
[ ] Error messages user-friendly
[ ] Tokens not logged (grep for token in console output)
[ ] No hardcoded provider credentials (all env vars)
```

### Before Phase 2 Launch (Kakao OAuth)
```
[ ] Kakao OAuth response parsing: verify email field handling
[ ] Permission request UI: test that user can grant/deny email access
[ ] Account linking: test user with existing Google account, link instead of duplicate
[ ] Email field nullable: test with account that didn't grant email permission
[ ] Multiple logins: test logout/login cycle with same Kakao account

Kakao-specific:
[ ] Verify Kakao scope: profile, account_email
[ ] Test with real Kakao account (test account from Kakao console)
[ ] Response structure: log and inspect userInfo object from Kakao
```

### Before Phase 3 Launch (Naver OAuth)
```
[ ] Naver token structure: verify no refresh_token, access_token only
[ ] Token lifetime: verify access token valid for ~20 hrs
[ ] Re-auth flow: test after token expires (or mock expiry)
[ ] Email field location: verify read from correct path in response
[ ] Account linking: test with existing Google/Kakao user

Naver-specific:
[ ] Test with real Naver account (test account from Naver console)
[ ] Verify response format (email in .email, not ID token)
```

---

## Roadmap Phase Structure Recommendations

Based on pitfall research, recommend this phase structure:

1. **Phase 1: Google OAuth Foundation**
   - Implement core OAuth flow with Google (most stable provider)
   - Establish token handling pattern (even if localStorage for v1)
   - Build state validation + error handling framework
   - Deploy with comprehensive tests
   - **Output:** Secure, tested OAuth flow ready for multi-provider expansion

2. **Phase 2: Kakao OAuth + Account Linking**
   - Add Kakao as second provider
   - Implement email-based account linking
   - Handle Kakao-specific quirks (email scope, response format)
   - Build UI for "Sign up" vs "Link account"
   - **Output:** Two providers working, account linking working

3. **Phase 3: Naver OAuth + Completion**
   - Add Naver as third provider
   - Handle Naver's 20-hour token lifetime
   - Finalize multi-provider logout
   - Full user testing across all three providers
   - **Output:** All three providers working, user feedback loop

4. **Phase 4: Security Hardening (v1.1 planning)**
   - Plan upgrade to httpOnly cookies + API route proxy
   - Implement email verification (if user-critical)
   - Implement session invalidation (logout everywhere)
   - Database schema for user/session storage
   - **Output:** Roadmap for v1.1 security improvements

---

## Research Confidence

| Area | Confidence | Basis |
|------|------------|-------|
| Token expiry pitfall | HIGH | OAuth 2.0 RFC 6749, established pattern |
| Redirect URL mismatch | HIGH | Consistent across all OAuth providers |
| State parameter CSRF | HIGH | OAuth security best practices (RFC 6749) |
| localStorage risk | HIGH | Web security standards (OWASP) |
| Kakao email handling | MEDIUM-HIGH | Kakao docs + developer experience |
| Naver no-refresh | MEDIUM-HIGH | Naver docs + developer experience |
| Multi-provider dedup | HIGH | Common pattern in multi-social apps |
| Provider quotas | MEDIUM | Based on provider docs, varies by tier |

**Confidence is HIGH for security/standard pitfalls, MEDIUM for provider-specific quirks** (recommend verification with test accounts).

---

## Gaps and Assumptions

- **Assumption:** Fan app expects <10K DAU in v1 (doesn't hit provider quotas)
- **Assumption:** localStorage acceptable for v1 (user data non-critical)
- **Gap:** Specific quota limits for Google/Kakao/Naver (need verification in each provider console)
- **Gap:** Whether team wants email verification (deferred, but affects Phase 2 timeline)
- **Gap:** Mobile app plan (affects redirect URL strategy if mobile added later)

---

## Next Steps for Phase 1 Planning

1. **Create test accounts** for each provider (Google, Kakao, Naver)
2. **Document OAuth credential setup** per provider
3. **Decide token storage strategy** for v1 (accept localStorage risk? or build API proxy now?)
4. **Create checklist** of pitfalls-based tests before launch
5. **Review project decision:** httpOnly cookies now, or migrate after v1?

---

## Files Generated

- `.planning/research/PITFALLS.md` — Detailed pitfall analysis with prevention strategies
- This summary file — Roadmap implications and phase structure recommendations

