/**
 * Product Images API Route
 *
 * POST /api/inventory/products/[id]/images — Upload product image (admin-only)
 * DELETE /api/inventory/products/[id]/images — Delete product image (admin-only)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseImageRepository } from "@/core/repositories/SupabaseImageRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { ImageService } from "@/core/services/ImageService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import type { VariantImage } from "@/core/domain/types";

interface DeleteImageRequest {
  imageId: string;
}

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "10mb",
    },
  },
};

export default async function handleProductImagesRequest(
  request: NextApiRequest,
  response: NextApiResponse<VariantImage | SuccessResponse | ErrorResponse>,
): Promise<void> {
  // Validate request method
  if (request.method !== "POST" && request.method !== "DELETE") {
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

    // Validate authentication
    const authResult = await validateAuthSession(
      request,
      supabaseServerClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    // Require admin role
    if (!requireAdmin(authResult, response)) {
      return;
    }

    const imageRepository = new SupabaseImageRepository(supabaseServerClient);
    const imageService = new ImageService(imageRepository);
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      response.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
      return;
    }

    // Handle POST — Upload product image (admin-only)
    if (request.method === "POST") {
      // Note: Multipart form data handling requires additional middleware
      // For now, this endpoint expects base64-encoded file data in request body
      // In production, use a library like 'formidable' or 'busboy' for multipart handling

      if (!request.body.fileData || !request.body.mimeType) {
        response.status(400).json({
          error: "Missing fileData or mimeType",
          code: "VALIDATION_ERROR",
          details: ["fileData (base64) and mimeType are required"],
        });
        return;
      }

      try {
        // Decode base64 file data
        const buffer = Buffer.from(request.body.fileData, "base64");
        const filename = request.body.filename || "image";

        const uploadedImage = await imageService.uploadProductImage(
          id,
          {
            buffer,
            mimetype: request.body.mimeType,
            originalname: filename,
          },
          organizationId,
          request.body.displayOrder,
        );

        console.log("Image uploaded successfully:", {
          id: uploadedImage.id,
          url: uploadedImage.url,
          storagePath: uploadedImage.storage_path,
        });

        response.status(201).json(uploadedImage);
      } catch (uploadError) {
        if (
          uploadError instanceof Error &&
          uploadError.message.includes("Image upload failed")
        ) {
          response.status(400).json({
            error: uploadError.message,
            code: "UPLOAD_FAILED",
          });
          return;
        }
        throw uploadError;
      }

      return;
    }

    // Handle DELETE — Delete product image (admin-only)
    if (request.method === "DELETE") {
      if (!request.body.imageId) {
        response.status(400).json({
          error: "Missing imageId",
          code: "VALIDATION_ERROR",
          details: ["imageId is required"],
        });
        return;
      }

      const { imageId } = request.body as DeleteImageRequest;

      await imageService.deleteProductImage(imageId, organizationId);

      response.status(200).json({
        message: "Image deleted successfully",
      });
      return;
    }
  } catch (error) {
    console.error("Product images error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
