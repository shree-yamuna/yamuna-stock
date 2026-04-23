/**
 * Product Management API Routes
 *
 * GET  /api/inventory/products — List products with optional search filter (auth required)
 * POST /api/inventory/products — Create new product (admin-only)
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
import type {
  ProductListItem,
  CreateProductInput,
  ProductFilters,
  Product,
} from "@/core/domain/types";

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleProductManagementRequest(
  request: NextApiRequest,
  response: NextApiResponse<ProductListItem[] | Product | ErrorResponse>,
): Promise<void> {
  if (request.method !== "GET" && request.method !== "POST") {
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
    return;
  }

  try {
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

    const { search, status } = request.query;
    const filters: ProductFilters = {
      search: typeof search === "string" ? search : undefined,
      status:
        status === "Available" || status === "Sold" || status === "Reserved"
          ? status
          : undefined,
    };

    if (request.method === "GET") {
      const products = await productService.findAllProducts(organizationId, filters);
      response.status(200).json(products);
      return;
    }

    if (request.method === "POST") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      const body = request.body as Record<string, unknown>;
      const { name, purchase_price, sell_price } = body;

      if (!name || typeof name !== "string" || !name.trim()) {
        response.status(400).json({
          error: "name is required",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      if (typeof purchase_price !== "number" || purchase_price < 0) {
        response.status(400).json({
          error: "purchase_price must be a non-negative number",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      if (typeof sell_price !== "number" || sell_price < 0) {
        response.status(400).json({
          error: "sell_price must be a non-negative number",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const productInput: CreateProductInput = {
        name: name.trim(),
        description:
          typeof body.description === "string" ? body.description : undefined,
        purchase_price,
        sell_price,
        category_id:
          typeof body.category_id === "string" ? body.category_id : undefined,
      };

      const newProduct = await productService.createProduct(productInput, organizationId);
      response.status(201).json(newProduct);
      return;
    }
  } catch (error) {
    console.error("Product management error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
