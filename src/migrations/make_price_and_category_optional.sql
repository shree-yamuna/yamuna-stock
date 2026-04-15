-- Migration: Make price and category_id optional in products table
-- Description: Refactor product model to remove price and category requirements
-- Date: 2026-04-15

-- Make price and category_id columns nullable
ALTER TABLE products
ALTER COLUMN price DROP NOT NULL,
ALTER COLUMN category_id DROP NOT NULL;

-- Add comment documenting the change
COMMENT ON COLUMN products.price IS 'Product price (optional - can be null)';
COMMENT ON COLUMN products.category_id IS 'Product category reference (optional - can be null)';
