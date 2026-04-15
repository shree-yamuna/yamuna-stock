/**
 * Image Service
 *
 * Business logic for product image management.
 * Depends on repository interfaces (dependency inversion).
 * No direct Supabase imports — all data access via repositories.
 */

import type { IImageRepository } from "@/core/repositories/interfaces";
import type { VariantImage } from "@/core/domain/types";
import { validateImageMimeType } from "@/core/domain/validation";

/**
 * Error thrown when image upload fails
 */
export class ImageUploadError extends Error {
  constructor(message: string) {
    super(`Image upload failed: ${message}`);
    this.name = "ImageUploadError";
  }
}

/**
 * ImageService handles all product image-related business logic
 */
export class ImageService {
  constructor(private imageRepository: IImageRepository) {}

  /**
   * Upload a product image
   * @param productId - ID of the product
   * @param file - File to upload (must be valid image MIME type)
   * @param displayOrder - Optional display order for the image
   * @returns The created product image
   */
  async uploadProductImage(
    productId: string,
    file: {
      buffer: Buffer;
      mimetype: string;
      originalname: string;
    },
    displayOrder?: number,
  ): Promise<VariantImage> {
    // Validate MIME type
    const isValidMimeType = validateImageMimeType(file.mimetype);
    if (!isValidMimeType) {
      throw new ImageUploadError("Invalid image MIME type");
    }

    return this.imageRepository.upload(
      productId,
      file.buffer,
      file.originalname,
      file.mimetype,
    );
  }

  /**
   * Delete a product image
   * @param imageId - ID of the image to delete
   */
  async deleteProductImage(imageId: string): Promise<void> {
    await this.imageRepository.delete(imageId);
  }

  /**
   * Find all images for a product
   * @param productId - ID of the product
   * @returns Array of product images
   */
  async findImagesByProductId(productId: string): Promise<VariantImage[]> {
    return this.imageRepository.findByProductId(productId);
  }

  /**
   * Delete all images for a product
   * @param productId - ID of the product
   */
  async deleteAllProductImages(productId: string): Promise<void> {
    await this.imageRepository.deleteAllForProduct(productId);
  }
}
