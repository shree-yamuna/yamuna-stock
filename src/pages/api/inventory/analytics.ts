/**
 * Analytics API Route
 *
 * GET /api/inventory/analytics
 * Returns aggregated metrics for the admin dashboard.
 */

import { NextApiRequest, NextApiResponse } from "next";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { AnalyticsService } from "@/core/services/AnalyticsService";
import { UserProfile } from "@/core/domain/types";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed", code: "METHOD_NOT_ALLOWED" });
  }

  const supabase = getSupabaseServerClient();

  try {
    // Check authentication and admin role
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError || !session) {
      return res.status(401).json({ error: "Unauthorized", code: "UNAUTHORIZED" });
    }

    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("auth_id", session.user.id)
      .single();

    if (profileError || (profile as UserProfile).role !== "admin") {
      return res.status(403).json({ error: "Forbidden: Admin access only", code: "FORBIDDEN" });
    }

    // Initialize dependencies
    const repository = new SupabaseProductRepository(supabase);
    const service = new AnalyticsService(repository);

    // Fetch analytics
    const summary = await service.getInventorySummary();

    return res.status(200).json(summary);
  } catch (error: any) {
    console.error("[Analytics API Error]:", error);
    return res.status(500).json({
      error: "Internal server error",
      code: "INTERNAL_ERROR",
      details: [error.message],
    });
  }
}
