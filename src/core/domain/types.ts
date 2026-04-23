/**
 * Domain Types for Clothing Inventory Management System
 *
 * This module defines all core domain entities and types.
 * Zero dependencies on other layers — pure type definitions.
 */

export type AvailabilityStatus = "Available" | "Sold" | "Reserved";

export interface Category {
  id: string;
  name: string;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

// Product — common fields only, no sku/stock/status
export interface Product {
  id: string;
  name: string;
  description: string | null;
  purchase_price: number;
  sell_price: number;
  category_id: string | null;
  organization_id: string;
  created_at: string;
  updated_at: string;
}

export interface VariantImage {
  id: string;
  variant_id: string;
  product_id: string;
  url: string;
  storage_path: string;
  display_order: number;
  created_at: string;
}

// Variant — has its own sku, stock, status, images
export interface ProductVariant {
  id: string;
  product_id: string;
  color_name: string;
  sku: string | null;
  stock_count: number;
  availability_status: AvailabilityStatus;
  sell_price: number | null; // null = use product sell_price
  organization_id: string;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductVariantDetail extends ProductVariant {
  images: VariantImage[];
}

// For catalog list — one card per VARIANT (image + stock per color)
export interface VariantCatalogItem {
  // product info
  product_id: string;
  product_name: string;
  sell_price: number;
  // variant info
  variant_id: string;
  color_name: string;
  sku: string | null;
  stock_count: number;
  availability_status: AvailabilityStatus;
  primary_image_url: string | null;
}

// Variant summary for catalog card expand view
export interface VariantSummary {
  variant_id: string;
  color_name: string;
  sku: string | null;
  stock_count: number;
  availability_status: AvailabilityStatus;
  sell_price: number | null;
  primary_image_url: string | null;
}

// For catalog list — show first variant's image and aggregate stock
export interface ProductListItem {
  id: string;
  name: string;
  purchase_price: number;
  sell_price: number;
  total_stock: number;
  variant_count: number;
  primary_image_url: string | null;
  availability_status: AvailabilityStatus; // derived from variants
  variants: VariantSummary[];
}

// Full product detail
export interface ProductDetail extends Product {
  category: Category | null;
  variants: ProductVariantDetail[];
}

export interface CreateProductInput {
  name: string;
  description?: string;
  purchase_price: number;
  sell_price: number;
  category_id?: string;
}

export interface UpdateProductInput {
  name?: string;
  description?: string;
  purchase_price?: number;
  sell_price?: number;
  category_id?: string;
}

export interface CreateVariantInput {
  color_name: string;
  sku?: string;
  stock_count: number;
  availability_status?: AvailabilityStatus;
  sell_price?: number;
  display_order?: number;
}

export interface UpdateVariantInput {
  color_name?: string;
  sku?: string;
  stock_count?: number;
  availability_status?: AvailabilityStatus;
  sell_price?: number | null;
  display_order?: number;
}

export interface ProductFilters {
  search?: string;
  status?: AvailabilityStatus;
}

export interface CategoryDistribution {
  id: string;
  name: string;
  count: number;
}

export interface StatusDistribution {
  status: AvailabilityStatus;
  count: number;
}

export interface InventoryAnalytics {
  totalProducts: number;
  totalVariants: number;
  totalItems: number; // total stock across all variants
  lowStockVariants: number;
  outOfStockVariants: number;
  totalInventoryValuePurchase: number;
  totalInventoryValueSell: number;
  potentialProfit: number;
  categoryDistribution: CategoryDistribution[];
  statusDistribution: StatusDistribution[];
}

export interface ApiError {
  error: string;
  code: string;
  details?: string[];
}

export type UserRole = "admin" | "user";

export interface UserProfile {
  id: string;
  auth_id: string;
  email: string;
  display_name: string;
  role: UserRole;
  organization_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthSession {
  authId: string;
  email: string;
  userProfile: UserProfile | null;
}
