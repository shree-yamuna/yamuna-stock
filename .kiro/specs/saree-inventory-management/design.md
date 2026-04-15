# Design Document: Saree Inventory Management

## Overview

This design describes a clothing inventory management system built as a Next.js (Pages Router) application with TypeScript, backed by Supabase (Postgres + Storage + Auth). The system enables a small-business seller to manage product categories, add/edit/delete products with images, track availability status, and search/filter the catalog — all from a mobile-responsive interface. The system supports role-based authentication: admins have full CRUD access, while regular users have read-only catalog access.

The core architectural goal is loose coupling: all data operations go through a RESTful API layer (`/api/inventory/*`), so future modules (WhatsApp bot, shipping, payments) can integrate without touching the UI. Authentication and authorization are handled by a separate Auth module (`/api/auth/*`) that is loosely coupled from the inventory domain — it has its own types, repository, and service with no dependencies on inventory domain types. The UI follows Atomic Design methodology, and business logic follows a layered architecture with strict dependency inversion — as defined in AGENTS.md.

### Key Design Decisions

1. **Flat product model (no variants/SKUs)**: The requirements describe a single product entity with availability status. The existing variant-based schema is over-engineered for this use case. We use a single `products` table with an `availability_status` enum.
2. **User-defined categories**: Categories are a separate table, managed at runtime. Products reference categories via foreign key.
3. **Supabase Storage for images**: Product images are uploaded to a Supabase Storage bucket. The `product_images` table stores URLs and ordering metadata.
4. **Atomic Design for UI**: Components are organized as atoms → molecules → organisms → templates in `src/components/`. All components are pure — props in, JSX out, no data fetching, no Supabase imports.
5. **Layered business logic with services**: Domain types → repository interfaces → services → infrastructure. Services depend on repository interfaces only (dependency inversion). API routes are the sole wiring point for concrete implementations.
6. **API-first**: All mutations and queries go through Next.js API routes. Pages use `getServerSideProps` for read-heavy SSR, calling services wired with concrete repositories.
7. **SOLID principles enforced**: Single responsibility per file/class, interface segregation across repositories, dependency inversion via constructor injection, open/closed via interfaces and composition.
8. **Descriptive naming**: All names are self-documenting per AGENTS.md — no abbreviations, no generic names. A reader should understand intent without reading the implementation.
9. **Code hygiene**: Unused code, dead imports, orphaned files, and commented-out code are always cleaned up during development.
10. **Supabase Auth for authentication**: Login/logout and session management use Supabase Auth's built-in email/password flow. The Auth module is a separate, loosely coupled module — it does NOT import from or depend on inventory domain types.
11. **Role-based access control via `users` table**: A separate `users` table in Postgres stores application-specific user data (display_name, role) and links to Supabase `auth.users` via `auth_id`. The role ("admin" or "user") determines access level. Default role is "user" (least privilege).
12. **Auth middleware pattern**: A reusable `withAuth` utility for API routes validates the Supabase Auth session, fetches the UserProfile to determine role, and returns 401 (unauthenticated) or 403 (unauthorized) as appropriate. This keeps auth logic DRY across all protected endpoints.

## Architecture

```mermaid
graph TD
    subgraph "Client (Browser)"
        UI[React Pages & Pure Components]
    end

    subgraph "Next.js Server"
        Pages["Pages Router — SSR/CSR<br/>(data fetching + DI wiring)"]
        AuthMiddleware["Auth Middleware<br/>(session validation + role check)"]
        InvAPI["API Routes /api/inventory/*<br/>(DI wiring + validation)"]
        AuthAPI["API Routes /api/auth/*<br/>(login, logout, session, users)"]
        InvServices["Inventory Services<br/>(CategoryService, ProductService, ImageService)"]
        AuthService["AuthService<br/>(role checking, user profile mgmt)"]
        InvRepo["Inventory Repositories<br/>(Category, Product, Image)"]
        UserRepo["User Repository<br/>(IUserRepository)"]
    end

    subgraph "Supabase"
        DB[(Postgres Database<br/>categories, products,<br/>product_images, users)]
        Storage[(Supabase Storage — Images)]
        Auth[(Supabase Auth<br/>auth.users)]
    end

    subgraph "Future Integrations"
        WA[WhatsApp Bot]
        Ship[Shipping Module]
        Pay[Payment Module]
    end

    UI --> Pages
    UI -->|fetch/POST| AuthMiddleware
    AuthMiddleware -->|authenticated + authorized| InvAPI
    AuthMiddleware -->|authenticated| AuthAPI
    Pages -->|SSR data| InvServices
    InvAPI --> InvServices
    AuthAPI --> AuthService
    InvServices -->|via interfaces| InvRepo
    AuthService -->|via IUserRepository| UserRepo
    InvRepo --> DB
    InvRepo --> Storage
    UserRepo --> DB
    AuthService --> Auth
    AuthAPI --> Auth
    WA -->|REST| AuthMiddleware
    Ship -->|REST| AuthMiddleware
    Pay -->|REST| AuthMiddleware
```

The Auth module (AuthService, IUserRepository, SupabaseUserRepository, auth types) is fully independent from the inventory domain. It has its own types (`UserProfile`, `UserRole`, `AuthSession`), its own repository interface, and its own service. The only shared dependency is the Supabase client infrastructure.

### Request Flow

1. **Read (Catalog/Detail)**: Page loads → `getServerSideProps` validates session via Supabase Auth → wires concrete repository into service → service executes business logic → returns props → React renders through templates → organisms → molecules → atoms.
2. **Write (Create/Edit/Delete)**: UI form submits → `fetch('/api/inventory/...')` → auth middleware validates session + checks admin role → API route wires concrete repository into service → service validates and persists → returns JSON response.
3. **Image Upload**: UI sends `multipart/form-data` → auth middleware validates admin role → API route wires `ImageService` with `SupabaseImageRepository` → service validates MIME type and uploads to Supabase Storage → stores URL in `product_images` table.
4. **Authentication**: UI submits credentials → `POST /api/auth/login` → Supabase Auth validates → returns session token → client stores session.
5. **External Client**: WhatsApp bot (future) → `POST /api/inventory/products` with auth token → auth middleware validates → same service → same repository.

### Dependency Flow (Strict Layering)

```
Pages / API Routes (wiring layer)
    ↓ creates concrete repos, injects into services
Services (business logic)
    ↓ depends on repository INTERFACES only
Repository Interfaces (contracts)
    ↓ implemented by
Repository Implementations (Supabase)
    ↓ uses
Infrastructure (supabaseClient)
    ↓ connects to
Supabase (Postgres + Storage)
```

- Components NEVER import from `src/core/` — they receive data as props
- Services NEVER import concrete repository classes — they accept interfaces via constructor
- API routes are the ONLY place where concrete implementations are wired together
- Domain layer has ZERO imports from other layers

### Dependency Injection Example

```typescript
// In an API route (src/pages/api/inventory/products/index.ts)
// This is the ONLY place where concrete implementations are instantiated
import { supabaseClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseImageRepository } from "@/core/repositories/SupabaseImageRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { ProductService } from "@/core/services/ProductService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";

// Auth check first
const userRepository = new SupabaseUserRepository(supabaseClient);
const authResult = await validateAuthSession(
  req,
  supabaseClient,
  userRepository,
);
if (!requireAuth(authResult, res)) return;
if (req.method !== "GET" && !requireAdmin(authResult, res)) return;

// Then business logic
const productRepository = new SupabaseProductRepository(supabaseClient);
const imageRepository = new SupabaseImageRepository(supabaseClient);
const productService = new ProductService(productRepository, imageRepository);
const result = await productService.createProduct(validatedInput);
```

## Components and Interfaces

### Directory Structure

```
src/
├── core/
│   ├── domain/
│   │   ├── types.ts                    # Product, Category, ProductImage, AvailabilityStatus, UserProfile, UserRole, AuthSession
│   │   └── validation.ts              # Shared validation logic (pure functions, ZERO dependencies)
│   ├── repositories/
│   │   ├── interfaces.ts              # ICategoryRepository, IProductRepository, IImageRepository, IUserRepository
│   │   ├── SupabaseCategoryRepository.ts
│   │   ├── SupabaseProductRepository.ts
│   │   ├── SupabaseImageRepository.ts
│   │   └── SupabaseUserRepository.ts  # Auth module — implements IUserRepository
│   ├── services/
│   │   ├── CategoryService.ts         # Business logic for categories (depends on ICategoryRepository, IProductRepository)
│   │   ├── ProductService.ts          # Business logic for products (depends on IProductRepository, IImageRepository)
│   │   ├── ImageService.ts            # Business logic for images (depends on IImageRepository)
│   │   └── AuthService.ts             # Auth module — role checking, user profile CRUD (depends on IUserRepository)
│   └── infrastructure/
│       ├── supabaseClient.ts          # Supabase client singleton
│       └── authMiddleware.ts          # Reusable auth middleware for API routes (session + role validation)
├── components/
│   ├── atoms/
│   │   ├── Button.tsx                 # Styled button with variants (primary, danger, secondary)
│   │   ├── Input.tsx                  # Text input with label and error state
│   │   ├── Badge.tsx                  # Generic colored badge
│   │   ├── Label.tsx                  # Form label
│   │   └── Image.tsx                  # Wrapper around next/image with alt text enforcement
│   ├── molecules/
│   │   ├── SearchInput.tsx            # Input + search icon + clear button
│   │   ├── ProductAvailabilityBadge.tsx  # Badge with color-coded availability status
│   │   ├── PriceDisplay.tsx           # Formatted price with currency symbol
│   │   ├── FormField.tsx              # Label + Input + error message
│   │   └── UserRoleBadge.tsx          # Badge with color-coded role (admin=blue, user=gray)
│   ├── organisms/
│   │   ├── ProductCard.tsx            # Image + name + price + badge — grid card for catalog
│   │   ├── ProductForm.tsx            # Full create/edit form with all fields and validation display
│   │   ├── ImageUploader.tsx          # Multi-image upload with preview and remove
│   │   ├── ImageGallery.tsx           # Scrollable/navigable image gallery for detail view
│   │   ├── SearchFilterBar.tsx        # Search + category/status/price filters combined
│   │   ├── CategoryManager.tsx        # CRUD list for categories with inline edit/delete
│   │   ├── ConfirmDialog.tsx          # Reusable confirmation modal
│   │   ├── LoginForm.tsx              # Email + password form with error display
│   │   └── UserManagementTable.tsx    # Table of users with role editing (admin-only)
│   ├── templates/
│   │   ├── CatalogTemplate.tsx        # Layout: SearchFilterBar + product grid + empty state
│   │   ├── ProductDetailTemplate.tsx  # Layout: ImageGallery + product info + status controls
│   │   ├── FormTemplate.tsx           # Layout: form header + ProductForm + action buttons
│   │   ├── LoginTemplate.tsx          # Layout: centered login form with branding
│   │   └── UserManagementTemplate.tsx # Layout: user list + role management controls
│   └── index.ts                       # Barrel exports
├── pages/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── login.ts               # POST (email/password login via Supabase Auth)
│   │   │   ├── logout.ts              # POST (logout, terminate session)
│   │   │   ├── session.ts             # GET (current session + user profile)
│   │   │   └── users/
│   │   │       ├── index.ts           # GET (list users, admin-only), POST (create user)
│   │   │       └── [id].ts            # PUT (update role), DELETE (delete user)
│   │   └── inventory/
│   │       ├── categories/
│   │       │   ├── index.ts           # GET (list), POST (create — admin-only)
│   │       │   └── [id].ts           # GET, PUT (admin-only), DELETE (admin-only)
│   │       └── products/
│   │           ├── index.ts           # GET (list + filters), POST (create — admin-only)
│   │           ├── [id]/
│   │           │   ├── index.ts       # GET, PUT (admin-only), DELETE (admin-only)
│   │           │   ├── images.ts      # POST (upload — admin-only), DELETE (remove — admin-only)
│   │           │   └── status.ts      # PATCH (update availability — admin-only)
│   ├── login.tsx                      # Login page — renders LoginTemplate
│   ├── index.tsx                      # Catalog View — fetches data, passes to CatalogTemplate (auth-guarded)
│   ├── products/
│   │   ├── [id].tsx                   # Product Detail — fetches data, passes to ProductDetailTemplate (auth-guarded)
│   │   ├── new.tsx                    # Create Product — admin-only, fetches categories, passes to FormTemplate
│   │   └── [id]/
│   │       └── edit.tsx               # Edit Product — admin-only, fetches product + categories, passes to FormTemplate
│   ├── categories/
│   │   └── index.tsx                  # Category management — admin-only, fetches categories, passes to CategoryManager
│   └── admin/
│       └── users.tsx                  # User management — admin-only, fetches users, passes to UserManagementTemplate
└── styles/
    └── globals.css
```

### Pure Components Principle

All components at every Atomic Design level are pure:

- **Props in, JSX out**: Components receive all data via props and emit events via callback props. No `useState` for fetched data, no `useEffect` for API calls inside components.
- **No data fetching**: Components never call `fetch()`, never import Supabase, never import from `src/core/`.
- **Data binding at page level only**: Pages (`src/pages/*.tsx`) are the sole data-fetching boundary. Pages use `getServerSideProps` (SSR) or client-side `fetch` to API routes, then pass data down through templates → organisms → molecules → atoms.
- **Local UI state is fine**: Components may use `useState` for local UI concerns (e.g., dropdown open/closed, form field values before submission) — this is not data fetching.

Example data flow:

```
Page (getServerSideProps → fetches products via service)
  → CatalogTemplate (receives products[], filters, callbacks as props)
    → SearchFilterBar (receives filter values + onChange callbacks)
      → SearchInput (receives value + onSearch callback)
        → Input (atom — receives value + onChange)
    → ProductCard[] (each receives product data as props)
      → Image (atom — receives src + alt)
      → ProductAvailabilityBadge (molecule — receives status)
        → Badge (atom — receives color + text)
      → PriceDisplay (molecule — receives price)
```

### Services Layer

Services encapsulate business logic and use cases. They depend on repository interfaces only — never on concrete implementations.

```typescript
// src/core/services/CategoryService.ts
import {
  ICategoryRepository,
  IProductRepository,
} from "../repositories/interfaces";
import { Category } from "../domain/types";
import { validateCategoryName } from "../domain/validation";

export class CategoryService {
  constructor(
    private readonly categoryRepository: ICategoryRepository,
    private readonly productRepository: IProductRepository,
  ) {}

  async createCategory(name: string): Promise<Category> {
    const validation = validateCategoryName(name);
    if (!validation.valid) throw new ValidationError(validation.error!);
    return this.categoryRepository.create(name.trim());
  }

  async deleteCategory(categoryId: string): Promise<void> {
    const hasAssociatedProducts =
      await this.categoryRepository.hasProducts(categoryId);
    if (hasAssociatedProducts) {
      throw new CategoryInUseError(
        "Cannot delete category with associated products",
      );
    }
    return this.categoryRepository.delete(categoryId);
  }

  async renameCategory(categoryId: string, newName: string): Promise<Category> {
    const validation = validateCategoryName(newName);
    if (!validation.valid) throw new ValidationError(validation.error!);
    return this.categoryRepository.update(categoryId, newName.trim());
  }

  async findAllCategories(): Promise<Category[]> {
    return this.categoryRepository.findAll();
  }
}
```

```typescript
// src/core/services/ProductService.ts
import {
  IProductRepository,
  IImageRepository,
} from "../repositories/interfaces";
import {
  Product,
  ProductDetail,
  ProductListItem,
  ProductFilters,
  CreateProductInput,
  UpdateProductInput,
  AvailabilityStatus,
} from "../domain/types";
import {
  validateProductInput,
  validateAvailabilityStatus,
} from "../domain/validation";

export class ProductService {
  constructor(
    private readonly productRepository: IProductRepository,
    private readonly imageRepository: IImageRepository,
  ) {}

  async createProduct(data: CreateProductInput): Promise<Product> {
    const validation = validateProductInput(data);
    if (!validation.valid) throw new ValidationError(validation.errors);
    return this.productRepository.create(data);
  }

  async updateProduct(
    productId: string,
    data: UpdateProductInput,
  ): Promise<Product> {
    return this.productRepository.update(productId, data);
  }

  async deleteProduct(productId: string): Promise<void> {
    await this.imageRepository.deleteAllForProduct(productId);
    await this.productRepository.delete(productId);
  }

  async updateProductAvailability(
    productId: string,
    status: AvailabilityStatus,
  ): Promise<void> {
    const validation = validateAvailabilityStatus(status);
    if (!validation.valid) throw new ValidationError(validation.error!);
    return this.productRepository.updateStatus(productId, status);
  }

  async findProductById(productId: string): Promise<ProductDetail | null> {
    return this.productRepository.findById(productId);
  }

  async findAllProducts(filters?: ProductFilters): Promise<ProductListItem[]> {
    return this.productRepository.findAll(filters);
  }
}
```

```typescript
// src/core/services/ImageService.ts
import { IImageRepository } from "../repositories/interfaces";
import { ProductImage } from "../domain/types";
import { validateImageMimeType } from "../domain/validation";

export class ImageService {
  constructor(private readonly imageRepository: IImageRepository) {}

  async uploadProductImage(
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
  ): Promise<ProductImage> {
    if (!validateImageMimeType(mimeType)) {
      throw new InvalidImageFormatError("Supported formats: JPEG, PNG, WebP");
    }
    return this.imageRepository.upload(productId, file, filename, mimeType);
  }

  async deleteProductImage(imageId: string): Promise<void> {
    return this.imageRepository.delete(imageId);
  }

  async findImagesByProductId(productId: string): Promise<ProductImage[]> {
    return this.imageRepository.findByProductId(productId);
  }
}
```

```typescript
// src/core/services/AuthService.ts
// Auth module — loosely coupled, NO imports from inventory domain types
import { IUserRepository } from "../repositories/interfaces";
import { UserProfile, UserRole } from "../domain/types";

export class AuthService {
  constructor(private readonly userRepository: IUserRepository) {}

  async findUserProfileByAuthId(authId: string): Promise<UserProfile | null> {
    return this.userRepository.findByAuthId(authId);
  }

  async createUserProfile(
    authId: string,
    email: string,
    displayName: string,
  ): Promise<UserProfile> {
    return this.userRepository.create(authId, email, displayName);
    // Default role "user" is enforced by the repository/DB default
  }

  async findAllUserProfiles(): Promise<UserProfile[]> {
    return this.userRepository.findAll();
  }

  async updateUserRole(
    userId: string,
    newRole: UserRole,
    requestingUserId: string,
  ): Promise<UserProfile> {
    if (userId === requestingUserId && newRole === "user") {
      throw new SelfDemotionError(
        "Cannot change your own role to user — this would lock you out",
      );
    }
    return this.userRepository.updateRole(userId, newRole);
  }

  async deleteUserProfile(userId: string): Promise<void> {
    return this.userRepository.delete(userId);
  }

  isAdmin(userProfile: UserProfile | null): boolean {
    return userProfile?.role === "admin";
  }
}
```

```typescript
// src/core/infrastructure/authMiddleware.ts
// Reusable auth middleware for API routes
// Validates Supabase Auth session, fetches UserProfile, checks role
import type { NextApiRequest, NextApiResponse } from "next";
import { SupabaseClient } from "@supabase/supabase-js";
import { UserProfile } from "../domain/types";
import { IUserRepository } from "../repositories/interfaces";

interface AuthResult {
  authenticated: boolean;
  userProfile: UserProfile | null;
  authId: string | null;
}

/**
 * Validates the Supabase Auth session from the request Authorization header.
 * Fetches the associated UserProfile to determine role.
 * Returns 401 if no valid session, or the AuthResult for further role checks.
 */
export async function validateAuthSession(
  request: NextApiRequest,
  supabaseClient: SupabaseClient,
  userRepository: IUserRepository,
): Promise<AuthResult> {
  const token = request.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return { authenticated: false, userProfile: null, authId: null };
  }

  const {
    data: { user },
    error,
  } = await supabaseClient.auth.getUser(token);
  if (error || !user) {
    return { authenticated: false, userProfile: null, authId: null };
  }

  const userProfile = await userRepository.findByAuthId(user.id);
  // If no profile exists, treat as "user" role (least privilege — Req 13.6)
  return {
    authenticated: true,
    userProfile: userProfile ?? {
      id: "",
      auth_id: user.id,
      email: user.email ?? "",
      display_name: "",
      role: "user",
      created_at: "",
      updated_at: "",
    },
    authId: user.id,
  };
}

/**
 * Requires authentication. Returns 401 if not authenticated.
 */
export function requireAuth(
  authResult: AuthResult,
  response: NextApiResponse,
): boolean {
  if (!authResult.authenticated) {
    response
      .status(401)
      .json({ error: "Authentication required", code: "UNAUTHENTICATED" });
    return false;
  }
  return true;
}

/**
 * Requires admin role. Returns 403 if not admin.
 * Must be called after requireAuth.
 */
export function requireAdmin(
  authResult: AuthResult,
  response: NextApiResponse,
): boolean {
  if (authResult.userProfile?.role !== "admin") {
    response.status(403).json({
      error: "Admin access required",
      code: "FORBIDDEN",
    });
    return false;
  }
  return true;
}
```

### Repository Interfaces

```typescript
// src/core/repositories/interfaces.ts

export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findById(id: string): Promise<Category | null>;
  create(name: string): Promise<Category>;
  update(id: string, name: string): Promise<Category>;
  delete(id: string): Promise<void>;
  hasProducts(id: string): Promise<boolean>;
}

export interface IProductRepository {
  findAll(filters?: ProductFilters): Promise<ProductListItem[]>;
  findById(id: string): Promise<ProductDetail | null>;
  create(data: CreateProductInput): Promise<Product>;
  update(id: string, data: UpdateProductInput): Promise<Product>;
  delete(id: string): Promise<void>;
  updateStatus(id: string, status: AvailabilityStatus): Promise<void>;
}

export interface IImageRepository {
  upload(
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
  ): Promise<ProductImage>;
  delete(imageId: string): Promise<void>;
  deleteAllForProduct(productId: string): Promise<void>;
  findByProductId(productId: string): Promise<ProductImage[]>;
}

// Auth module — loosely coupled, uses only auth domain types
export interface IUserRepository {
  findByAuthId(authId: string): Promise<UserProfile | null>;
  findById(userId: string): Promise<UserProfile | null>;
  findAll(): Promise<UserProfile[]>;
  create(
    authId: string,
    email: string,
    displayName: string,
  ): Promise<UserProfile>;
  updateRole(userId: string, role: UserRole): Promise<UserProfile>;
  delete(userId: string): Promise<void>;
}
```

### API Route Contracts

| Endpoint                              | Method | Request Body                                            | Response            | Auth Required | Status Codes                 |
| ------------------------------------- | ------ | ------------------------------------------------------- | ------------------- | ------------- | ---------------------------- |
| `/api/auth/login`                     | POST   | `{ email: string, password: string }`                   | `{ session, user }` | No            | 200, 400, 401                |
| `/api/auth/logout`                    | POST   | —                                                       | `{}`                | Yes           | 200, 401                     |
| `/api/auth/session`                   | GET    | —                                                       | `{ user, profile }` | Yes           | 200, 401                     |
| `/api/auth/users`                     | GET    | —                                                       | `UserProfile[]`     | Admin         | 200, 401, 403, 500           |
| `/api/auth/users`                     | POST   | `{ email, password, displayName }`                      | `UserProfile`       | Admin         | 201, 400, 401, 403, 500      |
| `/api/auth/users/[id]`                | PUT    | `{ role: UserRole }`                                    | `UserProfile`       | Admin         | 200, 400, 401, 403, 500      |
| `/api/auth/users/[id]`                | DELETE | —                                                       | `{}`                | Admin         | 200, 401, 403, 404, 500      |
| `/api/inventory/categories`           | GET    | —                                                       | `Category[]`        | Yes           | 200, 401, 500                |
| `/api/inventory/categories`           | POST   | `{ name: string }`                                      | `Category`          | Admin         | 201, 400, 401, 403, 500      |
| `/api/inventory/categories/[id]`      | PUT    | `{ name: string }`                                      | `Category`          | Admin         | 200, 400, 401, 403, 404, 500 |
| `/api/inventory/categories/[id]`      | DELETE | —                                                       | `{}`                | Admin         | 200, 400, 401, 403, 404, 500 |
| `/api/inventory/products`             | GET    | Query: `?search=&category=&status=&minPrice=&maxPrice=` | `ProductListItem[]` | Yes           | 200, 401, 500                |
| `/api/inventory/products`             | POST   | `CreateProductInput` (multipart)                        | `Product`           | Admin         | 201, 400, 401, 403, 500      |
| `/api/inventory/products/[id]`        | GET    | —                                                       | `ProductDetail`     | Yes           | 200, 401, 404, 500           |
| `/api/inventory/products/[id]`        | PUT    | `UpdateProductInput` (multipart)                        | `Product`           | Admin         | 200, 400, 401, 403, 404, 500 |
| `/api/inventory/products/[id]`        | DELETE | —                                                       | `{}`                | Admin         | 200, 401, 403, 404, 500      |
| `/api/inventory/products/[id]/status` | PATCH  | `{ status: AvailabilityStatus }`                        | `Product`           | Admin         | 200, 400, 401, 403, 404, 500 |
| `/api/inventory/products/[id]/images` | POST   | `multipart/form-data`                                   | `ProductImage`      | Admin         | 201, 400, 401, 403, 404, 500 |
| `/api/inventory/products/[id]/images` | DELETE | `{ imageId: string }`                                   | `{}`                | Admin         | 200, 401, 403, 404, 500      |

### Validation Module

```typescript
// src/core/domain/validation.ts — Pure functions, ZERO dependencies on other layers

export function validateCategoryName(name: unknown): { valid: boolean; error?: string } { ... }
export function validateProductInput(data: unknown): { valid: boolean; errors: string[] } { ... }
export function validateAvailabilityStatus(status: unknown): { valid: boolean; error?: string } { ... }
export function validateImageMimeType(mimeType: string): boolean { ... }
export function validatePriceRange(min?: number, max?: number): { valid: boolean; error?: string } { ... }
export function validateUserRole(role: unknown): { valid: boolean; error?: string } { ... }
export function validateLoginCredentials(data: unknown): { valid: boolean; errors: string[] } { ... }
```

All validation is centralized in pure functions so it can be reused across services and API routes, and tested independently (including property-based testing).

## Data Models

### Database Schema (Supabase Postgres)

```sql
-- Categories table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  category_id UUID NOT NULL REFERENCES categories(id),
  availability_status TEXT NOT NULL DEFAULT 'Available'
    CHECK (availability_status IN ('Available', 'Sold', 'Reserved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_status ON products(availability_status);
CREATE INDEX idx_products_price ON products(price);

-- Product images table
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product ON product_images(product_id);

-- Users table (Auth module — links to Supabase auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_auth_id ON users(auth_id);
CREATE INDEX idx_users_role ON users(role);
```

### TypeScript Types

```typescript
// src/core/domain/types.ts

export type AvailabilityStatus = "Available" | "Sold" | "Reserved";

export interface Category {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category_id: string;
  availability_status: AvailabilityStatus;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  storage_path: string;
  display_order: number;
  created_at: string;
}

// Composite types for API responses
export interface ProductListItem {
  id: string;
  name: string;
  price: number;
  availability_status: AvailabilityStatus;
  category_name: string;
  primary_image_url: string | null;
}

export interface ProductDetail extends Product {
  category: Category;
  images: ProductImage[];
}

// Input types
export interface CreateProductInput {
  name: string;
  description?: string;
  price: number;
  category_id: string;
  availability_status?: AvailabilityStatus; // defaults to 'Available'
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  price?: number;
  category_id?: string;
  availability_status?: AvailabilityStatus;
}

export interface ProductFilters {
  search?: string; // case-insensitive name search
  category_id?: string;
  status?: AvailabilityStatus;
  min_price?: number;
  max_price?: number;
}

// --- Auth Module Types (loosely coupled — no inventory domain imports) ---

/**
 * User role — determines access level
 */
export type UserRole = "admin" | "user";

/**
 * User profile stored in the `users` table
 * Links to Supabase auth.users via auth_id
 */
export interface UserProfile {
  id: string;
  auth_id: string;
  email: string;
  display_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

/**
 * Authenticated session context — used by auth middleware
 */
export interface AuthSession {
  authId: string;
  email: string;
  userProfile: UserProfile | null;
}
```

### Supabase Storage

- Bucket: `product-images` (public read, authenticated write)
- Path convention: `products/{product_id}/{uuid}.{ext}`
- Supported MIME types: `image/jpeg`, `image/png`, `image/webp`

### Serialization

Product records are serialized to/from JSON for API communication. The `Product` TypeScript interface maps 1:1 to the Postgres row, with `price` as a number (parsed from Postgres `NUMERIC`). Dates are ISO 8601 strings. The round-trip property (Requirement 9.7) ensures that `JSON.parse(JSON.stringify(product))` produces an equivalent object for all valid products.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Category create round-trip

_For any_ valid category name (non-empty, non-whitespace, unique), creating a category and then retrieving it by ID should produce a category with the same name.

**Validates: Requirements 1.1**

### Property 2: Category name validation rejects invalid names

_For any_ string that is empty or composed entirely of whitespace, category creation should be rejected. _For any_ category name that already exists in the registry, creating a second category with the same name should be rejected with a duplicate error.

**Validates: Requirements 1.2, 1.3**

### Property 3: Category rename preserves product associations

_For any_ category with associated products, renaming the category should result in all previously associated products still referencing that category, and the category's new name should be reflected when querying those products.

**Validates: Requirements 1.4**

### Property 4: Category with products cannot be deleted

_For any_ category that has at least one associated product, attempting to delete the category should fail with an error, and the category and all its products should remain unchanged.

**Validates: Requirements 1.6**

### Property 5: Product create round-trip with default status

_For any_ valid product input (name, price, category_id), creating a product without specifying availability_status and then retrieving it should produce a product with all input fields matching and availability_status set to "Available".

**Validates: Requirements 2.1, 2.5**

### Property 6: Product validation rejects missing required fields

_For any_ product input that is missing one or more required fields (name, price, category_id), creation or update should be rejected with a validation error that lists the specific missing fields.

**Validates: Requirements 2.3, 2.4, 6.3**

### Property 7: Catalog list items contain all required fields

_For any_ product in the catalog list response, the item should contain a non-null name, price, availability_status, category_name, and primary_image_url (or null only if no images exist).

**Validates: Requirements 3.1**

### Property 8: Product detail contains all required fields

_For any_ product retrieved via the detail endpoint, the response should contain all images, name, price, description, category (with name), and current availability_status.

**Validates: Requirements 4.1**

### Property 9: Status update round-trip

_For any_ product and any valid availability status ("Available", "Sold", "Reserved"), updating the product's status and then retrieving the product should show the new status.

**Validates: Requirements 5.1**

### Property 10: Status validation accepts only valid values

_For any_ string that is not one of "Available", "Sold", or "Reserved", attempting to set it as a product's availability*status should be rejected. \_For any* of the three valid values, the update should succeed.

**Validates: Requirements 5.2**

### Property 11: Product update round-trip

_For any_ existing product and any valid partial update (changed name, price, description, or category_id), applying the update and then retrieving the product should reflect exactly the changed fields while preserving unchanged fields.

**Validates: Requirements 6.1**

### Property 12: Name search filter is case-insensitive and correct

_For any_ set of products and any search term, filtering by name should return exactly the products whose name contains the search term (case-insensitive) — no false positives and no false negatives.

**Validates: Requirements 8.1**

### Property 13: Combined filters apply AND logic

_For any_ set of products and any combination of active filters (search term, category, status, price range), the filtered results should contain exactly the products that satisfy ALL active filters simultaneously.

**Validates: Requirements 8.2, 8.3, 8.4, 8.5**

### Property 14: Invalid API request body returns 400

_For any_ API endpoint that expects a request body, sending a malformed or empty body should return HTTP 400 with a JSON error response containing a descriptive message.

**Validates: Requirements 9.6**

### Property 15: Product JSON serialization round-trip

_For any_ valid Product object, `JSON.parse(JSON.stringify(product))` should produce an object deeply equal to the original, preserving all field types and values.

**Validates: Requirements 9.7**

### Property 16: Image MIME type validation

_For any_ MIME type string, the validation function should return `true` if and only if the MIME type is one of `image/jpeg`, `image/png`, or `image/webp`.

**Validates: Requirements 10.1, 10.2**

### Property 17: Role-based API access control

_For any_ API mutation endpoint (POST, PUT, PATCH, DELETE on inventory or user management routes) and any authenticated user, the endpoint should return HTTP 403 if and only if the user's role is "user". Admin-role requests should not be blocked by authorization. User-role requests to read-only endpoints (GET) should succeed.

**Validates: Requirements 1.7, 2.7, 5.4, 6.5, 7.4, 9.8, 13.1, 13.2, 13.4, 14.6**

### Property 18: Unauthenticated mutation requests return 401

_For any_ API mutation endpoint (POST, PUT, PATCH, DELETE), sending a request without a valid authentication session should return HTTP 401 with error code "UNAUTHENTICATED".

**Validates: Requirements 9.8, 12.4**

### Property 19: New user profile defaults to "user" role

_For any_ new user creation (signup or admin-created), the resulting UserProfile record should have role set to "user" unless explicitly overridden by an admin.

**Validates: Requirements 13.6, 14.2**

## Error Handling

### API Error Response Format

All API errors return a consistent JSON structure:

```typescript
interface ApiError {
  error: string; // Human-readable error message
  code: string; // Machine-readable error code (e.g., "VALIDATION_ERROR", "NOT_FOUND")
  details?: string[]; // Optional list of specific issues (e.g., missing field names)
}
```

### Error Scenarios

| Scenario                    | HTTP Status | Error Code             | Example                                                            |
| --------------------------- | ----------- | ---------------------- | ------------------------------------------------------------------ |
| Missing required fields     | 400         | `VALIDATION_ERROR`     | `{ error: "Missing required fields", details: ["name", "price"] }` |
| Duplicate category name     | 400         | `DUPLICATE_NAME`       | `{ error: "Category name already exists" }`                        |
| Invalid availability status | 400         | `INVALID_STATUS`       | `{ error: "Status must be Available, Sold, or Reserved" }`         |
| Unsupported image format    | 400         | `INVALID_IMAGE_FORMAT` | `{ error: "Supported formats: JPEG, PNG, WebP" }`                  |
| Invalid price (negative)    | 400         | `VALIDATION_ERROR`     | `{ error: "Price must be >= 0" }`                                  |
| Product not found           | 404         | `NOT_FOUND`            | `{ error: "Product not found" }`                                   |
| Category not found          | 404         | `NOT_FOUND`            | `{ error: "Category not found" }`                                  |
| Category in use (delete)    | 400         | `CATEGORY_IN_USE`      | `{ error: "Cannot delete category with associated products" }`     |
| Malformed JSON body         | 400         | `INVALID_BODY`         | `{ error: "Invalid request body" }`                                |
| Unauthenticated request     | 401         | `UNAUTHENTICATED`      | `{ error: "Authentication required" }`                             |
| Unauthorized (wrong role)   | 403         | `FORBIDDEN`            | `{ error: "Admin access required" }`                               |
| Invalid credentials         | 401         | `INVALID_CREDENTIALS`  | `{ error: "Invalid email or password" }`                           |
| Self-demotion attempt       | 400         | `SELF_DEMOTION`        | `{ error: "Cannot change your own role to user" }`                 |
| Supabase DB error           | 500         | `INTERNAL_ERROR`       | `{ error: "Internal server error" }`                               |
| Supabase Storage error      | 500         | `STORAGE_ERROR`        | `{ error: "Image upload failed" }`                                 |

### Error Handling Strategy

1. **Auth middleware layer** (`src/core/infrastructure/authMiddleware.ts`): Validates Supabase Auth session and checks user role before any business logic runs. Returns 401 for missing/invalid sessions, 403 for insufficient role. This runs first in all protected API routes.
2. **Validation layer** (`src/core/domain/validation.ts`): Pure functions validate inputs before any DB call. Returns structured errors with field-level detail. Zero dependencies on other layers.
3. **Service layer** (`src/core/services/`): Services call validation before repository operations. They throw typed domain errors (e.g., `ValidationError`, `CategoryInUseError`, `InvalidImageFormatError`) that carry structured error information.
4. **Repository layer**: Catches Supabase errors, wraps them in typed exceptions. Never exposes raw Supabase error messages to clients.
5. **API route layer**: Catches all errors from services, maps domain errors to appropriate HTTP status codes and the `ApiError` format. Uses a shared error handler utility. This is the only layer that knows about HTTP semantics.
6. **Client layer**: Pages and pure components display error messages received as props. Form validation errors highlight specific fields. Components never catch or handle API errors directly — pages handle errors and pass error state down as props.

## Testing Strategy

### Property-Based Tests (fast-check)

The project will use [fast-check](https://github.com/dubzzz/fast-check) for property-based testing, integrated with the existing test runner (Jest or Vitest).

Each correctness property from the design maps to a single property-based test with a minimum of 100 iterations. Tests target the pure logic layer (validation functions, serialization, filter logic) and service/repository layer (with mocked repositories injected via constructor).

**Configuration:**

- Library: `fast-check`
- Minimum iterations: 100 per property
- Tag format: `Feature: saree-inventory-management, Property {N}: {title}`

**Property test targets:**

- `validation.ts` — Properties 2, 6, 10, 14, 16 (input validation, pure functions)
- `types.ts` — Property 15 (JSON round-trip)
- Filter/search logic — Properties 12, 13 (filter correctness)
- Service layer (with mock repositories injected) — Properties 1, 3, 4, 5, 7, 8, 9, 11 (CRUD round-trips via services)
- Auth middleware (with mock user repository) — Properties 17, 18 (RBAC enforcement, unauthenticated rejection)
- AuthService (with mock user repository) — Property 19 (default role on user creation)

### Unit Tests (Example-Based)

Example-based tests cover specific scenarios, edge cases, and pure component behavior:

- **ProductAvailabilityBadge molecule**: Renders correct color for each status (Req 3.2)
- **ProductCard organism**: Renders all required fields, click callback fires with product ID (Req 3.3)
- **ImageGallery organism**: Navigation controls with multiple images (Req 4.2)
- **CategoryManager organism**: Renders all categories, fires callbacks for create/edit/delete (Req 2.6, 6.4)
- **ConfirmDialog organism**: Renders with message, fires confirm/cancel callbacks (Req 7.2)
- **Service layer**: Correct error types thrown for invalid inputs
- **AuthService**: Self-demotion prevention throws SelfDemotionError (Req 14.5)
- **Auth middleware**: Returns 401 for missing token, 403 for user-role on mutation (Req 9.8, 13.4)
- **LoginForm organism**: Renders email/password fields, fires onSubmit callback, displays error message (Req 12.1, 12.2)
- **UserManagementTable organism**: Renders user list with roles, fires role-change callback (Req 14.3)
- **UserRoleBadge molecule**: Renders correct color for admin (blue) and user (gray) roles
- **API status codes**: Correct codes for each scenario (Req 9.4)
- **JSON content-type**: All API responses are JSON (Req 9.3)

All component tests verify pure rendering behavior — props in, expected JSX out. No mocking of API calls inside components (because components don't make API calls).

### Integration Tests

Integration tests verify end-to-end flows with a real or test Supabase instance:

- **Product lifecycle**: Create → Read → Update → Delete with images (Req 2.2, 6.2, 7.1, 7.3)
- **Image storage**: Upload → URL accessible → Delete cascade (Req 10.3, 10.4)
- **Status update reflects in catalog**: Update status → Reload catalog → Verify (Req 5.3)
- **API endpoint availability**: All CRUD endpoints respond (Req 9.1, 9.2, 9.5)
- **Auth flow**: Login → session persists → logout → session cleared (Req 12.1, 12.3, 12.5)
- **Role enforcement end-to-end**: Admin can create product, user cannot (Req 13.1, 13.2)
- **User management lifecycle**: Admin creates user → updates role → deletes user (Req 14.2, 14.4, 14.7)
- **Unauthenticated redirect**: Access protected page without session → redirect to /login (Req 12.4)

### Responsive / Visual Tests

- Manual or snapshot-based testing at 320px, 375px, 768px, 1024px viewports (Req 11.1, 11.2, 11.3, 11.4)
