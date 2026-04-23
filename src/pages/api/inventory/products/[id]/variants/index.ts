/**
 * Variant Management API
 *
 * GET  /api/inventory/products/[id]/variants — list variants (auth required)
 * POST /api/inventory/products/[id]/variants — create variant (admin only)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseVariantRepository } from "@/core/repositories/SupabaseVariantRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import type { ProductVariantDetail, ProductVariant } from "@/core/domain/types";

interface ErrorResponse {
  error: string;
  code: string;
}

export default async function handleVariantsRequest(
  request: NextApiRequest,
  response: NextApiResponse<
    ProductVariantDetail[] | ProductVariant | ErrorResponse
  >,
): Promise<void> {
  if (request.method !== "GET" && request.method !== "POST") {
    return void response
      .status(405)
      .json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }

  const { id: productId } = request.query;
  if (!productId || typeof productId !== "string") {
    return void response
      .status(400)
      .json({ error: "Invalid product ID", code: "INVALID_REQUEST" });
  }

  try {
    const supabase = getSupabaseServerClient();
    const userRepo = new SupabaseUserRepository(supabase);
    const authResult = await validateAuthSession(request, supabase, userRepo);

    if (!requireAuth(authResult, response)) return;

    const variantRepo = new SupabaseVariantRepository(supabase);
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      return void response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
    }

    if (request.method === "GET") {
      const variants = await variantRepo.findByProductId(productId, organizationId);
      return void response.status(200).json(variants);
    }

    if (request.method === "POST") {
      if (!requireAdmin(authResult, response)) return;

      const { color_name, stock_count, sku, availability_status, sell_price } =
        request.body;
      if (!color_name || typeof color_name !== "string" || !color_name.trim()) {
        return void response
          .status(400)
          .json({ error: "color_name is required", code: "VALIDATION_ERROR" });
      }
      if (typeof stock_count !== "number" || stock_count < 0) {
        return void response.status(400).json({
          error: "stock_count must be a non-negative number",
          code: "VALIDATION_ERROR",
        });
      }

      const variant = await variantRepo.create(productId, {
        color_name,
        stock_count,
        sku: typeof sku === "string" ? sku : undefined,
        availability_status:
          availability_status === "Available" ||
          availability_status === "Sold" ||
          availability_status === "Reserved"
            ? availability_status
            : undefined,
        sell_price: typeof sell_price === "number" ? sell_price : undefined,
      }, organizationId);
      return void response.status(201).json(variant);
    }
  } catch (error) {
    console.error("Variants API error:", error);
    return void response
      .status(500)
      .json({ error: "Internal server error", code: "INTERNAL_ERROR" });
  }
}
