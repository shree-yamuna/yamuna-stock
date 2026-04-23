/**
 * User Management API Routes
 *
 * GET /api/auth/users — List all users (admin-only)
 * POST /api/auth/users — Create new user (admin-only)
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
import { validateLoginCredentials } from "@/core/domain/validation";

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

interface CreateUserRequest {
  email: string;
  password: string;
  displayName: string;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleUserManagementRequest(
  request: NextApiRequest,
  response: NextApiResponse<UserProfile[] | UserProfile | ErrorResponse>,
): Promise<void> {
  try {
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

    // Handle GET — List all users (admin-only)
    if (request.method === "GET") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      const authService = new AuthService(userRepository, organizationRepository);
      const organizationId = authResult.userProfile?.organization_id;

      if (!organizationId) {
        response.status(400).json({
          error: "User has no organization associated",
          code: "ORGANIZATION_MISSING",
        });
        return;
      }

      const allUserProfiles = await authService.findAllUserProfiles(organizationId);

      response.status(200).json(allUserProfiles);
      return;
    }

    // Handle POST — Create new user (admin-only)
    if (request.method === "POST") {
      if (!requireAdmin(authResult, response)) {
        return;
      }

      // Validate request body
      const validationResult = validateLoginCredentials(request.body);
      if (!validationResult.valid) {
        response.status(400).json({
          error: "Invalid input",
          code: "VALIDATION_ERROR",
          details: validationResult.errors,
        });
        return;
      }

      const { email, password, displayName } =
        request.body as CreateUserRequest;

      // Create user in Supabase Auth
      const { data: authData, error: authError } =
        await supabaseServerClient.auth.admin.createUser({
          email: email.toLowerCase(),
          password,
          email_confirm: true,
        });

      if (authError || !authData.user) {
        console.error("Auth user creation error:", authError);
        response.status(400).json({
          error: "Failed to create user",
          code: "USER_CREATION_FAILED",
        });
        return;
      }

      // Create user profile in database
      const authService = new AuthService(userRepository, organizationRepository);
      
      const organizationId = authResult.userProfile?.organization_id;
      if (!organizationId) {
        response.status(400).json({
          error: "Admin has no organization associated",
          code: "ORGANIZATION_MISSING",
        });
        return;
      }

      const userProfile = await authService.createUserProfile(
        authData.user.id,
        email.toLowerCase(),
        displayName.trim(),
        organizationId,
      );

      response.status(201).json(userProfile);
      return;
    }

    // Method not allowed
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
  } catch (error) {
    console.error("User management error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
