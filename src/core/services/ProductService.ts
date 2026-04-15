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

  async createProduct(input: CreateProductInput): Promise<Product> {
    const validation = validateProductInput(input);
    if (!validation.valid) {
      throw new Error(validation.errors?.join(", ") || "Invalid product input");
    }
    return this.productRepository.create(input);
  }

  async updateProduct(
    productId: string,
    input: UpdateProductInput,
  ): Promise<Product> {
    const product = await this.productRepository.findById(productId);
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

    return this.productRepository.update(productId, input);
  }

  async deleteProduct(productId: string): Promise<void> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new ProductNotFoundError(productId);
    }
    await this.productRepository.delete(productId);
  }

  async findProductById(productId: string): Promise<ProductDetail | null> {
    return this.productRepository.findById(productId);
  }

  async findAllProducts(filters?: ProductFilters): Promise<ProductListItem[]> {
    return this.productRepository.findAll(filters);
  }
}
