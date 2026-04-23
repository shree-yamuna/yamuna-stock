/**
 * User Management Detail API Routes
 *
 * PUT /api/auth/users/[id] — Update user role (admin-only)
 * DELETE /api/auth/users/[id] — Delete user (admin-only)
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { SupabaseOrganizationRepository } from "@/core/repositories/SupabaseOrganizationRepository";
import { AuthService } from "@/core/services/AuthService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";
import { validateUserRole } from "@/core/domain/validation";
import { SelfDemotionError } from "@/core/services/AuthService";

interface UserProfile {
  id: string;
  auth_id: string;
  email: string;
  display_name: string;
  role: string;
  organization_id: string | null;
  created_at: string;
  updated_at: string;
}

interface UpdateRoleRequest {
  role: string;
}

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleUserDetailRequest(
  request: NextApiRequest,
  response: NextApiResponse<UserProfile | SuccessResponse | ErrorResponse>,
): Promise<void> {
  try {
    const { id } = request.query;

    if (!id || typeof id !== "string") {
      response.status(400).json({
        error: "Invalid user ID",
        code: "INVALID_REQUEST",
      });
      return;
    }

    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);
    const organizationRepository = new SupabaseOrganizationRepository(supabaseServerClient);

    // Validate authentication
    const authResult = await validateAuthSession(
      request,
      supabaseServerClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    // Handle PUT — Update user role (admin-only)
    if (request.method === "PUT") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      // Validate role
      const roleValidation = validateUserRole(request.body?.role);
      if (!roleValidation.valid) {
        response.status(400).json({
          error: roleValidation.error || "Invalid role",
          code: "VALIDATION_ERROR",
        });
        return;
      }

      const authService = new AuthService(userRepository, organizationRepository);
      const organizationId = authResult.userProfile?.organization_id;

      if (!organizationId) {
        response.status(400).json({
          error: "Admin has no organization associated",
          code: "ORGANIZATION_MISSING",
        });
        return;
      }

      try {
        // Update role (prevents self-demotion)
        const updatedUserProfile = await authService.updateUserRole(
          id,
          request.body.role,
          authResult.authId || "",
          organizationId,
        );

        response.status(200).json(updatedUserProfile);
      } catch (error) {
        if (error instanceof SelfDemotionError) {
          response.status(400).json({
            error: error.message,
            code: "SELF_DEMOTION",
          });
          return;
        }
        throw error;
      }

      return;
    }

    // Handle DELETE — Delete user (admin-only)
    if (request.method === "DELETE") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      const authService = new AuthService(userRepository, organizationRepository);
      const organizationId = authResult.userProfile?.organization_id;

      if (!organizationId) {
        response.status(400).json({
          error: "Admin has no organization associated",
          code: "ORGANIZATION_MISSING",
        });
        return;
      }

      // Delete user profile
      await authService.deleteUserProfile(id, organizationId);

      // TODO: Delete user from Supabase Auth (requires admin API)
      // This would need to be done via Supabase admin API

      response.status(200).json({
        message: "User deleted successfully",
      });
      return;
    }

    // Method not allowed
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
  } catch (error) {
    console.error("User detail error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
