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
  Organization,
} from "../domain/types";

/**
 * Category repository interface
 */
export interface ICategoryRepository {
  findAll(organizationId: string): Promise<Category[]>;
  findById(
    categoryId: string,
    organizationId: string,
  ): Promise<Category | null>;
  create(name: string, organizationId: string): Promise<Category>;
  update(
    categoryId: string,
    name: string,
    organizationId: string,
  ): Promise<Category>;
  delete(categoryId: string, organizationId: string): Promise<void>;
  hasProducts(categoryId: string, organizationId: string): Promise<boolean>;
}

/**
 * Product repository interface
 */
export interface IProductRepository {
  findAll(
    organizationId: string,
    filters?: ProductFilters,
  ): Promise<ProductListItem[]>;
  findById(
    productId: string,
    organizationId: string,
  ): Promise<ProductDetail | null>;
  create(data: CreateProductInput, organizationId: string): Promise<Product>;
  update(
    productId: string,
    data: UpdateProductInput,
    organizationId: string,
  ): Promise<Product>;
  delete(productId: string, organizationId: string): Promise<void>;
  getAnalyticsSummary(organizationId: string): Promise<InventoryAnalytics>;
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
    organizationId: string,
  ): Promise<VariantImage>;
  delete(imageId: string, organizationId: string): Promise<void>;
  deleteAllForProduct(productId: string, organizationId: string): Promise<void>;
  findByProductId(
    productId: string,
    organizationId: string,
  ): Promise<VariantImage[]>;
}

/**
 * User repository interface
 */
export interface IUserRepository {
  findByAuthId(authId: string): Promise<UserProfile | null>;
  findById(userId: string): Promise<UserProfile | null>;
  findAll(organizationId: string): Promise<UserProfile[]>;
  create(
    authId: string,
    email: string,
    displayName: string,
    organizationId: string,
    role?: UserRole,
  ): Promise<UserProfile>;
  updateRole(
    userId: string,
    role: UserRole,
    organizationId: string,
  ): Promise<UserProfile>;
  delete(userId: string, organizationId: string): Promise<void>;
}

/**
 * Organization repository interface
 */
export interface IOrganizationRepository {
  findById(id: string): Promise<Organization | null>;
  create(name: string): Promise<Organization>;
  update(id: string, name: string): Promise<Organization>;
  delete(id: string): Promise<void>;
}

/**
 * Variant repository interface
 */
export interface IVariantRepository {
  findByProductId(
    productId: string,
    organizationId: string,
  ): Promise<ProductVariantDetail[]>;
  findById(
    variantId: string,
    organizationId: string,
  ): Promise<ProductVariantDetail | null>;
  create(
    productId: string,
    data: CreateVariantInput,
    organizationId: string,
  ): Promise<ProductVariant>;
  update(
    variantId: string,
    data: UpdateVariantInput,
    organizationId: string,
  ): Promise<ProductVariant>;
  delete(variantId: string, organizationId: string): Promise<void>;
  decrementStock(
    variantId: string,
    quantity: number,
    organizationId: string,
  ): Promise<ProductVariant>;
  uploadImage(
    variantId: string,
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
    organizationId: string,
  ): Promise<VariantImage>;
  deleteImage(imageId: string, organizationId: string): Promise<void>;
}
