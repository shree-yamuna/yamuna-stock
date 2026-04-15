# Database Migrations

This directory contains SQL migration files for the Clothing Inventory Management System.

## Applied Migrations

### 1. Initial Schema (20260414092802)

- Created base tables: categories, products, product_images, users

### 2. Auth Setup (20260414092939)

- Configured Supabase authentication
- Set up auth policies

### 3. Manual Email Confirm (20260414105941)

- Enabled manual email confirmation for auth users

### 4. Seed Categories (20260414105941)

- Added initial product categories

### 5. Setup Storage (20260414110311)

- Configured Supabase Storage for product images
- Set up storage policies

### 6. Add Category Schemas (20260414112256)

- Added category relationship to products

### 7. Add Inventory Tables (20260414183819)

- Created product_images table with proper relationships

### 8. Add Price and Status to Products (20260414185747)

- Added price column to products table
- Added availability_status column to products table

### 9. Add SKU and Stock to Products (20260414191640)

- Added sku column (text, unique) to products table
- Added stock_count column (integer, default 0) to products table

### 10. Make Price and Category Optional (2026-04-15)

- Made price column nullable (was required)
- Made category_id column nullable (was required)
- Updated product model to support products without price or category assignment

## Migration Strategy

All migrations are applied to the Supabase project via the MCP server:

- Project: "Shree Yamuna" (mcgujasutgciaeaweqbw)
- Region: ap-south-1

## Current Schema

### products table

```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price NUMERIC,                    -- nullable (optional)
  sku TEXT UNIQUE,
  stock_count INTEGER DEFAULT 0,
  category_id UUID,                 -- nullable (optional)
  availability_status TEXT NOT NULL DEFAULT 'Available',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

### categories table

```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now()
);
```

### product_images table

```sql
CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL,
  url TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT now(),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
```

### users table

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id UUID NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  FOREIGN KEY (auth_id) REFERENCES auth.users(id) ON DELETE CASCADE
);
```

## Notes

- All migrations are idempotent where possible
- Foreign key constraints are properly configured
- Row Level Security (RLS) policies are applied per table
- Timestamps use UTC timezone
