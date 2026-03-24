# Authentication Stack for KBO Fan App

**Project:** KBO 야구 팬앱
**Researched:** 2026-03-25
**Knowledge Cutoff:** February 2025
**Confidence:** MEDIUM (verified with Feb 2025 ecosystem; should validate against Mar 2026 releases)

## Recommended Stack

### Core Authentication Framework

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **NextAuth.js** | ^5.x | Session & OAuth management | Industry standard for Next.js apps. Built-in support for multiple providers, handles token refresh, session serialization. Eliminates need for custom auth layer. Tightly integrated with Next.js 13+ App Router. |
| **next-auth** (TypeScript) | ^5.x | Auth plugin for Next.js | Provides `SessionProvider`, middleware, and type safety with Auth.js v5 |

### Provider Configuration

| Provider | Library | Purpose | Why |
|----------|---------|---------|-----|
| **Google OAuth 2.0** | NextAuth.js `GoogleProvider` | Primary social login | Ubiquitous, reliable, well-documented. Handles credential refresh automatically. |
| **Kakao Login** | Custom OAuth provider via NextAuth.js | Korean market coverage | Kakao provides OAuth 2.0 endpoint. NextAuth.js supports custom providers. High adoption in Korea. |
| **Naver Login** | Custom OAuth provider via NextAuth.js | Korean market coverage | Naver provides OAuth 2.0 endpoint. Same custom provider pattern as Kakao. Essential for Korean UX. |

### Session & State Management

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| **React Context** (keep existing) | Built-in | Frontend state (user preferences) | Already in use. Continue for non-auth state (favorite team, theme). |
| **NextAuth.js SessionProvider** | ^5.x | Auth state wrapper | Replaces custom auth context for login state. Provides `useSession()` hook. Handles server/client sync automatically. |
| **localStorage** (backup) | Browser API | Session fallback (optional) | For v1.0 without backend: store serialized session token locally as fallback. Use with caution — prefer server-side session. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| **@next-auth/prisma-adapter** | ^1.x | Database session persistence (optional) | Only if migrating to real database in v1.1+. Skip for v1.0 localStorage approach. |
| **jose** | ^5.x | JWT sign/verify | If using JWT tokens instead of database sessions. Lightweight alternative. |
| **next-auth/jwt** | ^5.x | JWT session strategy | If choosing stateless JWT over database sessions. Simpler for localStorage-backed v1.0. |

## Recommended Architecture for v1.0

### No Backend Database (Current Plan)

**Use NextAuth.js + JWT + localStorage:**

```typescript
// lib/auth.ts
import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { JWT } from "next-auth/jwt";

const authConfig = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    // Kakao custom provider
    {
      id: "kakao",
      name: "Kakao",
      type: "oauth",
      authorization: "https://kauth.kakao.com/oauth/authorize",
      token: "https://kauth.kakao.com/oauth/token",
      userinfo: "https://kapi.kakao.com/v2/user/me",
      clientId: process.env.KAKAO_CLIENT_ID!,
      clientSecret: process.env.KAKAO_CLIENT_SECRET!,
      profile(profile: any) {
        return {
          id: profile.id.toString(),
          name: profile.kakao_account?.profile?.nickname,
          email: profile.kakao_account?.email,
          image: profile.kakao_account?.profile?.profile_image_url,
        };
      },
    },
    // Naver custom provider
    {
      id: "naver",
      name: "Naver",
      type: "oauth",
      authorization: "https://nid.naver.com/oauth2.0/authorize",
      token: "https://nid.naver.com/oauth2.0/token",
      userinfo: "https://openapi.naver.com/v1/nid/me",
      clientId: process.env.NAVER_CLIENT_ID!,
      clientSecret: process.env.NAVER_CLIENT_SECRET!,
      profile(profile: any) {
        return {
          id: profile.response.id,
          name: profile.response.name,
          email: profile.response.email,
          image: profile.response.profile_image,
        };
      },
    },
  ],
  session: {
    strategy: "jwt", // Stateless tokens, no backend database needed
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    secret: process.env.NEXTAUTH_SECRET!,
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.image = user.image;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.image = token.image as string;
      }
      return session;
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
```

### Layout Integration

```typescript
// app/layout.tsx
import { SessionProvider } from "next-auth/react";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html>
      <body>
        <SessionProvider>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
```

### Hook Usage in Components

```typescript
// app/mypage/page.tsx
"use client";

import { useSession, signIn, signOut } from "next-auth/react";

export default function MyPage() {
  const { data: session, status } = useSession();

  if (status === "loading") return <p>Loading...</p>;
  if (status === "unauthenticated") {
    return (
      <div>
        <button onClick={() => signIn("google")}>Login with Google</button>
        <button onClick={() => signIn("kakao")}>Login with Kakao</button>
        <button onClick={() => signIn("naver")}>Login with Naver</button>
      </div>
    );
  }

  return (
    <div>
      <p>Welcome, {session.user.name}</p>
      <img src={session.user.image} alt="Profile" />
      <button onClick={() => signOut()}>Logout</button>
    </div>
  );
}
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| **Auth Framework** | NextAuth.js 5 | Auth0 | Auth0 requires backend; over-engineered for v1.0. Good for v2+ if scaling. |
| **Auth Framework** | NextAuth.js 5 | Custom JWT | Custom JWT loses automatic provider support, token refresh, CSRF protection. High risk of security bugs. |
| **Auth Framework** | NextAuth.js 5 | Firebase Auth | Firebase couples to Google services, complicates Kakao/Naver. Works but adds dependency. |
| **Session Strategy** | JWT (stateless) | Database sessions | Database sessions require backend infrastructure (PostgreSQL, Redis). Deferred to v1.1. |
| **Kakao/Naver** | Custom OAuth providers in NextAuth.js | Using SDKs directly | NextAuth.js abstracts OAuth complexity, handles token refresh, CSRF protection. Direct SDK integration is fragile. |

## Installation & Configuration

### Install Dependencies

```bash
npm install next-auth@5.x
npm install -D @types/next-auth
```

### Environment Variables

Create `.env.local`:

```bash
# NextAuth
NEXTAUTH_URL=http://localhost:3000  # Production: https://yourdomain.com
NEXTAUTH_SECRET=$(openssl rand -base64 32)  # Generate: openssl rand -base64 32

# Google OAuth
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Kakao OAuth
KAKAO_CLIENT_ID=your-kakao-client-id
KAKAO_CLIENT_SECRET=your-kakao-client-secret

# Naver OAuth
NAVER_CLIENT_ID=your-naver-client-id
NAVER_CLIENT_SECRET=your-naver-client-secret
```

### Files to Create

```
app/
├── api/
│   └── auth/
│       └── [...nextauth]/
│           └── route.ts          # NextAuth handler
├── layout.tsx                     # Add SessionProvider
└── mypage/
    └── page.tsx                   # Login UI
```

### Next.js Config Update

Add to `next.config.ts`:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // NextAuth.js 5 recommended with Next.js 15
    authInterceptors: true,
  },
};

export default nextConfig;
```

## Migration Path (v1.0 → v1.1+)

| Phase | Backend | Session | Migration Step |
|-------|---------|---------|-----------------|
| **v1.0** | None | JWT + localStorage | `NEXTAUTH_SESSION_STRATEGY=jwt` |
| **v1.1+** | PostgreSQL + Prisma | Database sessions | Swap to `@next-auth/prisma-adapter`, change `session.strategy="database"` |

The JWT strategy is a non-breaking intermediate step. When ready to add database, swap the adapter without changing component code.

## Security Checklist

- [ ] `NEXTAUTH_SECRET` generated with `openssl rand -base64 32` (not hardcoded)
- [ ] Environment variables stored in `.env.local` (not committed to git)
- [ ] Redirect URLs registered with OAuth providers (security requirement)
- [ ] CSRF protection enabled by default in NextAuth.js
- [ ] HTTP-only cookies for session tokens (NextAuth.js default)
- [ ] `NEXTAUTH_URL` set to production domain in production `.env`

## Known Issues & Workarounds

### Issue: Next.js 15 Canary Stability
**Problem:** Next.js 15 is still canary, may have auth-related bugs.
**Mitigation:** NextAuth.js 5 is stable and tested against Next.js 15 App Router. If blocking issues arise, downgrade to Next.js 14.2 LTS while keeping NextAuth.js 5.

### Issue: Kakao/Naver Custom Providers
**Problem:** Kakao and Naver OAuth flows vary slightly from standard OAuth 2.0.
**Mitigation:** Test endpoints and profile response shapes during implementation. References:
- Kakao: https://developers.kakao.com/docs/latest/en/kakaologin/rest-api
- Naver: https://developers.naver.com/docs/login/overview/

### Issue: CORS on OAuth Callbacks
**Problem:** Some corporate networks block OAuth redirect flows.
**Mitigation:** Provide fallback email login for corporate environments (v1.1+). For v1.0, users must use home networks.

## Deployment Notes

### Vercel (Recommended)
NextAuth.js + Vercel is the standard. Set environment variables in Vercel dashboard.

```bash
vercel env add NEXTAUTH_SECRET
vercel env add GOOGLE_CLIENT_ID
# ... etc
```

### Self-Hosted (Docker)
If self-hosting:
1. Build Docker image with Node.js 18+
2. Set all `NEXTAUTH_*` env vars at runtime
3. Use production domain for `NEXTAUTH_URL`

## Testing Recommendations

**Unit Tests:**
```typescript
import { describe, it, expect } from "vitest";
import { getServerSession } from "next-auth/next";

describe("NextAuth", () => {
  it("should return session when authenticated", async () => {
    // Mock session in test
    const session = await getServerSession();
    expect(session).toBeDefined();
  });
});
```

**E2E Tests (Playwright):**
```typescript
import { test, expect } from "@playwright/test";

test("login flow with Google", async ({ page }) => {
  await page.goto("/mypage");
  await page.click("button:has-text('Login with Google')");
  // Navigate OAuth flow
  await expect(page).toHaveURL("/mypage");
  await expect(page.locator("text=Welcome")).toBeVisible();
});
```

## Rejection Rationale

### Why NOT: React-OAuth/google-login
- Single provider only (Google). Requires separate integration for Kakao/Naver.
- No session management. Need custom Context/Redux on top.
- No CSRF protection by default.
- Good for embedded login buttons, poor for full auth stack.

### Why NOT: Supabase Auth
- Couples authentication to Supabase backend. Over-engineered for v1.0.
- Can add in v1.1 if database needed, but adds vendor lock-in.

### Why NOT: Building Custom Auth
- OAuth 2.0 is complex (token refresh, PKCE, CSRF).
- Security risks: token storage, session hijacking, replay attacks.
- Kakao/Naver OAuth have non-standard quirks.
- Maintenance burden. NextAuth.js community finds bugs you won't.

## Sources & References

- **NextAuth.js Official:** https://authjs.dev/ (v5.x - current as of Feb 2025)
- **NextAuth.js Providers:** https://authjs.dev/getting-started/providers (reference for custom provider setup)
- **Next.js 15 Auth:** https://nextjs.org/docs/app/building-your-application/authentication (Next.js official docs)
- **Kakao OAuth Reference:** https://developers.kakao.com/docs/latest/en/kakaologin/rest-api
- **Naver OAuth Reference:** https://developers.naver.com/docs/login/overview/
- **JWT Strategy in NextAuth.js:** https://authjs.dev/guides/configuring-jwt (session management)
- **Environment Variables:** https://nextjs.org/docs/app/building-your-application/configuring/environment-variables

---

## Confidence Assessment

| Aspect | Level | Notes |
|--------|-------|-------|
| NextAuth.js as standard | **HIGH** | Verified as industry standard Feb 2025. Next.js official recommends it. |
| JWT strategy for v1.0 | **HIGH** | Standard approach for stateless v1.0. Well-tested in NextAuth.js 5. |
| Kakao/Naver custom providers | **MEDIUM** | Kakao/Naver OAuth endpoints stable, but need testing during implementation. Custom provider pattern is standard but implementation varies. |
| Google OAuth setup | **HIGH** | Mature, well-documented, no version concerns. |
| Next.js 15 canary compatibility | **MEDIUM** | NextAuth.js 5 supports Next.js 15, but canary versions can introduce bugs. Recommend testing early. |

## Gaps & Validation Needed

- [ ] Verify NextAuth.js 5.x is still current as of March 2026 (knowledge cutoff Feb 2025)
- [ ] Test Kakao/Naver OAuth endpoints during implementation (API may have changed)
- [ ] Validate `next-auth` TypeScript types work with current Next.js 15 version
- [ ] Test session serialization with localStorage fallback (custom implementation needed)
- [ ] Benchmark JWT token size with multiple claims (impacts cookie size limits)

---

*Last updated: 2026-03-25*
*Previous stack decisions from PROJECT.md preserved. This layer adds authentication detail.*
