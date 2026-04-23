/**
 * Signup API Route
 */

import type { NextApiRequest, NextApiResponse } from "next";
import { supabaseClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { SupabaseOrganizationRepository } from "@/core/repositories/SupabaseOrganizationRepository";
import { AuthService } from "@/core/services/AuthService";

interface SignupRequestBody {
  name: string;
  email: string;
  password: string;
}

interface SuccessResponse {
  message: string;
}

interface ErrorResponse {
  error: string;
  code: string;
}

export default async function handleSignupRequest(
  request: NextApiRequest,
  response: NextApiResponse<SuccessResponse | ErrorResponse>,
): Promise<void> {
  if (request.method !== "POST") {
    response.status(405).json({
      error: "Method not allowed",
      code: "METHOD_NOT_ALLOWED",
    });
    return;
  }

  try {
    const { name, email, password } = request.body as SignupRequestBody;

    if (!name || !email || !password) {
      response.status(400).json({
        error: "Missing required fields",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    // 1. Sign up user in Supabase Auth
    const { data, error: authError } = await supabaseClient.auth.signUp({
      email: email.toLowerCase(),
      password,
      options: {
        data: {
          display_name: name,
        },
      },
    });

    if (authError || !data.user) {
      response.status(400).json({
        error: authError?.message || "Signup failed",
        code: "AUTH_ERROR",
      });
      return;
    }

    // 2. Create user profile using Repository and Service
    const userRepository = new SupabaseUserRepository(supabaseClient);
    const organizationRepository = new SupabaseOrganizationRepository(supabaseClient);
    const authService = new AuthService(userRepository, organizationRepository);

    await authService.createUserProfile(
      data.user.id,
      email.toLowerCase(),
      name,
    );

    response.status(201).json({ message: "User created successfully" });
  } catch (error) {
    console.error("Signup error:", error);
    response.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
}
