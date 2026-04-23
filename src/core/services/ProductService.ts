/**
 * Product Service
 *
 * Business logic for product management.
 * Depends on repository interfaces (dependency inversion).
 * No direct Supabase imports — all data access via repositories.
 */

import type { IProductRepository } from "@/core/repositories/interfaces";
import type {
  Product,
  ProductDetail,
  ProductListItem,
  CreateProductInput,
  UpdateProductInput,
  ProductFilters,
} from "@/core/domain/types";
import { validateProductInput } from "@/core/domain/validation";

export class ProductNotFoundError extends Error {
  constructor(productId: string) {
    super(`Product with ID "${productId}" not found`);
    this.name = "ProductNotFoundError";
  }
}

export class ProductService {
  constructor(private readonly productRepository: IProductRepository) {}

  async createProduct(input: CreateProductInput, organizationId: string): Promise<Product> {
    const validation = validateProductInput(input);
    if (!validation.valid) {
      throw new Error(validation.errors?.join(", ") || "Invalid product input");
    }
    return this.productRepository.create(input, organizationId);
  }

  async updateProduct(
    productId: string,
    input: UpdateProductInput,
    organizationId: string,
  ): Promise<Product> {
    const product = await this.productRepository.findById(productId, organizationId);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }

    if (Object.keys(input).length > 0) {
      const validation = validateProductInput({
        name: "placeholder",
        ...input,
      });
      if (!validation.valid) {
        throw new Error(
          validation.errors?.join(", ") || "Invalid product input",
        );
      }
    }

    return this.productRepository.update(productId, input, organizationId);
  }

  async deleteProduct(productId: string, organizationId: string): Promise<void> {
    const product = await this.productRepository.findById(productId, organizationId);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }
    await this.productRepository.delete(productId, organizationId);
  }

  async findProductById(productId: string, organizationId: string): Promise<ProductDetail | null> {
    return this.productRepository.findById(productId, organizationId);
  }

  async findAllProducts(organizationId: string, filters?: ProductFilters): Promise<ProductListItem[]> {
    return this.productRepository.findAll(organizationId, filters);
  }
}
