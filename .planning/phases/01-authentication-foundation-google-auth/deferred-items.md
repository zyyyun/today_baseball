# Deferred Items

## Pre-existing Build Errors (Out of Scope for Plan 01-01)

These errors existed before Plan 01-01 execution. They are in files not modified by this plan.

### ESLint / TypeScript Errors

- `src/app/api/youtube/route.ts`: unused vars, `any` types (lines 22, 103, 142, 162, 163)
- `src/app/highlights/page.tsx`: unused `useCallback` import (line 3)
- `src/constants/teams.ts`: `let` should be `const` (line 107)
- `src/lib/kbo-data.ts`: `any` types (lines 31, 176, 271, 367)

These should be addressed in a dedicated cleanup task or as part of general code quality improvements.
