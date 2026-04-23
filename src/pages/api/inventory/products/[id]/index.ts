/**
 * Product Detail API Routes
 *
 * GET    /api/inventory/products/[id] — Get product detail (auth required)
 * PUT    /api/inventory/products/[id] — Update product (admin-only)
 * DELETE /api/inventory/products/[id] — Delete product (admin-only)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { ProductService } from "@/core/services/ProductService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import type { ProductDetail, UpdateProductInput } from "@/core/domain/types";

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleProductDetailRequest(
  request: NextApiRequest,
  response: NextApiResponse<ProductDetail | SuccessResponse | ErrorResponse>,
): Promise<void> {
  if (
    request.method !== "GET" &&
    request.method !== "PUT" &&
    request.method !== "DELETE"
  ) {
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
    return;
  }

  try {
    const { id } = request.query;

    if (!id || typeof id !== "string") {
      response.status(400).json({
        error: "Invalid product ID",
        code: "INVALID_REQUEST",
      });
      return;
    }

    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    const authResult = await validateAuthSession(
      request,
      supabaseServerClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const productService = new ProductService(productRepository);
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
      return;
    }

    if (request.method === "GET") {
      const product = await productService.findProductById(id, organizationId);

      if (!product) {
        response.status(404).json({
          error: "Product not found",
          code: "NOT_FOUND",
        });
        return;
      }

      response.status(200).json(product);
      return;
    }

    if (request.method === "PUT") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      const body = request.body as Record<string, unknown>;
      const updateInput: UpdateProductInput = {};

      if (body.name !== undefined) {
        if (typeof body.name !== "string" || !body.name.trim()) {
          response.status(400).json({
            error: "name must be a non-empty string",
            code: "VALIDATION_ERROR",
          });
          return;
        }
        updateInput.name = body.name.trim();
      }

      if (body.description !== undefined) {
        updateInput.description =
          typeof body.description === "string" ? body.description : undefined;
      }

      if (body.purchase_price !== undefined) {
        if (
          typeof body.purchase_price !== "number" ||
          body.purchase_price < 0
        ) {
          response.status(400).json({
            error: "purchase_price must be a non-negative number",
            code: "VALIDATION_ERROR",
          });
          return;
        }
        updateInput.purchase_price = body.purchase_price;
      }

      if (body.sell_price !== undefined) {
        if (typeof body.sell_price !== "number" || body.sell_price < 0) {
          response.status(400).json({
            error: "sell_price must be a non-negative number",
            code: "VALIDATION_ERROR",
          });
          return;
        }
        updateInput.sell_price = body.sell_price;
      }

      if (body.category_id !== undefined) {
        updateInput.category_id =
          typeof body.category_id === "string" ? body.category_id : undefined;
      }

      await productService.updateProduct(id, updateInput, organizationId);

      const updatedProduct = await productService.findProductById(id, organizationId);
      if (!updatedProduct) {
        response
          .status(404)
          .json({ error: "Product not found", code: "NOT_FOUND" });
        return;
      }

      response.status(200).json(updatedProduct);
      return;
    }

    if (request.method === "DELETE") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      await productService.deleteProduct(id, organizationId);
      response.status(200).json({ message: "Product deleted successfully" });
      return;
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Product with ID") &&
      error.message.includes("not found")
    ) {
      response.status(404).json({
        error: error.message,
        code: "NOT_FOUND",
      });
      return;
    }

    console.error("Product detail error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
