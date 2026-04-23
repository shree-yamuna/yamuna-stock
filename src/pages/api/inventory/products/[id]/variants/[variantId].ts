/**
 * Single Variant API
 *
 * PATCH  /api/inventory/products/[id]/variants/[variantId] — decrement stock (any authenticated user)
 * PUT    /api/inventory/products/[id]/variants/[variantId] — update variant (admin)
 * DELETE /api/inventory/products/[id]/variants/[variantId] — delete variant (admin)
 * POST   /api/inventory/products/[id]/variants/[variantId]/images — upload image (admin)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import fs from "fs";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseVariantRepository } from "@/core/repositories/SupabaseVariantRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import type { ProductVariant } from "@/core/domain/types";

export const config = { api: { bodyParser: false } };

interface ErrorResponse {
  error: string;
  code: string;
}
interface SuccessResponse {
  message: string;
}

/**
 * Parse raw JSON body manually (bodyParser is disabled for formidable)
 */
function parseJsonBody(
  request: NextApiRequest,
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = "";
    request.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    request.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}

export default async function handleVariantRequest(
  request: NextApiRequest,
  response: NextApiResponse<ProductVariant | SuccessResponse | ErrorResponse>,
): Promise<void> {
  const { id: productId, variantId } = request.query;
  if (
    !productId ||
    typeof productId !== "string" ||
    !variantId ||
    typeof variantId !== "string"
  ) {
    return void response
      .status(400)
      .json({ error: "Invalid IDs", code: "INVALID_REQUEST" });
  }

  const allowedMethods = ["PATCH", "PUT", "DELETE", "POST"];
  if (!request.method || !allowedMethods.includes(request.method)) {
    return void response
      .status(405)
      .json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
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

    // PATCH — decrement stock (any authenticated user, not admin-only)
    if (request.method === "PATCH") {
      const body = await parseJsonBody(request);
      const quantity = typeof body.quantity === "number" ? body.quantity : 1;

      if (quantity < 1 || !Number.isInteger(quantity)) {
        return void response.status(400).json({
          error: "quantity must be a positive integer",
          code: "VALIDATION_ERROR",
        });
      }

      const updated = await variantRepo.decrementStock(
        variantId,
        quantity,
        organizationId,
      );
      return void response.status(200).json(updated);
    }

    // All other methods require admin
    if (!requireAdmin(authResult, response)) return;

    // PUT — update variant
    if (request.method === "PUT") {
      const form = formidable({});
      const [fields] = await form.parse(request);

      const color_name = Array.isArray(fields.color_name)
        ? fields.color_name[0]
        : fields.color_name;
      const stock_count_raw = Array.isArray(fields.stock_count)
        ? fields.stock_count[0]
        : fields.stock_count;
      const sku_raw = Array.isArray(fields.sku) ? fields.sku[0] : fields.sku;
      const availability_status_raw = Array.isArray(fields.availability_status)
        ? fields.availability_status[0]
        : fields.availability_status;
      const sell_price_raw = Array.isArray(fields.sell_price)
        ? fields.sell_price[0]
        : fields.sell_price;

      const updateData: {
        color_name?: string;
        stock_count?: number;
        sku?: string;
        availability_status?: "Available" | "Sold" | "Reserved";
        sell_price?: number | null;
      } = {};

      if (color_name) updateData.color_name = color_name;
      if (stock_count_raw !== undefined)
        updateData.stock_count = parseInt(stock_count_raw);
      if (sku_raw !== undefined) updateData.sku = sku_raw;
      if (
        availability_status_raw === "Available" ||
        availability_status_raw === "Sold" ||
        availability_status_raw === "Reserved"
      ) {
        updateData.availability_status = availability_status_raw;
      }
      if (sell_price_raw !== undefined) {
        updateData.sell_price =
          sell_price_raw === "" || sell_price_raw === null
            ? null
            : parseFloat(sell_price_raw);
      }

      const updated = await variantRepo.update(
        variantId,
        updateData,
        organizationId,
      );
      return void response.status(200).json(updated);
    }

    // DELETE — delete variant
    if (request.method === "DELETE") {
      await variantRepo.delete(variantId, organizationId);
      return void response.status(200).json({ message: "Variant deleted" });
    }

    // POST — upload image to variant
    if (request.method === "POST") {
      const form = formidable({ maxFileSize: 5 * 1024 * 1024 });
      const [, files] = await form.parse(request);
      const imageFile = Array.isArray(files.image)
        ? files.image[0]
        : files.image;

      if (!imageFile) {
        return void response
          .status(400)
          .json({ error: "No image file provided", code: "VALIDATION_ERROR" });
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/heic",
        "image/heif",
      ];
      if (!allowedTypes.includes(imageFile.mimetype || "")) {
        return void response.status(400).json({
          error: "Invalid image type. Use JPEG, PNG, WebP, or HEIC",
          code: "VALIDATION_ERROR",
        });
      }

      const buffer = fs.readFileSync(imageFile.filepath);
      await variantRepo.uploadImage(
        variantId,
        productId,
        buffer,
        imageFile.originalFilename || "image.jpg",
        imageFile.mimetype || "image/jpeg",
        organizationId,
      );

      return void response.status(201).json({ message: "Image uploaded" });
    }
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Internal server error";
    const isValidationError =
      errorMessage.includes("Insufficient stock") ||
      errorMessage.includes("not found");

    console.error("Variant API error:", error);
    return void response.status(isValidationError ? 400 : 500).json({
      error: errorMessage,
      code: isValidationError ? "VALIDATION_ERROR" : "INTERNAL_ERROR",
    });
  }
}
