/**
 * Supabase Client Infrastructure
 *
 * Provides singleton instances of Supabase clients for client-side and server-side usage.
 * - Client-side: uses NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * - Server-side: uses SUPABASE_SERVICE_ROLE_KEY for API routes
 */

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY",
  );
}

/**
 * Client-side Supabase client
 * Uses anonymous key for browser-based operations
 */
export const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Server-side Supabase client
 * Uses service role key for API routes (server-only operations)
 * Only available in server-side code (API routes, getServerSideProps)
 */
export function getSupabaseServerClient() {
  if (!supabaseServiceRoleKey) {
    throw new Error(
      "Missing SUPABASE_SERVICE_ROLE_KEY environment variable. This should only be used in server-side code.",
    );
  }
  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable.");
  }
  return createClient(supabaseUrl, supabaseServiceRoleKey);
}
