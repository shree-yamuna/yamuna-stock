/**
 * Logout API Route
 *
 * POST /api/auth/logout
 * Terminates the authenticated session
 * Requires valid authentication
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabaseClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import {
  validateAuthSession,
  requireAuth,
} from "@/core/infrastructure/authMiddleware";

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
}

export default async function handleLogoutRequest(
  request: NextApiRequest,
  response: NextApiResponse<SuccessResponse | ErrorResponse>,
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
    // Validate authentication
    const userRepository = new SupabaseUserRepository(supabaseClient);
    const authResult = await validateAuthSession(
      request,
      supabaseClient,
      userRepository,
    );

    if (!requireAuth(authResult, response)) {
      return;
    }

    // Sign out from Supabase Auth
    const { error: signOutError } = await supabaseClient.auth.signOut();

    if (signOutError) {
      console.error("Sign out error:", signOutError);
      response.status(500).json({
        error: "Failed to sign out",
        code: "INTERNAL_ERROR",
      });
      return;
    }

    // Clear auth cookie
    response.setHeader(
      "Set-Cookie",
      "auth_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
    );

    // Return success response
    response.status(200).json({
      message: "Successfully logged out",
    });
  } catch (error) {
    console.error("Logout error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
