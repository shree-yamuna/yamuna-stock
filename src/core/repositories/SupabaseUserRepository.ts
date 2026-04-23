/**
 * Supabase User Repository Implementation
 *
 * Implements IUserRepository using Supabase Postgres `users` table
 * Auth module — loosely coupled from inventory domain
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { IUserRepository } from "./interfaces";
import { UserProfile, UserRole } from "../domain/types";

export class SupabaseUserRepository implements IUserRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async findByAuthId(authId: string): Promise<UserProfile | null> {
    const { data, error } = await this.supabaseClient
      .from("users")
      .select("*")
      .eq("auth_id", authId)
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows found
      throw new Error(
        `Failed to fetch user profile by auth ID: ${error.message}`,
      );
    }

    return data || null;
  }

  async findById(userId: string): Promise<UserProfile | null> {
    const { data, error } = await this.supabaseClient
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to fetch user profile by ID: ${error.message}`);
    }

    return data || null;
  }

  async findAll(organizationId: string): Promise<UserProfile[]> {
    const { data, error } = await this.supabaseClient
      .from("users")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch user profiles: ${error.message}`);
    }

    return data || [];
  }

  async create(
    authId: string,
    email: string,
    displayName: string,
    organizationId: string,
    role: UserRole = "user",
  ): Promise<UserProfile> {
    const { data, error } = await this.supabaseClient
      .from("users")
      .insert([
        {
          auth_id: authId,
          email: email.toLowerCase(),
          display_name: displayName.trim(),
          organization_id: organizationId,
          role,
        },
      ])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation (auth_id already exists)
        throw new Error("User profile already exists for this auth ID");
      }
      throw new Error(`Failed to create user profile: ${error.message}`);
    }

    return data;
  }

  async updateRole(userId: string, role: UserRole, organizationId: string): Promise<UserProfile> {
    const { data, error } = await this.supabaseClient
      .from("users")
      .update({ role })
      .eq("id", userId)
      .eq("organization_id", organizationId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update user role: ${error.message}`);
    }

    return data;
  }

  async delete(userId: string, organizationId: string): Promise<void> {
    const { error } = await this.supabaseClient
      .from("users")
      .delete()
      .eq("id", userId)
      .eq("organization_id", organizationId);

    if (error) {
      throw new Error(`Failed to delete user profile: ${error.message}`);
    }
  }
}
