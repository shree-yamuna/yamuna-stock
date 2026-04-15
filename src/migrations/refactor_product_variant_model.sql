-- Migration: Refactor product/variant model
-- Product: name, description, purchase_price, sell_price (common fields)
-- Variant: color_name, sku, stock_count, availability_status, sell_price (override), images
-- Date: 2026-04-15

ALTER TABLE products
  ADD COLUMN IF NOT EXISTS purchase_price NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sell_price NUMERIC DEFAULT 0;

ALTER TABLE product_variants
  ADD COLUMN IF NOT EXISTS sku TEXT,
  ADD COLUMN IF NOT EXISTS availability_status TEXT NOT NULL DEFAULT 'Available'
    CHECK (availability_status = ANY (ARRAY['Available','Sold','Reserved'])),
  ADD COLUMN IF NOT EXISTS sell_price NUMERIC DEFAULT NULL;

ALTER TABLE products
  ALTER COLUMN price DROP NOT NULL,
  ALTER COLUMN stock_count SET DEFAULT 0,
  ALTER COLUMN availability_status SET DEFAULT 'Available';

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_variants_sku
  ON product_variants(sku) WHERE sku IS NOT NULL;
