/**
 * Repository Interfaces for Clothing Inventory Management System
 *
 * Defines contracts for data access operations.
 * Implementations depend on these interfaces, not the other way around (dependency inversion).
 * Zero Supabase imports — pure abstractions.
 */

import {
  Category,
  Product,
  VariantImage,
  ProductListItem,
  ProductDetail,
  CreateProductInput,
  UpdateProductInput,
  ProductFilters,
  UserProfile,
  UserRole,
  ProductVariant,
  ProductVariantDetail,
  CreateVariantInput,
  UpdateVariantInput,
  InventoryAnalytics,
} from "../domain/types";

/**
 * Category repository interface
 */
export interface ICategoryRepository {
  findAll(): Promise<Category[]>;
  findById(categoryId: string): Promise<Category | null>;
  create(name: string): Promise<Category>;
  update(categoryId: string, name: string): Promise<Category>;
  delete(categoryId: string): Promise<void>;
  hasProducts(categoryId: string): Promise<boolean>;
}

/**
 * Product repository interface
 */
export interface IProductRepository {
  findAll(filters?: ProductFilters): Promise<ProductListItem[]>;
  findById(productId: string): Promise<ProductDetail | null>;
  create(data: CreateProductInput): Promise<Product>;
  update(productId: string, data: UpdateProductInput): Promise<Product>;
  delete(productId: string): Promise<void>;
  getAnalyticsSummary(): Promise<InventoryAnalytics>;
}

/**
 * Image repository interface — handles variant image storage operations
 */
export interface IImageRepository {
  upload(
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
  ): Promise<VariantImage>;
  delete(imageId: string): Promise<void>;
  deleteAllForProduct(productId: string): Promise<void>;
  findByProductId(productId: string): Promise<VariantImage[]>;
}

/**
 * User repository interface
 */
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

/**
 * Variant repository interface
 */
export interface IVariantRepository {
  findByProductId(productId: string): Promise<ProductVariantDetail[]>;
  findById(variantId: string): Promise<ProductVariantDetail | null>;
  create(productId: string, data: CreateVariantInput): Promise<ProductVariant>;
  update(variantId: string, data: UpdateVariantInput): Promise<ProductVariant>;
  delete(variantId: string): Promise<void>;
  uploadImage(
    variantId: string,
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
  ): Promise<VariantImage>;
  deleteImage(imageId: string): Promise<void>;
}
