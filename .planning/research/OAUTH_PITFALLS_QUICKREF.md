# OAuth Pitfalls Quick Reference

**Keep this handy during Phase 1-3 OAuth implementation**

---

## Top 5 Critical Pitfalls (Don't ship without fixing)

### 1. Missing STATE Parameter (CSRF Attack)
```typescript
// WRONG:
const url = `${provider}/auth?client_id=${id}&redirect_uri=${uri}`;

// RIGHT:
const state = crypto.randomBytes(32).toString('hex');
const url = `${provider}/auth?client_id=${id}&redirect_uri=${uri}&state=${state}`;
// Store state, validate in callback
```

### 2. Unvalidated Redirect URI (Login completely broken)
```
Before Phase 1 launch, test:
[ ] http://localhost:3000/api/auth/callback ✓
[ ] http://localhost:3001/api/auth/callback ✗ (different port fails)
[ ] https://staging.example.com/api/auth/callback ✓
[ ] https://example.com/api/auth/callback ✓
```

### 3. Token Expiry Silent Failure (Users logout randomly)
```typescript
// WRONG: assume token is forever valid
const response = await api.get('/user', {
  headers: { Authorization: `Bearer ${token}` }
});

// RIGHT: handle 401 and re-auth
if (response.status === 401) {
  // Try refresh, or show "Please log in again"
}
```

### 4. Storing Tokens in localStorage (XSS Exposes All User Data)
```typescript
// WRONG:
localStorage.setItem('accessToken', token);  // Readable by any JS

// BETTER FOR V1:
localStorage.setItem('session', sessionId);  // At least don't store raw token
// Plan: use httpOnly cookies for v1.1

// BEST (if doing now):
document.cookie = `auth=${token}; httpOnly; Secure`;
```

### 5. Not Validating ID Token (Account Takeover)
```typescript
// WRONG:
const decoded = jwt.decode(idToken);  // NO verification!
const userId = decoded.sub;

// RIGHT:
const decoded = jwt.verify(idToken, publicKey, {
  algorithms: ['RS256'],
  issuer: provider.issuer,
  audience: CLIENT_ID,
});
const userId = decoded.sub;
```

---

## Provider-Specific Gotchas

### Google
```
✓ Standard OAuth 2.0
✓ Email in ID token
✓ Refresh tokens issued
! Verify: token lifetime ~1 hour
! Verify: redirect_uri exact match
```

### Kakao
```
! Email NOT in ID token (requires account_email scope)
! Requires separate permission request from user
! Response structure: userInfo.kakao_account.email
! User might deny email permission → handle null email
Example:
  const email = userInfo.kakao_account?.email || null;
```

### Naver
```
! NO refresh tokens (access token valid ~20 hours)
! Email in response.response.email, not ID token
! When token expires: force re-auth (don't refresh)
! Simpler than Google/Kakao (no refresh logic)
```

---

## Pre-Launch Checklist (Copy & Paste)

```markdown
## Phase 1: Google OAuth
- [ ] Redirect URLs tested: localhost + staging + prod
- [ ] State parameter: generated (random), validated in callback
- [ ] ID token: signature verified with Google public key
- [ ] Token expiry: handled (refresh or graceful re-auth)
- [ ] Logout: tokens cleared + session invalidated
- [ ] Error messages: user-friendly (not stack traces)
- [ ] Secrets audit: Client Secret never in code (grep results: 0)
- [ ] Manual test: full flow login → logout → login
- [ ] Code review: security checklist passed

## Phase 2: Kakao OAuth
- [ ] Kakao docs read: email scope, response format
- [ ] Email field: null-safe (`userInfo.kakao_account?.email`)
- [ ] Account linking: detect existing email, link not duplicate
- [ ] Permission UI: user can grant/deny email access
- [ ] Testing: with real Kakao account + test cases
- [ ] Manual test: linkage with existing Google user

## Phase 3: Naver OAuth
- [ ] Naver docs read: no refresh tokens, 20-hour lifetime
- [ ] Email field: null-safe, read from response.response.email
- [ ] Token expiry: 20-hour re-auth message implemented
- [ ] Account linking: works with Google/Kakao users
- [ ] Manual test: token expiry scenario
```

---

## Common Errors & Solutions

| Error | Cause | Fix |
|-------|-------|-----|
| `redirect_uri_mismatch` | Wrong callback URL in provider console | Check provider console config vs `NEXT_PUBLIC_AUTH_CALLBACK_URL` |
| `invalid_state` | State parameter mismatch (CSRF) | Verify state generation + validation logic |
| `access_denied` | User clicked "Cancel" on consent screen | Handle gracefully, don't crash |
| `invalid_grant` | Code already used or expired | Code valid for ~10min; use once only |
| User logged in, but email null | Provider didn't return email | Check scopes (Kakao: account_email), handle null |
| Token expires but app doesn't notice | Expiry check missing | Add token.exp validation before API call |
| Logout, refresh page, still logged in | Session not cleared | Verify logout endpoint clears cookies + localStorage |

---

## Token Expiry Decision Tree

```
Do you have a backend?
├─ YES: Use refresh tokens (httpOnly cookies, server-side refresh)
└─ NO (This project v1):
   ├─ Option A: Short token lifetime (15-30 min) + force re-auth
   │  └─ UX: "Session expired, please log in again"
   ├─ Option B: Plan v1.1 with backend + httpOnly cookies
   │  └─ v1: Accept short term, plan upgrade
```

**For this fan app (v1):**
Recommend **Option A:** 30-minute token lifetime, graceful re-auth message
- Simple to implement
- Acceptable UX for fan app
- Plan httpOnly + refresh for v1.1

---

## Security Red Flags (Code Review)

Search codebase for these:
```bash
grep -r "localStorage.*token" src/
grep -r "jwt.decode" src/
grep -r "CLIENT_SECRET" src/
grep -r "REFRESH_TOKEN" src/
grep -r "crypto.randomBytes" src/  # Should exist for state
```

**All results except last should be empty (or only in env files)**

---

## Testing Scenarios

### Scenario 1: CSRF Attack
```
1. Attacker creates malicious page with OAuth button
2. User clicks, approves
3. Attacker crafts URL: example.com/callback?code=attacker&state=wrong
4. Expected: state validation fails, 403 error
5. Verify: user NOT logged in as attacker
```

### Scenario 2: Token Expiry
```
1. User logs in
2. Wait for token to expire (or mock)
3. Try to access protected resource
4. Expected: graceful "session expired" message
5. Verify: can re-login without errors
```

### Scenario 3: Account Linking (Phase 2+)
```
1. User logs in with Google (email: user@example.com)
2. Log out
3. Log in with Kakao (same email: user@example.com)
4. Expected: linked to existing Google account
5. Verify: same user ID, profile picture from Google, accessed both ways
```

### Scenario 4: Provider Down
```
1. Simulate provider outage (timeout, 500 error)
2. User attempts login
3. Expected: friendly error message "Provider unreachable, try again"
4. Verify: no crash, app still responsive
```

---

## Environment Variables (Copy & Paste Template)

```env
# Google OAuth
NEXT_PUBLIC_GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx

# Kakao OAuth
NEXT_PUBLIC_KAKAO_CLIENT_ID=xxx
KAKAO_CLIENT_SECRET=xxx

# Naver OAuth
NEXT_PUBLIC_NAVER_CLIENT_ID=xxx
NAVER_CLIENT_SECRET=xxx

# Auth config
NEXT_PUBLIC_AUTH_CALLBACK_URL=http://localhost:3000/api/auth/callback
AUTH_SECRET=xxx  # For session encryption
```

---

## Monitoring Queries (Production)

```
"OAuth login errors" (last 24h)
"Provider response time" > 5s
"State validation failures"
"Token refresh failures"
"Account linking mismatches"
```

Set alerts:
- Login failure rate > 5%
- Provider response time > 5s
- State validation failures > 10

---

## Know the Flow

```
User clicks "Sign in with Google"
    ↓
Client sends: client_id, redirect_uri, scope, STATE
    ↓
Google shows consent screen
    ↓
User approves
    ↓
Google redirects: example.com/callback?code=xxx&state=yyy
    ↓
[CRITICAL] Validate state (must match what we sent)
    ↓
Exchange code for tokens: code → access_token + id_token
    ↓
[CRITICAL] Verify ID token signature
    ↓
Extract user info from ID token or userinfo endpoint
    ↓
Store token (localStorage or httpOnly cookie)
    ↓
Update app state, show logged-in UI
```

---

## Questions Before You Start

- [ ] Where will tokens be stored? (localStorage, httpOnly cookie, sessionStorage?)
- [ ] What token lifetime? (30 min, 1 hour, 24 hours?)
- [ ] Will you implement refresh tokens? (v1 no, v1.1 yes?)
- [ ] How will you validate email across providers?
- [ ] Will you allow multiple logins per user per provider? (Usually no)
- [ ] What happens if a provider is down? (Graceful fallback?)

**Answer these before Phase 1 implementation starts**

---

## Emergency: If Live Issue

```
"Users report random logouts"
→ Check token expiry handling

"Login completely broken"
→ Check redirect_uri config in provider console

"Only happens at peak times"
→ Check provider quota/rate limits

"Works on localhost, broken on staging"
→ Check environment-specific URLs and configs

"Some users can't log in with Kakao/Naver"
→ Check email scope and null-safety
```

---

## Phase Checklist Summary

### Phase 1 (Google): ~5-7 days
```
Day 1: Setup credentials, plan token strategy
Day 2-3: Implement login/logout flow
Day 4: Token expiry, error handling
Day 5: Testing + code review
Day 6-7: Fixes + launch prep
```

### Phase 2 (Kakao): ~3-4 days
```
Day 1: Read Kakao docs, setup credentials
Day 2: Implement login + email handling
Day 3: Account linking
Day 4: Testing + launch
```

### Phase 3 (Naver): ~2-3 days
```
Day 1: Setup credentials
Day 2: Implement login (no refresh logic = simpler)
Day 3: Testing + launch
```

**Total: 10-14 days for all three providers**

