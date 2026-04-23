/**
 * Analytics API Route
 *
 * GET /api/inventory/analytics
 * Returns aggregated metrics for the admin dashboard.
 */

import { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { AnalyticsService } from "@/core/services/AnalyticsService";
import {
  validateAuthSession,
  requireAuth,
  requireAdmin,
} from "@/core/infrastructure/authMiddleware";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }

  try {
    const supabase = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabase);
    
    // Validate authentication and session
    const authResult = await validateAuthSession(req, supabase, userRepository);
    
    if (!requireAuth(authResult, res)) {
      return;
    }

    // Require admin role for analytics
    if (!requireAdmin(authResult, res)) {
      return;
    }

    const productRepository = new SupabaseProductRepository(supabase);
    const analyticsService = new AnalyticsService(productRepository);
    const organizationId = authResult.user?.organization_id;

    if (!organizationId) {
      return res.status(400).json({
        error: "User has no organization associated",
        code: "ORGANIZATION_MISSING",
      });
    }

    // Pass organization_id from the authenticated user
    const analytics = await analyticsService.getInventorySummary(organizationId);

    return res.status(200).json(analytics);
  } catch (error: any) {
    console.error("[Analytics API Error]:", error);
    return res.status(500).json({ 
      error: "Internal server error", 
      code: "INTERNAL_ERROR",
      details: [error.message]
    });
  }
}
