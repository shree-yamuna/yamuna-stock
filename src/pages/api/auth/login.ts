/**
 * Login API Route
 *
 * POST /api/auth/login
 * Authenticates user via Supabase Auth with email/password
 * Returns session and user profile on success
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabaseClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { SupabaseOrganizationRepository } from "@/core/repositories/SupabaseOrganizationRepository";
import { AuthService } from "@/core/services/AuthService";
import { validateLoginCredentials } from "@/core/domain/validation";

interface LoginRequestBody {
  email: string;
  password: string;
}

interface LoginSuccessResponse {
  session: {
    access_token: string;
    refresh_token: string;
    user: {
      id: string;
      email: string;
    };
  };
  userProfile: {
    id: string;
    auth_id: string;
    email: string;
    display_name: string;
    role: string;
    organization_id: string | null;
  } | null;
}

interface ErrorResponse {
  error: string;
  code: string;
  details?: string[];
}

export default async function handleLoginRequest(
  request: NextApiRequest,
  response: NextApiResponse<LoginSuccessResponse | ErrorResponse>,
): Promise<void> {
  // Only allow POST requests
  if (request.method !== "POST") {
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
    return;
  }

  try {
    // Validate request body
    const validationResult = validateLoginCredentials(request.body);
    if (!validationResult.valid) {
      response.status(400).json({
        error: "Invalid email or password",
        code: "VALIDATION_ERROR",
        details: validationResult.errors,
      });
      return;
    }

    const { email, password } = request.body as LoginRequestBody;

    // Authenticate with Supabase Auth
    const { data, error: authError } =
      await supabaseClient.auth.signInWithPassword({
        email: email.toLowerCase(),
        password,
      });

    if (authError || !data.session || !data.user) {
      // Generic error message (don't reveal which field is wrong per Requirement 12.2)
      response.status(401).json({
        error: "Invalid email or password",
        code: "INVALID_CREDENTIALS",
      });
      return;
    }

    // Fetch or create user profile
    const userRepository = new SupabaseUserRepository(supabaseClient);
    const organizationRepository = new SupabaseOrganizationRepository(
      supabaseClient,
    );
    const authService = new AuthService(userRepository, organizationRepository);

    let userProfile = await authService.findUserProfileByAuthId(data.user.id);

    // If no profile exists, create one with default role "user"
    if (!userProfile) {
      userProfile = await authService.createUserProfile(
        data.user.id,
        data.user.email || email,
        data.user.user_metadata?.display_name || "",
      );
    }

    // Set auth token in cookie for server-side validation
    // Max-Age=604800 = 7 days (matches typical session duration)
    // Secure flag will be added in production (HTTPS)
    const isProduction = process.env.NODE_ENV === "production";
    const secureCookie = isProduction ? "; Secure" : "";
    response.setHeader(
      "Set-Cookie",
      `auth_token=${data.session.access_token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800${secureCookie}`,
    );

    // Return success response
    response.status(200).json({
      session: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        user: {
          id: data.user.id,
          email: data.user.email || "",
        },
      },
      userProfile,
    });
  } catch (error) {
    console.error("Login error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
