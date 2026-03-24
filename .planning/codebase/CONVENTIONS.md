# Code Conventions

## File & Directory Naming
- Files: `kebab-case` (e.g., `game-card.tsx`, `team-context.tsx`, `kbo-data.ts`)
- Components: PascalCase function names in kebab-case files
- Pages: `page.tsx` (Next.js App Router convention)
- API routes: `route.ts`

## Component Patterns
- All components use `export default function ComponentName()` (named default exports)
- Client components explicitly declare `"use client"` at top
- Server components (pages that don't need interactivity) omit the directive
- Props typed inline with TypeScript interfaces or destructured inline
- No class components — all functional

## Import Order Pattern
1. React/Next.js built-ins
2. External libraries (lucide-react, etc.)
3. Internal aliases (`@/contexts/`, `@/components/`, `@/lib/`, `@/types`, `@/constants/`)

## TypeScript Patterns
- Interfaces preferred over types for object shapes
- `type` keyword used for imports: `import type { ... }`
- Strict mode enabled
- Optional fields use `?` suffix
- Union string literals for enums (e.g., `"scheduled" | "live" | "finished"`)

## State Management
- React Context + useState for global state (team selection)
- localStorage for persistence (selectedTeam, favoriteTeams)
- Local component state with useState for UI state

## Styling Patterns
- Tailwind CSS utility classes only (no CSS modules, no styled-components)
- Dynamic colors via inline `style={{ backgroundColor: team.color }}`
- Responsive design with `md:` and `lg:` breakpoint prefixes
- `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8` as standard page container

## Naming Conventions
- React hooks: `useX` pattern (e.g., `useTeam`, `usePathname`)
- Event handlers: `handleX` prefix (e.g., `handleSetSelectedTeam`)
- Boolean state: descriptive past tense or `is/has` prefix (e.g., `loading`, `apiError`)
