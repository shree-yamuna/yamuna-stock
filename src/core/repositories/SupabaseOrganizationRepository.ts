/**
 * Supabase Organization Repository Implementation
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { IOrganizationRepository } from "./interfaces";
import { Organization } from "../domain/types";

export class SupabaseOrganizationRepository implements IOrganizationRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async findById(id: string): Promise<Organization | null> {
    const { data, error } = await this.supabaseClient
      .from("organizations")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to fetch organization: ${error.message}`);
    }

    return data || null;
  }

  async create(name: string): Promise<Organization> {
    const { data, error } = await this.supabaseClient
      .from("organizations")
      .insert([{ name }])
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create organization: ${error.message}`);
    }

    return data;
  }

  async update(id: string, name: string): Promise<Organization> {
    const { data, error } = await this.supabaseClient
      .from("organizations")
      .update({ name, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update organization: ${error.message}`);
    }

    return data;
  }

  async delete(id: string): Promise<void> {
    const { error } = await this.supabaseClient
      .from("organizations")
      .delete()
      .eq("id", id);

    if (error) {
      throw new Error(`Failed to delete organization: ${error.message}`);
    }
  }
}
