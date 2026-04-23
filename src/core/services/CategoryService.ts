/**
 * Category Service
 *
 * Business logic for category management.
 * Depends on repository interfaces (dependency inversion).
 * No direct Supabase imports — all data access via repositories.
 */

import type {
  ICategoryRepository,
  IProductRepository,
} from "@/core/repositories/interfaces";
import type { Category } from "@/core/domain/types";
import { validateCategoryName } from "@/core/domain/validation";

/**
 * Error thrown when attempting to delete a category that has products
 */
export class CategoryInUseError extends Error {
  constructor(categoryName: string) {
    super(
      `Category "${categoryName}" is in use and cannot be deleted. Remove all products from this category first.`,
    );
    this.name = "CategoryInUseError";
  }
}

/**
 * Error thrown when a category is not found
 */
export class CategoryNotFoundError extends Error {
  constructor(categoryId: string) {
    super(`Category with ID "${categoryId}" not found`);
    this.name = "CategoryNotFoundError";
  }
}

/**
 * CategoryService handles all category-related business logic
 */
export class CategoryService {
  constructor(
    private categoryRepository: ICategoryRepository,
    private productRepository: IProductRepository,
  ) {}

  /**
   * Create a new category
   * @param name - Category name (will be trimmed)
   * @returns The created category
   */
  async createCategory(name: string, organizationId: string): Promise<Category> {
    // Validate category name
    const validation = validateCategoryName(name);
    if (!validation.valid) {
      throw new Error(validation.error || "Invalid category name");
    }

    return this.categoryRepository.create(name.trim(), organizationId);
  }

  /**
   * Rename an existing category
   * @param categoryId - ID of the category to rename
   * @param newName - New category name (will be trimmed)
   * @returns The updated category
   */
  async renameCategory(categoryId: string, newName: string, organizationId: string): Promise<Category> {
    // Validate new name
    const validation = validateCategoryName(newName);
    if (!validation.valid) {
      throw new Error(validation.error || "Invalid category name");
    }

    // Verify category exists
    const category = await this.categoryRepository.findById(categoryId, organizationId);
    if (!category) {
      throw new CategoryNotFoundError(categoryId);
    }

    return this.categoryRepository.update(categoryId, newName.trim(), organizationId);
  }

  /**
   * Delete a category
   * Throws CategoryInUseError if the category has products
   * @param categoryId - ID of the category to delete
   */
  async deleteCategory(categoryId: string, organizationId: string): Promise<void> {
    // Verify category exists
    const category = await this.categoryRepository.findById(categoryId, organizationId);
    if (!category) {
      throw new CategoryNotFoundError(categoryId);
    }

    // Check if category has products
    const hasProducts = await this.categoryRepository.hasProducts(categoryId, organizationId);
    if (hasProducts) {
      throw new CategoryInUseError(category.name);
    }

    await this.categoryRepository.delete(categoryId, organizationId);
  }

  /**
   * Find all categories
   * @returns Array of all categories
   */
  async findAllCategories(organizationId: string): Promise<Category[]> {
    return this.categoryRepository.findAll(organizationId);
  }

  /**
   * Find a category by ID
   * @param categoryId - ID of the category to find
   * @returns The category or null if not found
   */
  async findCategoryById(categoryId: string, organizationId: string): Promise<Category | null> {
    return this.categoryRepository.findById(categoryId, organizationId);
  }
}
