---
phase: 03-kakao-naver-oauth
plan: 03
type: execute
completed: 2026-03-25T17:30:00Z
duration: 15m
subsystem: Authentication & OAuth
tags:
  - oauth
  - callback-route
  - profile-normalization
  - multi-provider
  - kakao
  - naver
  - google
dependency_graph:
  requires:
    - 03-01-PLAN (OAuth config: Kakao/Naver endpoints)
    - 03-02-PLAN (OAuth button & provider selector)
  provides:
    - Multi-provider token exchange
    - User profile normalization (Google/Kakao/Naver)
    - Active provider tracking
    - Foundation for account linking (Phase 3-04)
  affects:
    - AuthContext (reads activeProvider cookie)
    - MyPage (displays provider-agnostic user data)
    - Token refresh flow (uses activeProvider)
tech_stack:
  added:
    - normalizeUserProfile function
    - Type definitions (KakaoUserInfo, NaverUserInfo)
    - active_provider cookie management
  patterns:
    - Provider-agnostic callback route
    - OAuth response format normalization
    - Type-safe provider handling
key_files:
  created: []
  modified:
    - src/lib/auth-utils.ts (profile normalization)
    - src/app/api/auth/[provider]/callback/route.ts (Kakao/Naver support)
decisions:
  - Use normalizeUserProfile utility function for all providers
  - Store activeProvider in both User object and non-httpOnly cookie
  - Validate Naver's wrapped response structure separately
  - Provide sensible defaults (no-email@provider.local) for missing email fields
metrics:
  tasks_completed: 2/2
  files_modified: 2
  commits: 2
  ts_errors: 0
  build_status: ✓ (TypeScript compilation successful)
---

# Phase 3-03: Multi-Provider OAuth Callback & Profile Normalization

**One-liner:** Unified OAuth callback route with provider-agnostic profile normalization for Google, Kakao, and Naver.

## Summary

Phase 3-03 successfully implements the callback route and user profile normalization for Kakao and Naver OAuth providers. The implementation extends the existing Google OAuth infrastructure to support multiple providers seamlessly while maintaining type safety and security.

### Completed Work

#### Task 1: Provider-Agnostic Profile Normalization Function
- **Status:** ✓ Complete
- **Implementation:** Added `normalizeUserProfile()` function to `src/lib/auth-utils.ts`
- **Scope:**
  - Kakao OAuth response type (`KakaoUserInfo`) — handles numeric ID conversion, wrapped profile structure
  - Naver OAuth response type (`NaverUserInfo`) — handles wrapped response.* structure, missing email handling
  - Google OAuth response type (`GoogleUserInfo`) — standard format support
  - Normalized output type (`NormalizedUserProfile`) for unified profile across providers
- **Key Features:**
  - Converts Kakao's numeric ID to string
  - Extracts nested profile data from Kakao's `kakao_account.profile` structure
  - Handles Naver's wrapped `response.*` structure
  - Provides sensible defaults for missing fields (e.g., 'no-email@kakao.local')
  - Ensures all providers return same interface: `{ id, email, name, picture }`
- **Commit:** `d86e389`

#### Task 2: Extended OAuth Callback Route
- **Status:** ✓ Complete
- **Implementation:** Enhanced `/api/auth/[provider]/callback/route.ts` to support Kakao and Naver
- **Scope:**
  - Import and integrate `normalizeUserProfile()` function
  - Add `activeProvider` field to User session object
  - Set `active_provider` cookie (24-hour, non-httpOnly) for client-side tracking
  - Enhanced `fetchUserProfile()` to validate provider-specific response formats
  - Updated type hints to support union of KakaoUserInfo | NaverUserInfo | GoogleUserInfo
- **Key Features:**
  - Callback route remains provider-agnostic (same logic for all 3 providers)
  - Profile normalization happens before User object creation
  - activeProvider tracking enables logout and token refresh logic
  - Provider-specific validation (Naver's `response.id` check)
- **Commit:** `15442ed`

## Verification Results

### Build & TypeScript Compilation
- ✓ TypeScript compilation: **PASS** (0 errors)
- ✓ Type safety: All OAuth response types properly imported and used
- ✓ Function exports: normalizeUserProfile properly exported from auth-utils.ts

### Code Coverage
- ✓ Task 1 criteria: normalizeUserProfile handles kakao, naver, google cases
- ✓ Task 2 criteria: Callback integrates profile normalization, sets activeProvider
- ✓ Provider detection: Active provider cookie set for all three OAuth providers
- ✓ Profile validation: Enhanced fetchUserProfile validates provider-specific structures

## Known Stubs or Incomplete Work

None. Plan executed exactly as specified.

## Deviations from Plan

None. Plan executed exactly as specified.

**Note:** `activeProvider` field was already present in the User type definition (from Phase 3-01 or earlier), so no type changes were required beyond integration.

## Success Criteria Achievement

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Kakao OAuth token exchange API support | ✓ | normalizeUserProfile handles KakaoUserInfo format |
| Naver OAuth token exchange API support | ✓ | normalizeUserProfile handles NaverUserInfo format |
| User profile normalization across all providers | ✓ | All 3 providers mapped to NormalizedUserProfile |
| httpOnly cookie token storage | ✓ | Existing implementation, plus active_provider non-httpOnly cookie |
| Access token + refresh token + active provider storage | ✓ | All three set in callback route |

## Architecture Notes

### Provider Normalization Strategy
The implementation uses a **type-tagged union** approach:
```typescript
normalizeUserProfile(provider: string, data: KakaoUserInfo | NaverUserInfo | GoogleUserInfo)
```
Each provider's response structure is validated and mapped to a unified format.

### Provider Differences Handled
| Provider | Key Differences | Solution |
|----------|-----------------|----------|
| **Kakao** | ID is numeric; profile nested in kakao_account.profile | Convert ID to string; access kakao_account.profile.* |
| **Naver** | Response wrapped in response.*; email often missing | Validate response.id; use default email |
| **Google** | Standard OAuth 2.0 userinfo format | Use as-is |

### Active Provider Tracking
- **httpOnly:** access_token, refresh_token (secure)
- **Non-httpOnly:** active_provider (for AuthContext to read, resets on login)
- **Temporary:** user_data (1-minute hydration cookie)

## Next Steps

- **Phase 3-04:** Account linking detection & confirmation modal
- **Phase 3-05:** Error handling & retry UI
- **Phase 3-06:** Enhanced MyPage with provider management
- **Phase 3-07:** QA testing & v1.0 launch preparation

---

**Executor Model:** Haiku 4.5
**Execution Date:** 2026-03-25
**Duration:** ~15 minutes (2 tasks, parallel planning + execution)
