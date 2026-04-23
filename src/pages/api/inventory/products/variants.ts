/**
 * GET /api/inventory/products/variants
 * Returns all product variants flat for the catalog view.
 * Supports search and status filters.
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import {
  validateAuthSession,
  requireAuth,
} from "@/core/infrastructure/authMiddleware";
import type {
  VariantCatalogItem,
  AvailabilityStatus,
} from "@/core/domain/types";

interface ErrorResponse {
  error: string;
  code: string;
}

export default async function handleVariantCatalogRequest(
  request: NextApiRequest,
  response: NextApiResponse<VariantCatalogItem[] | ErrorResponse>,
): Promise<void> {
  if (request.method !== "GET") {
    return void response
      .status(405)
      .json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }

  try {
    const supabase = getSupabaseServerClient();
    const userRepo = new SupabaseUserRepository(supabase);
    const authResult = await validateAuthSession(request, supabase, userRepo);
    if (!requireAuth(authResult, response)) return;

    const productRepo = new SupabaseProductRepository(supabase);
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      return void response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
    }

    const filters = {
      search:
        typeof request.query.search === "string"
          ? request.query.search
          : undefined,
      status:
        typeof request.query.status === "string"
          ? (request.query.status as AvailabilityStatus)
          : undefined,
    };

    const variants = await productRepo.findAllVariants(organizationId, filters);
    return void response.status(200).json(variants);
  } catch (error) {
    console.error("Variant catalog error:", error);
    return void response
      .status(500)
      .json({ error: "Internal server error", code: "INTERNAL_ERROR" });
  }
}
