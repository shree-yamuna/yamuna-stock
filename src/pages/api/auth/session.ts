/**
 * Session API Route
 *
 * GET /api/auth/session
 * Returns current authenticated user and their profile
 * Requires valid authentication
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabaseClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import {
  validateAuthSession,
  requireAuth,
} from "@/core/infrastructure/authMiddleware";

interface SessionResponse {
  user: {
    id: string;
    email: string;
  };
  userProfile: {
    id: string;
    auth_id: string;
    email: string;
    display_name: string;
    role: string;
  } | null;
}

interface ErrorResponse {
  error: string;
  code: string;
}

export default async function handleSessionRequest(
  request: NextApiRequest,
  response: NextApiResponse<SessionResponse | ErrorResponse>,
): Promise<void> {
  // Only allow GET requests
  if (request.method !== "GET") {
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

    // Return current session and user profile
    response.status(200).json({
      user: {
        id: authResult.authId || "",
        email: authResult.userProfile?.email || "",
      },
      userProfile: authResult.userProfile,
    });
  } catch (error) {
    console.error("Session error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
