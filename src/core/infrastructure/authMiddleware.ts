/**
 * Auth Middleware for API Routes
 *
 * Reusable authentication and authorization utilities for protecting API endpoints
 * Validates Supabase Auth session, fetches UserProfile, checks role
 * Keeps auth logic DRY across all protected endpoints
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { SupabaseClient } from "@supabase/supabase-js";
import { UserProfile } from "../domain/types";
import { IUserRepository } from "../repositories/interfaces";
import { parseCookies } from "./cookieParser";

/**
 * Result of auth session validation
 */
export interface AuthValidationResult {
  authenticated: boolean;
  userProfile: UserProfile | null;
  /** Convenience alias for userProfile */
  user: UserProfile | null;
  authId: string | null;
  error?: string;
}

/**
 * Validates the Supabase Auth session from the request Authorization header
 * Fetches the associated UserProfile to determine role
 *
 * @param request - Next.js API request
 * @param supabaseClient - Supabase client instance
 * @param userRepository - User repository for fetching profile
 * @returns AuthValidationResult with authentication status and user profile
 */
export async function validateAuthSession(
  request: NextApiRequest,
  supabaseClient: SupabaseClient,
  userRepository: IUserRepository,
): Promise<AuthValidationResult> {
  // Extract Bearer token from Authorization header
  let token = "";
  const authorizationHeader = request.headers.authorization;

  if (authorizationHeader) {
    token = authorizationHeader.replace("Bearer ", "");
  } else {
    // Fallback to cookie if no Authorization header
    const cookieHeader = request.headers.cookie || "";
    const cookies = parseCookies(cookieHeader);
    token = cookies.auth_token || "";
  }

  if (!token) {
    return {
      authenticated: false,
      userProfile: null,
      user: null,
      authId: null,
      error: "Missing Authorization header or auth cookie",
    };
  }

  // Validate token with Supabase Auth
  const {
    data: { user },
    error: authError,
  } = await supabaseClient.auth.getUser(token);

  if (authError || !user) {
    return {
      authenticated: false,
      userProfile: null,
      user: null,
      authId: null,
      error: "Invalid or expired authentication token",
    };
  }

  // Fetch user profile from database
  const userProfile = await userRepository.findByAuthId(user.id);

  // If no profile exists, treat as "user" role (least privilege per Requirement 13.6)
  const resolvedProfile: UserProfile | null = userProfile ?? {
    id: "", // Placeholder — user not yet created in users table
    auth_id: user.id,
    email: user.email ?? "",
    display_name: "",
    role: "user",
    organization_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return {
    authenticated: true,
    userProfile: resolvedProfile,
    user: resolvedProfile,
    authId: user.id,
  };
}

/**
 * Requires authentication
 * Returns 401 JSON response if not authenticated
 *
 * @param authResult - Result from validateAuthSession
 * @param response - Next.js API response
 * @returns true if authenticated, false otherwise
 */
export function requireAuth(
  authResult: AuthValidationResult,
  response: NextApiResponse,
): boolean {
  if (!authResult.authenticated) {
    response.status(401).json({
      error: "Authentication required",
      code: "UNAUTHENTICATED",
    });
    return false;
  }
  return true;
}

/**
 * Requires admin role
 * Returns 403 JSON response if user does not have admin role
 * Must be called after requireAuth
 *
 * @param authResult - Result from validateAuthSession
 * @param response - Next.js API response
 * @returns true if admin, false otherwise
 */
export function requireAdmin(
  authResult: AuthValidationResult,
  response: NextApiResponse,
): boolean {
  if (authResult.userProfile?.role !== "admin") {
    response.status(403).json({
      error: "Admin access required",
      code: "FORBIDDEN",
    });
    return false;
  }
  return true;
}

/**
 * Requires user role (read-only access)
 * Returns 403 JSON response if user does not have user role
 * Utility for explicit user-role checks (most endpoints just check authenticated)
 *
 * @param authResult - Result from validateAuthSession
 * @param response - Next.js API response
 * @returns true if user role, false otherwise
 */
export function requireUser(
  authResult: AuthValidationResult,
  response: NextApiResponse,
): boolean {
  if (authResult.userProfile?.role !== "user") {
    response.status(403).json({
      error: "User access required",
      code: "FORBIDDEN",
    });
    return false;
  }
  return true;
}
