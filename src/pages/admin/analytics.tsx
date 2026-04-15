/**
 * Admin Analytics Page
 *
 * Displays the inventory dashboard with key business metrics.
 * Protected: Admin only.
 */

import React, { useEffect, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { AppShell } from "@/components/organisms/AppShell";
import { AnalyticsDashboardTemplate } from "@/components/templates/AnalyticsDashboardTemplate";
import type { InventoryAnalytics, UserProfile } from "@/core/domain/types";

export default function AnalyticsPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState<InventoryAnalytics | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        setError(null);

        // 1. Check session and profile
        const sessionRes = await fetch("/api/auth/session");
        const sessionData = await sessionRes.json();

        if (!sessionRes.ok || !sessionData.userProfile) {
          router.push("/login");
          return;
        }

        const userProfile = sessionData.userProfile as UserProfile;
        setProfile(userProfile);

        if (userProfile.role !== "admin") {
          setError("Access denied: Admins only.");
          setLoading(false);
          return;
        }

        // 2. Fetch analytics
        const analyticsRes = await fetch("/api/inventory/analytics");
        if (!analyticsRes.ok) {
          const errData = await analyticsRes.json();
          throw new Error(errData.error || "Failed to fetch analytics");
        }

        const analyticsData = await analyticsRes.json();
        setAnalytics(analyticsData);
      } catch (err: any) {
        console.error("[Analytics Page Fetch Error]:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  return (
    <>
      <Head>
        <title>Dashboard | Yamuna Inventory</title>
        <meta 
          name="description" 
          content="Admin dashboard for Yamuna inventory management. Track stock levels, inventory value, and business performance." 
        />
      </Head>

      <AppShell 
        isAdmin={profile?.role === "admin"} 
        onLogout={handleLogout}
      >
        {error ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-foreground">{error}</h2>
            <button 
              onClick={() => router.push("/")}
              className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold"
            >
              Back to Inventory
            </button>
          </div>
        ) : (
          <AnalyticsDashboardTemplate 
            analytics={analytics} 
            isLoading={loading} 
          />
        )}
      </AppShell>
    </>
  );
}
