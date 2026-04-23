/**
 * Category Management API Routes
 *
 * GET /api/inventory/categories — List all categories (auth required)
 * POST /api/inventory/categories — Create new category (admin-only)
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

interface CreateCategoryRequest {
  name: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleCategoryManagementRequest(
  request: NextApiRequest,
  response: NextApiResponse<Category[] | Category | ErrorResponse>,
): Promise<void> {
  // Validate request method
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

    // Validate authentication
    const authResult = await validateAuthSession(
      request,
      supabaseServerClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
      return;
    }

    // Handle GET — List all categories (auth required)
    if (request.method === "GET") {
      const categoryRepository = new SupabaseCategoryRepository(
        supabaseServerClient,
      );
      const categoryService = new CategoryService(
        categoryRepository,
        new SupabaseProductRepository(supabaseServerClient),
      );

      const categories = await categoryService.findAllCategories(organizationId);

      response.status(200).json(categories);
      return;
    }

    // Handle POST — Create new category (admin-only)
    if (request.method === "POST") {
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

      const { name } = request.body as CreateCategoryRequest;

      const categoryRepository = new SupabaseCategoryRepository(
        supabaseServerClient,
      );
      const categoryService = new CategoryService(
        categoryRepository,
        new SupabaseProductRepository(supabaseServerClient),
      );

      const newCategory = await categoryService.createCategory(name.trim(), organizationId);

      response.status(201).json(newCategory);
      return;
    }
  } catch (error) {
    console.error("Category management error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
