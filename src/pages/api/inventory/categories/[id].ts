/**
 * Category Detail API Routes
 *
 * GET /api/inventory/categories/[id] — Get category by id (auth required)
 * PUT /api/inventory/categories/[id] — Rename category (admin-only)
 * DELETE /api/inventory/categories/[id] — Delete category (admin-only)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseCategoryRepository } from "@/core/repositories/SupabaseCategoryRepository";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { CategoryService } from "@/core/services/CategoryService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import { validateCategoryName } from "@/core/domain/validation";
import type { Category } from "@/core/domain/types";

interface UpdateCategoryRequest {
  name: string;
}

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleCategoryDetailRequest(
  request: NextApiRequest,
  response: NextApiResponse<Category | SuccessResponse | ErrorResponse>,
): Promise<void> {
  // Validate request method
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
        error: "Invalid category ID",
        code: "INVALID_REQUEST",
      });
      return;
    }

    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    // Validate authentication
    const authResult = await validateAuthSession(
      request,
      supabaseServerClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    const categoryRepository = new SupabaseCategoryRepository(
      supabaseServerClient,
    );
    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const categoryService = new CategoryService(
      categoryRepository,
      productRepository,
    );
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
      return;
    }

    // Handle GET — Get category by id (auth required)
    if (request.method === "GET") {
      const category = await categoryRepository.findById(id, organizationId);

      if (!category) {
        response.status(404).json({
          error: "Category not found",
          code: "NOT_FOUND",
        });
        return;
      }

      response.status(200).json(category);
      return;
    }

    // Handle PUT — Rename category (admin-only)
    if (request.method === "PUT") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      // Validate request body
      const nameValidation = validateCategoryName(request.body?.name);
      if (!nameValidation.valid) {
        response.status(400).json({
          error: nameValidation.error || "Invalid category name",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const { name } = request.body as UpdateCategoryRequest;

      const updatedCategory = await categoryService.renameCategory(
        id,
        name.trim(),
        organizationId,
      );

      response.status(200).json(updatedCategory);
      return;
    }

    // Handle DELETE — Delete category (admin-only)
    if (request.method === "DELETE") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      await categoryService.deleteCategory(id, organizationId);

      response.status(200).json({
        message: "Category deleted successfully",
      });
      return;
    }
  } catch (error) {
    // Handle category-specific errors
    if (
      error instanceof Error &&
      error.message.includes("Category in use") &&
      error.message.includes("cannot be deleted")
    ) {
      response.status(409).json({
        error: error.message,
        code: "CATEGORY_IN_USE",
      });
      return;
    }

    if (
      error instanceof Error &&
      error.message.includes("Category not found")
    ) {
      response.status(404).json({
        error: error.message,
        code: "NOT_FOUND",
      });
      return;
    }

    console.error("Category detail error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
