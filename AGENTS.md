<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

- Pages Router docs: `node_modules/next/dist/docs/02-pages/`
- API reference: `node_modules/next/dist/docs/02-pages/04-api-reference/`
- Architecture: `node_modules/next/dist/docs/03-architecture/`
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:project-stack -->

# Project Stack

- Next.js 16 (Pages Router) with TypeScript
- React 19 with React Compiler (babel-plugin-react-compiler)
- Tailwind CSS v4 via @tailwindcss/postcss
- Supabase (Postgres database + Supabase Storage for images)
- ESLint 9 with eslint-config-next
<!-- END:project-stack -->

<!-- BEGIN:architecture-principles -->

# Architecture Principles

## UI Architecture — Atomic Design

Organize all UI components using Atomic Design methodology in `src/components/`:

```
src/components/
├── atoms/          # Smallest building blocks — Button, Input, Badge, Label, Image
├── molecules/      # Combinations of atoms — SearchInput, StatusBadge, PriceDisplay, FormField
├── organisms/      # Complex UI sections — ProductCard, ProductForm, ImageUploader, SearchFilterBar, CategoryManager
├── templates/      # Page-level layouts — CatalogTemplate, ProductDetailTemplate, FormTemplate
└── index.ts        # Barrel exports
```

- Atoms: Single HTML element wrappers with styling. No business logic, no data fetching.
- Molecules: Combine 2-3 atoms into a reusable unit. Still no business logic.
- Organisms: Combine molecules/atoms into meaningful UI sections. May accept callbacks but do NOT fetch data themselves.
- Templates: Define page structure and layout slots. Pages pass data into templates.
- All components at every level must be PURE — they receive data via props and emit events via callbacks. No direct API calls, no Supabase imports, no side effects inside components.

## Business Logic Architecture — Layered (in `src/core/`)

All business logic lives in `src/core/` using a layered architecture:

```
src/core/
├── domain/             # Layer 1: Domain types, enums, validation (ZERO dependencies)
│   ├── types.ts
│   └── validation.ts
├── repositories/       # Layer 2: Data access interfaces + implementations
│   ├── interfaces.ts   # Abstract interfaces only (no Supabase imports)
│   ├── SupabaseCategoryRepository.ts
│   ├── SupabaseProductRepository.ts
│   └── SupabaseImageRepository.ts
├── services/           # Layer 3: Business logic / use cases (depends on interfaces, NOT implementations)
│   ├── CategoryService.ts
│   ├── ProductService.ts
│   └── ImageService.ts
└── infrastructure/     # Layer 4: External integrations (Supabase client, config)
    └── supabaseClient.ts
```

- Domain layer has ZERO imports from other layers
- Repository interfaces define contracts — implementations are injected
- Services depend on repository INTERFACES, never on concrete implementations
- Infrastructure provides concrete implementations and wiring

## SOLID Principles — Enforced

1. **Single Responsibility**: Each file/class/function does ONE thing. A repository handles data access. A service handles business rules. A component renders UI.
2. **Open/Closed**: Use interfaces and composition to extend behavior. Never modify existing working code to add new features — extend through new implementations.
3. **Liskov Substitution**: Any repository implementation can replace another if it satisfies the interface. Tests should work with mock repositories.
4. **Interface Segregation**: Keep interfaces small and focused. `ICategoryRepository` is separate from `IProductRepository`. Don't create god-interfaces.
5. **Dependency Inversion**: High-level modules (services, API routes) depend on ABSTRACTIONS (interfaces), not on concrete implementations (Supabase classes). Inject dependencies — never instantiate repositories directly inside services or API routes.

## Dependency Injection Pattern

```typescript
// CORRECT — API route creates concrete impl and injects into service
const repository = new SupabaseProductRepository(supabaseClient);
const service = new ProductService(repository);
const result = await service.createProduct(input);

// WRONG — service imports and creates its own repository
import { SupabaseProductRepository } from "../repositories/SupabaseProductRepository";
class ProductService {
  private repo = new SupabaseProductRepository(); // ❌ tight coupling
}
```

## Loose Coupling Rules

- Components NEVER import from `src/core/` directly — they receive data as props
- API routes are the ONLY place where concrete implementations are wired together
- Services NEVER import concrete repository classes — they accept interfaces via constructor
- No circular dependencies between layers
- Future modules (WhatsApp, shipping, payments) should be able to use the same services/repositories without touching existing code

## Code Hygiene

- When creating new code or refactoring, ALWAYS remove old unused code — dead imports, unused functions, orphaned files
- Never leave commented-out code in the codebase
- Use descriptive, self-documenting names for everything:
  - Variables: `availableProductCount` not `cnt` or `n`
  - Functions: `findProductsByCategory` not `getProducts` or `fetch`
  - Components: `ProductAvailabilityBadge` not `Badge` or `StatusTag`
  - Interfaces: `IProductRepository` not `IRepo`
  - Types: `CreateProductInput` not `ProductData` or `Input`
  - Files: `SupabaseCategoryRepository.ts` not `catRepo.ts`
- Names should reveal intent — a reader should understand what something does without reading the implementation
<!-- END:architecture-principles -->

<!-- BEGIN:coding-best-practices -->

# Coding Best Practices

## TypeScript

- Use strict TypeScript — no `any` types unless absolutely unavoidable
- Define explicit return types for all exported functions
- Use `interface` for object shapes, `type` for unions/intersections
- Prefer `unknown` over `any` for untyped external data, then narrow with validation

## React & Components (Atomic Design)

- React 19 + React Compiler is active — do NOT use `useMemo`, `useCallback`, or `React.memo` manually; the compiler handles memoization
- Use functional components only — no class components
- ALL components must be PURE — props in, JSX out, callbacks for events. No data fetching inside components.
- Keep components small and focused — one responsibility per component
- Co-locate component-specific types in the same file
- Use semantic HTML elements (`<main>`, `<nav>`, `<section>`, `<article>`, `<button>`) for accessibility
- All interactive elements must be keyboard accessible
- Images must have meaningful `alt` text
- Data binding happens at the PAGE level (`src/pages/`) — pages fetch data and pass it down as props through templates → organisms → molecules → atoms

## Next.js Pages Router

- Pages go in `src/pages/`, API routes in `src/pages/api/`
- Use `getServerSideProps` for data that must be fresh on every request
- Use `getStaticProps` + `getStaticPaths` for data that can be pre-rendered
- API routes should validate request method and body before processing
- API routes must return consistent JSON error responses with appropriate HTTP status codes
- Use `next/image` for optimized image rendering
- Use `next/link` for client-side navigation

## Supabase

- Never expose the Supabase service role key on the client side
- Use `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for client-side access
- Use `SUPABASE_SERVICE_ROLE_KEY` only in API routes (server-side)
- Always handle Supabase errors — check for `error` in the response before using `data`
- Use Row Level Security (RLS) policies where appropriate
- Use Supabase Storage for file uploads — never store files in the database

## Tailwind CSS v4

- Use Tailwind utility classes for styling — avoid custom CSS unless necessary
- Use responsive prefixes (`sm:`, `md:`, `lg:`) for mobile-first responsive design
- Keep class lists readable — extract to component variables if they get long

## API Design

- RESTful conventions: GET for reads, POST for creates, PUT for full updates, PATCH for partial updates, DELETE for removals
- Validate all inputs on the server side — never trust client data
- Return structured error responses: `{ error: string, code: string, details?: string[] }`
- Use appropriate HTTP status codes: 200, 201, 400, 404, 500

## Code Organization

- Domain types and validation in `src/core/domain/` (zero external dependencies)
- Repository interfaces in `src/core/repositories/interfaces.ts` (depend only on domain)
- Repository implementations in `src/core/repositories/` (depend on interfaces + infrastructure)
- Services in `src/core/services/` (depend on repository INTERFACES only — dependency inversion)
- Infrastructure (Supabase client) in `src/core/infrastructure/`
- UI components in `src/components/` using Atomic Design (atoms → molecules → organisms → templates)
- Pages in `src/pages/` — the ONLY place where data fetching and dependency wiring happens
- Keep business logic out of components and API routes — use the service layer
- When refactoring or adding features, ALWAYS clean up unused code, imports, and files

## Error Handling

- Never swallow errors silently — always log or surface them
- API routes: catch all errors and return structured JSON responses
- Client: show user-friendly error messages, log technical details to console
- Supabase: always check `{ data, error }` destructured response

## Security

- Sanitize all user inputs before database operations
- Use parameterized queries (Supabase client handles this)
- Validate file types and sizes on upload
- Never commit `.env.local` or secrets to git
- Environment variables with secrets must NOT have the `NEXT_PUBLIC_` prefix
<!-- END:coding-best-practices -->

<!-- BEGIN:file-conventions -->

# File & Naming Conventions

- Use PascalCase for component files: `ProductCard.tsx`, `StatusBadge.tsx`
- Use PascalCase for service and repository files: `ProductService.ts`, `SupabaseProductRepository.ts`
- Use camelCase for utility/helper files: `validation.ts`, `supabaseClient.ts`
- Use kebab-case for page route files: `src/pages/products/[id].tsx`
- One component per file
- Index files (`index.ts`) only for barrel exports from directories
- Test files next to source: `validation.test.ts` alongside `validation.ts`
- ALL names must be descriptive and self-documenting — no abbreviations, no single letters, no generic names
<!-- END:file-conventions -->
