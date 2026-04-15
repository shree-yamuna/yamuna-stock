# Implementation Plan: Saree Inventory Management

## Overview

Implement a clothing inventory management system with a flat product model (no variants/SKUs), user-defined categories, image uploads via Supabase Storage, role-based authentication via Supabase Auth, and a RESTful API layer. The existing variant-based codebase will be replaced with the new architecture defined in the design document. All code follows Atomic Design for UI, layered architecture with dependency inversion for business logic, and strict SOLID principles per AGENTS.md. The Auth module is loosely coupled from the inventory domain — it has its own types, repository, service, and middleware with no dependencies on inventory domain types.

## Tasks

- [x] 1. Clean up legacy code and set up domain foundation
  - [x] 1.1 Remove old domain types, repository, and service files
    - Delete `src/core/domain/types/InventoryItems.ts`
    - Delete `src/core/repositories/SupabaseInventoryRepository.ts` and any `InventoryRepositoryInterface` file
    - Delete `src/core/services/InventoryManagementService.ts`
    - Delete `src/components/organisms/ProductTable.tsx`
    - Delete `src/pages/products.tsx`
    - Remove any other orphaned files referencing the old variant/SKU model (e.g., `Product` entity, `Variant` entity files)
    - _Requirements: Design Decision 1 (flat product model replaces variant-based schema)_

  - [x] 1.2 Create domain types (`src/core/domain/types.ts`)
    - Define `AvailabilityStatus` type union: `"Available" | "Sold" | "Reserved"`
    - Define interfaces: `Category`, `Product`, `ProductImage`, `ProductListItem`, `ProductDetail`, `CreateProductInput`, `UpdateProductInput`, `ProductFilters`
    - Define `ApiError` interface for consistent error responses
    - _Requirements: 2.1, 2.3, 2.5, 3.1, 4.1, 5.2, 9.3, 9.4_

  - [x] 1.3 Create validation module (`src/core/domain/validation.ts`)
    - Implement `validateCategoryName` — rejects empty/whitespace-only strings
    - Implement `validateProductInput` — checks required fields (name, price, category_id), returns field-level errors
    - Implement `validateAvailabilityStatus` — accepts only "Available", "Sold", "Reserved"
    - Implement `validateImageMimeType` — accepts only `image/jpeg`, `image/png`, `image/webp`
    - Implement `validatePriceRange` — validates min/max price filter values
    - All functions are pure with zero dependencies on other layers
    - _Requirements: 1.2, 1.3, 2.3, 2.4, 5.2, 6.3, 10.1, 10.2_

  - [x] 1.4 Update domain types with auth types (`src/core/domain/types.ts`)
    - Add `UserRole` type union: `"admin" | "user"`
    - Add `UserProfile` interface with fields: id, auth_id, email, display_name, role (UserRole), created_at, updated_at
    - Add `AuthSession` interface with fields: authId, email, userProfile (UserProfile | null)
    - Auth types are loosely coupled — no imports from or dependencies on inventory domain types
    - _Requirements: 12.1, 12.6, 13.5, 14.1_

  - [x] 1.5 Update validation module with auth validators (`src/core/domain/validation.ts`)
    - Implement `validateUserRole` — accepts only "admin" or "user", rejects all other values
    - Implement `validateLoginCredentials` — checks required fields (email, password), validates email format, returns field-level errors
    - All functions are pure with zero dependencies on other layers
    - _Requirements: 12.1, 12.2, 13.4, 14.4_

  - [ ]\* 1.6 Write property tests for validation functions
    - **Property 2: Category name validation rejects invalid names**
    - **Property 6: Product validation rejects missing required fields**
    - **Property 10: Status validation accepts only valid values**
    - **Property 14: Invalid API request body returns 400**
    - **Property 16: Image MIME type validation**
    - **Validates: Requirements 1.2, 1.3, 2.3, 2.4, 5.2, 6.3, 9.6, 10.1, 10.2**

  - [ ]\* 1.7 Write property test for JSON serialization round-trip
    - **Property 15: Product JSON serialization round-trip**
    - **Validates: Requirements 9.7**

- [x] 2. Checkpoint — Ensure domain layer compiles and all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 3. Set up infrastructure and repository layer
  - [x] 3.1 Create Supabase client singleton (`src/core/infrastructure/supabaseClient.ts`)
    - Export a configured Supabase client using `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    - Export a server-side client using `SUPABASE_SERVICE_ROLE_KEY` for API routes
    - _Requirements: 9.5, 10.3_

  - [x] 3.2 Create repository interfaces (`src/core/repositories/interfaces.ts`)
    - Define `ICategoryRepository` with methods: `findAll`, `findById`, `create`, `update`, `delete`, `hasProducts`
    - Define `IProductRepository` with methods: `findAll` (with filters), `findById`, `create`, `update`, `delete`, `updateStatus`
    - Define `IImageRepository` with methods: `upload`, `delete`, `deleteAllForProduct`, `findByProductId`
    - All interfaces depend only on domain types — no Supabase imports
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 2.1, 5.1, 6.1, 7.1, 8.1–8.5, 10.1, 10.4_

  - [x] 3.3 Implement `SupabaseCategoryRepository` (`src/core/repositories/SupabaseCategoryRepository.ts`)
    - Implement all `ICategoryRepository` methods against Supabase Postgres
    - `hasProducts` checks if any products reference the category
    - Handle Supabase errors — wrap in typed exceptions, never expose raw errors
    - _Requirements: 1.1, 1.4, 1.5, 1.6_

  - [x] 3.4 Implement `SupabaseProductRepository` (`src/core/repositories/SupabaseProductRepository.ts`)
    - Implement all `IProductRepository` methods against Supabase Postgres
    - `findAll` supports filtering by search term (case-insensitive name match), category_id, status, and price range with AND logic
    - `findById` returns `ProductDetail` with joined category and images
    - `findAll` returns `ProductListItem[]` with primary image URL and category name
    - _Requirements: 2.1, 3.1, 4.1, 5.1, 6.1, 7.1, 8.1–8.5_

  - [x] 3.5 Implement `SupabaseImageRepository` (`src/core/repositories/SupabaseImageRepository.ts`)
    - Implement all `IImageRepository` methods using Supabase Storage (`product-images` bucket)
    - `upload` stores file at `products/{product_id}/{uuid}.{ext}` and inserts row in `product_images` table
    - `deleteAllForProduct` removes all images from storage and database for a product
    - _Requirements: 2.2, 6.2, 7.1, 10.1, 10.3, 10.4_

  - [x] 3.6 Update repository interfaces with `IUserRepository` (`src/core/repositories/interfaces.ts`)
    - Add `IUserRepository` interface with methods: `findByAuthId`, `findById`, `findAll`, `create`, `updateRole`, `delete`
    - Import only `UserProfile` and `UserRole` from domain types — no inventory type imports
    - _Requirements: 14.1, 14.2, 14.4, 14.7_

  - [x] 3.7 Implement `SupabaseUserRepository` (`src/core/repositories/SupabaseUserRepository.ts`)
    - Implement all `IUserRepository` methods against Supabase Postgres `users` table
    - `findByAuthId` queries by `auth_id` column (used by auth middleware to resolve user profile)
    - `create` inserts a new user profile with default role "user"
    - `updateRole` updates the role column for a given user ID
    - Handle Supabase errors — wrap in typed exceptions
    - _Requirements: 14.1, 14.2, 14.4, 14.7_

- [x] 4. Implement service layer
  - [x] 4.1 Implement `CategoryService` (`src/core/services/CategoryService.ts`)
    - Constructor accepts `ICategoryRepository` and `IProductRepository` (dependency inversion)
    - `createCategory` — validates name, calls repository
    - `renameCategory` — validates new name, calls repository
    - `deleteCategory` — checks `hasProducts` before deleting, throws `CategoryInUseError` if in use
    - `findAllCategories` — delegates to repository
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 4.2 Implement `ProductService` (`src/core/services/ProductService.ts`)
    - Constructor accepts `IProductRepository` and `IImageRepository` (dependency inversion)
    - `createProduct` — validates input, calls repository, defaults status to "Available"
    - `updateProduct` — validates partial input, calls repository
    - `deleteProduct` — deletes all images first, then deletes product
    - `updateProductAvailability` — validates status, calls repository
    - `findProductById` and `findAllProducts` — delegate to repository with optional filters
    - _Requirements: 2.1, 2.3, 2.4, 2.5, 5.1, 5.2, 6.1, 6.3, 7.1, 8.1–8.5_

  - [x] 4.3 Implement `ImageService` (`src/core/services/ImageService.ts`)
    - Constructor accepts `IImageRepository` (dependency inversion)
    - `uploadProductImage` — validates MIME type, delegates to repository
    - `deleteProductImage` and `findImagesByProductId` — delegate to repository
    - _Requirements: 2.2, 6.2, 10.1, 10.2_

  - [x] 4.4 Implement `AuthService` (`src/core/services/AuthService.ts`)
    - Constructor accepts `IUserRepository` (dependency inversion)
    - `findUserProfileByAuthId` — delegates to repository
    - `createUserProfile` — creates user with default role "user"
    - `findAllUserProfiles` — delegates to repository
    - `updateUserRole` — validates role, prevents self-demotion (throws `SelfDemotionError` if admin tries to change own role to "user")
    - `deleteUserProfile` — delegates to repository
    - `isAdmin` — checks if user profile has admin role
    - Auth module is loosely coupled — NO imports from inventory domain types
    - _Requirements: 12.6, 13.1, 13.5, 13.6, 14.2, 14.4, 14.5_

  - [x] 4.5 Implement `authMiddleware.ts` (`src/core/infrastructure/authMiddleware.ts`)
    - `validateAuthSession` — extracts Bearer token from Authorization header, validates via `supabaseClient.auth.getUser`, fetches UserProfile via `IUserRepository.findByAuthId`
    - Returns `AuthResult` with `authenticated`, `userProfile`, and `authId` fields
    - If no UserProfile exists for authenticated user, defaults to role "user" (least privilege per Req 13.6)
    - `requireAuth` — returns 401 JSON response if not authenticated
    - `requireAdmin` — returns 403 JSON response if user role is not "admin"
    - Reusable across all protected API routes — keeps auth logic DRY
    - _Requirements: 9.8, 12.4, 13.4, 13.5, 13.6_

  - [ ]\* 4.6 Write property tests for service layer (with mock repositories)
    - **Property 1: Category create round-trip**
    - **Property 3: Category rename preserves product associations**
    - **Property 4: Category with products cannot be deleted**
    - **Property 5: Product create round-trip with default status**
    - **Property 9: Status update round-trip**
    - **Property 11: Product update round-trip**
    - **Property 19: New user profile defaults to "user" role**
    - **Validates: Requirements 1.1, 1.4, 1.6, 2.1, 2.5, 5.1, 6.1, 13.6, 14.2**

  - [ ]\* 4.7 Write property tests for auth middleware (with mock user repository)
    - **Property 17: Role-based API access control**
    - **Property 18: Unauthenticated mutation requests return 401**
    - **Validates: Requirements 1.7, 2.7, 5.4, 6.5, 7.4, 9.8, 12.4, 13.1, 13.2, 13.4, 14.6**

- [x] 5. Checkpoint — Ensure all domain, repository, service, and auth layers compile and tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement auth API routes
  - [x] 6.1 Create login API route (`src/pages/api/auth/login.ts`)
    - POST: validate email/password via `validateLoginCredentials`, call `supabaseClient.auth.signInWithPassword`, return session and user profile
    - Return 400 for invalid input, 401 for invalid credentials
    - No auth middleware needed — this is the login endpoint
    - _Requirements: 12.1, 12.2, 9.9_

  - [x] 6.2 Create logout API route (`src/pages/api/auth/logout.ts`)
    - POST: validate auth session via middleware, call `supabaseClient.auth.signOut`, return success
    - Return 401 if not authenticated
    - _Requirements: 12.3_

  - [x] 6.3 Create session API route (`src/pages/api/auth/session.ts`)
    - GET: validate auth session via middleware, return current user and user profile
    - Return 401 if not authenticated
    - _Requirements: 12.5, 13.5, 9.9_

  - [x] 6.4 Create user management API routes (`src/pages/api/auth/users/index.ts` and `src/pages/api/auth/users/[id].ts`)
    - `index.ts` — GET: list all user profiles (admin-only), POST: create new user via Supabase Auth admin API + create UserProfile (admin-only)
    - `[id].ts` — PUT: update user role (admin-only, prevent self-demotion), DELETE: delete user profile (admin-only)
    - Wire `SupabaseUserRepository` into `AuthService` at API route level (DI)
    - All endpoints require admin role via auth middleware
    - _Requirements: 14.2, 14.3, 14.4, 14.5, 14.6, 14.7, 9.10_

  - [ ]\* 6.5 Write unit tests for auth API routes
    - Test correct HTTP status codes for login success/failure
    - Test 401 for unauthenticated requests to protected endpoints
    - Test 403 for user-role requests to admin-only endpoints
    - _Requirements: 9.4, 9.8, 12.1, 12.2, 13.4_

- [x] 7. Implement inventory API routes with auth middleware
  - [x] 7.1 Create category API routes
    - `src/pages/api/inventory/categories/index.ts` — GET (list all, auth required), POST (create, admin-only)
    - `src/pages/api/inventory/categories/[id].ts` — GET (by id, auth required), PUT (rename, admin-only), DELETE (admin-only)
    - Validate request method and body before processing
    - Wire auth middleware: `validateAuthSession` + `requireAuth` for GET, `requireAdmin` for POST/PUT/DELETE
    - Wire concrete `SupabaseCategoryRepository`, `SupabaseProductRepository`, and `SupabaseUserRepository` into services (DI at API route level)
    - Return consistent `ApiError` JSON for all error cases with appropriate HTTP status codes
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 9.1, 9.2, 9.3, 9.4, 9.6, 9.8_

  - [x] 7.2 Create product API routes
    - `src/pages/api/inventory/products/index.ts` — GET (list with query filters, auth required), POST (create, admin-only)
    - `src/pages/api/inventory/products/[id]/index.ts` — GET (detail, auth required), PUT (update, admin-only), DELETE (admin-only)
    - `src/pages/api/inventory/products/[id]/status.ts` — PATCH (update availability, admin-only)
    - `src/pages/api/inventory/products/[id]/images.ts` — POST (upload multipart, admin-only), DELETE (remove image, admin-only)
    - Wire auth middleware: `validateAuthSession` + `requireAuth` for GET, `requireAdmin` for POST/PUT/PATCH/DELETE
    - Wire concrete repositories into services at the API route level (DI)
    - Validate all inputs server-side, return structured error responses
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.7, 5.1, 5.2, 5.4, 6.1, 6.2, 6.3, 6.5, 7.1, 7.4, 8.1–8.5, 9.1, 9.3, 9.4, 9.5, 9.6, 9.8, 10.1, 10.2_

  - [ ]\* 7.3 Write unit tests for inventory API routes
    - Test correct HTTP status codes for success and error scenarios
    - Test method validation (reject unsupported methods)
    - Test structured error response format
    - Test 401 for unauthenticated requests, 403 for user-role mutations
    - _Requirements: 9.4, 9.6, 9.8_

- [x] 8. Checkpoint — Ensure all API routes work and tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Build UI atom and molecule components
  - [x] 9.1 Create atom components in `src/components/atoms/`
    - `Button.tsx` — styled button with variants (primary, danger, secondary), keyboard accessible
    - `Input.tsx` — text input with label and error state
    - `Badge.tsx` — generic colored badge
    - `Label.tsx` — form label
    - `Image.tsx` — wrapper around `next/image` with alt text enforcement
    - All atoms are pure: props in, JSX out, no business logic
    - Use Tailwind CSS v4 utility classes, semantic HTML elements
    - _Requirements: 3.2, 11.1, 11.2_

  - [x] 9.2 Create molecule components in `src/components/molecules/`
    - `SearchInput.tsx` — Input + search icon + clear button
    - `ProductAvailabilityBadge.tsx` — Badge with color-coded status (green=Available, red=Sold, yellow=Reserved)
    - `PriceDisplay.tsx` — formatted price with currency symbol
    - `FormField.tsx` — Label + Input + error message
    - `UserRoleBadge.tsx` — Badge with color-coded role (admin=blue, user=gray)
    - All molecules are pure, combine 2-3 atoms, no business logic
    - _Requirements: 3.1, 3.2, 8.1, 14.3_

  - [ ]\* 9.3 Write unit tests for ProductAvailabilityBadge and UserRoleBadge
    - ProductAvailabilityBadge: test correct color rendering for each status value
    - UserRoleBadge: test correct color rendering for admin (blue) and user (gray) roles
    - _Requirements: 3.2, 14.3_

- [x] 10. Build UI organism components
  - [x] 10.1 Create `ProductCard.tsx` organism (`src/components/organisms/`)
    - Displays primary image, name, price, category name, and availability badge
    - Accepts `onClick` callback for navigation to detail view
    - Pure component — receives `ProductListItem` as props
    - Mobile-responsive card layout
    - _Requirements: 3.1, 3.3, 11.1, 11.3_

  - [x] 10.2 Create `ProductForm.tsx` organism (`src/components/organisms/`)
    - Full create/edit form with fields: name, description, price, category (dropdown), availability status
    - Displays validation errors per field
    - Accepts `categories` list, optional `initialProduct` for edit mode, and `onSubmit` callback
    - Pure component — no data fetching
    - _Requirements: 2.1, 2.3, 2.4, 2.6, 6.1, 6.3, 6.4, 11.2_

  - [x] 10.3 Create `ImageUploader.tsx` organism (`src/components/organisms/`)
    - Multi-image upload with preview thumbnails and remove button
    - Accepts `existingImages`, `onUpload`, and `onRemove` callbacks
    - Validates file type client-side (JPEG, PNG, WebP) and shows error for unsupported formats
    - Pure component — delegates actual upload to page via callback
    - _Requirements: 2.2, 6.2, 10.1, 10.2_

  - [x] 10.4 Create `ImageGallery.tsx` organism (`src/components/organisms/`)
    - Scrollable/navigable image gallery for product detail view
    - Accepts `images: ProductImage[]` as props
    - Keyboard-accessible navigation controls
    - _Requirements: 4.1, 4.2_

  - [x] 10.5 Create `SearchFilterBar.tsx` organism (`src/components/organisms/`)
    - Combines SearchInput + category dropdown + status dropdown + price range inputs
    - Accepts current filter values and `onFilterChange` callback
    - Pure component — emits filter changes, does not fetch data
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [x] 10.6 Create `CategoryManager.tsx` organism (`src/components/organisms/`)
    - Displays list of categories with inline edit and delete controls
    - Accepts `categories`, `onAdd`, `onRename`, `onDelete` callbacks
    - Shows error messages for duplicate names and in-use categories
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 10.7 Create `ConfirmDialog.tsx` organism (`src/components/organisms/`)
    - Reusable confirmation modal with message, confirm, and cancel buttons
    - Keyboard accessible, focus trap
    - _Requirements: 7.2_

  - [x] 10.8 Create `LoginForm.tsx` organism (`src/components/organisms/`)
    - Email + password form with error display
    - Accepts `onSubmit` callback and optional `errorMessage` prop
    - Displays generic error message (does not reveal which field is wrong per Req 12.2)
    - Pure component — no data fetching, no Supabase imports
    - _Requirements: 12.1, 12.2, 11.4_

  - [x] 10.9 Create `UserManagementTable.tsx` organism (`src/components/organisms/`)
    - Table of users displaying email, display_name, and role
    - Role editing via dropdown per row, fires `onRoleChange` callback
    - Delete button per row, fires `onDelete` callback
    - Disables role change dropdown for the current user's own row (prevent self-demotion in UI)
    - Pure component — receives `users: UserProfile[]` and `currentUserId` as props
    - _Requirements: 14.3, 14.4, 14.5, 14.6_

  - [ ]\* 10.10 Write unit tests for ProductCard, ConfirmDialog, LoginForm, and UserManagementTable
    - ProductCard: renders all required fields, click callback fires
    - ConfirmDialog: renders message, fires confirm/cancel callbacks
    - LoginForm: renders email/password fields, fires onSubmit callback, displays error message
    - UserManagementTable: renders user list with roles, fires role-change callback, disables self-demotion
    - _Requirements: 3.1, 3.3, 7.2, 12.1, 12.2, 14.3, 14.5_

- [x] 11. Build UI template components
  - [x] 11.1 Create `CatalogTemplate.tsx` (`src/components/templates/`)
    - Layout: SearchFilterBar at top + product card grid + empty state when no products
    - Responsive grid: single-column on mobile (< 640px), two-column on small screens, three+ columns on larger screens
    - Accepts `products`, `filters`, `categories`, `isAdmin` flag, and callback props
    - Conditionally renders admin-only controls (create button) based on `isAdmin` prop
    - _Requirements: 3.1, 3.4, 8.1–8.5, 11.1, 11.3_

  - [x] 11.2 Create `ProductDetailTemplate.tsx` (`src/components/templates/`)
    - Layout: ImageGallery + product info (name, price, description, category, status) + status update controls + edit/delete actions
    - Accepts `product: ProductDetail`, `isAdmin` flag, `onStatusChange`, `onEdit`, `onDelete` callbacks
    - Conditionally renders admin-only controls (edit, delete, status update) based on `isAdmin` prop
    - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2_

  - [x] 11.3 Create `FormTemplate.tsx` (`src/components/templates/`)
    - Layout: page header + ProductForm + ImageUploader + submit/cancel buttons
    - Accepts form data, categories, callbacks for submit and image operations
    - Responsive layout for mobile (320px+)
    - _Requirements: 2.1, 2.2, 6.1, 6.2, 11.2_

  - [x] 11.4 Create `LoginTemplate.tsx` (`src/components/templates/`)
    - Layout: centered login form with branding/title
    - Accepts `onSubmit` callback and optional `errorMessage` prop
    - Passes props through to `LoginForm` organism
    - Responsive layout for mobile (320px+)
    - _Requirements: 12.1, 12.2, 11.4_

  - [x] 11.5 Create `UserManagementTemplate.tsx` (`src/components/templates/`)
    - Layout: page header + UserManagementTable + optional create user form/button
    - Accepts `users`, `currentUserId`, and callback props for role changes, deletion, and user creation
    - _Requirements: 14.3, 14.4, 14.5, 14.6_

  - [x] 11.6 Create barrel exports (`src/components/index.ts`)
    - Export all atoms, molecules, organisms, and templates from a single entry point
    - _Requirements: AGENTS.md file conventions_

- [x] 12. Checkpoint — Ensure all UI components compile and tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 13. Wire up auth pages
  - [x] 13.1 Implement login page (`src/pages/login.tsx`)
    - Renders `LoginTemplate` with `LoginForm`
    - On submit: POST credentials to `/api/auth/login`, on success redirect to catalog, on failure display error message
    - If user is already authenticated (has valid session), redirect to catalog
    - _Requirements: 12.1, 12.2, 12.4, 11.4_

  - [x] 13.2 Implement user management page (`src/pages/admin/users.tsx`)
    - Use `getServerSideProps` to validate auth session and check admin role — redirect to catalog if not admin (Req 13.3)
    - Fetch all user profiles via `AuthService`
    - Pass data to `UserManagementTemplate`
    - Role changes call `PUT /api/auth/users/[id]`, user creation calls `POST /api/auth/users`, deletion calls `DELETE /api/auth/users/[id]`
    - _Requirements: 14.3, 14.4, 14.5, 14.6, 13.3_

- [x] 14. Wire up inventory pages with auth guards
  - [x] 14.1 Implement catalog page (`src/pages/index.tsx`)
    - Replace existing boilerplate with inventory catalog
    - Use `getServerSideProps` to validate auth session — redirect to `/login` if not authenticated (Req 12.4)
    - Fetch products and categories via services (wired with concrete repositories)
    - Determine `isAdmin` from user profile role, pass to `CatalogTemplate`
    - Client-side filter changes call API routes (with auth token) and update state
    - Hide admin-only controls (create button) for user-role users (Req 3.4)
    - Use `next/link` for navigation to product detail and create pages
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 8.1–8.5, 11.1, 11.3, 12.4, 13.2_

  - [x] 14.2 Implement product detail page (`src/pages/products/[id].tsx`)
    - Use `getServerSideProps` to validate auth session — redirect to `/login` if not authenticated
    - Fetch product detail via `ProductService`
    - Determine `isAdmin` from user profile role, pass to `ProductDetailTemplate`
    - Hide admin-only controls (edit, delete, status update) for user-role users (Req 4.3)
    - Status update calls `PATCH /api/inventory/products/[id]/status` (with auth token) and refreshes
    - Delete calls `DELETE /api/inventory/products/[id]` (with auth token) with confirmation dialog, redirects to catalog
    - _Requirements: 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 5.4, 7.1, 7.2, 7.3, 7.4, 12.4, 13.2_

  - [x] 14.3 Implement create product page (`src/pages/products/new.tsx`)
    - Use `getServerSideProps` to validate auth session and check admin role — redirect to `/login` if not authenticated, redirect to catalog if not admin (Req 13.3)
    - Fetch categories via `CategoryService`
    - Pass to `FormTemplate` with `ProductForm` and `ImageUploader`
    - On submit: POST product to `/api/inventory/products` (with auth token), upload images, redirect to detail page
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 13.3_

  - [x] 14.4 Implement edit product page (`src/pages/products/[id]/edit.tsx`)
    - Use `getServerSideProps` to validate auth session and check admin role — redirect to `/login` if not authenticated, redirect to catalog if not admin (Req 13.3)
    - Fetch product detail and categories
    - Pass to `FormTemplate` with pre-filled `ProductForm` and existing images in `ImageUploader`
    - On submit: PUT product to `/api/inventory/products/[id]` (with auth token), handle image add/remove, redirect to detail page
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 13.3_

  - [x] 14.5 Implement category management page (`src/pages/categories/index.tsx`)
    - Use `getServerSideProps` to validate auth session and check admin role — redirect to `/login` if not authenticated, redirect to catalog if not admin (Req 13.3)
    - Fetch categories via `CategoryService`
    - Pass to `CategoryManager` organism
    - CRUD operations call `/api/inventory/categories` endpoints (with auth token)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 13.3_

- [x] 15. Implement search and filter functionality end-to-end
  - [x] 15.1 Wire SearchFilterBar to API-driven filtering on catalog page
    - On filter change, call `GET /api/inventory/products` with query params (search, category, status, minPrice, maxPrice) and auth token
    - Update product grid with filtered results
    - All filters apply AND logic
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

  - [ ]\* 15.2 Write property tests for filter logic
    - **Property 12: Name search filter is case-insensitive and correct**
    - **Property 13: Combined filters apply AND logic**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

- [ ] 16. Implement product list and detail response completeness
  - [ ]\* 16.1 Write property tests for API response completeness
    - **Property 7: Catalog list items contain all required fields**
    - **Property 8: Product detail contains all required fields**
    - **Validates: Requirements 3.1, 4.1**

- [x] 17. Final checkpoint — Ensure all tests pass and full feature works end-to-end
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The existing variant/SKU-based code is fully replaced in task 1.1 — the new flat product model is simpler and matches the requirements
- All dependency injection wiring happens exclusively in API routes and `getServerSideProps` per AGENTS.md
- The Auth module (types, repository, service, middleware) is loosely coupled from the inventory domain — no cross-imports
- Auth infrastructure (tasks 1.4–1.5, 3.6–3.7, 4.4–4.5) is implemented before API routes so all protected endpoints can use the auth middleware
- Auth API routes (task 6) are implemented before inventory API routes (task 7) since inventory routes depend on auth middleware
- All pages include auth guards: redirect to `/login` if unauthenticated, redirect to catalog if user-role accesses admin-only pages
- Install `@supabase/supabase-js` and `fast-check` (dev) as dependencies before starting implementation
