/**
 * Supabase Category Repository Implementation
 *
 * Implements ICategoryRepository using Supabase Postgres
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { ICategoryRepository } from "./interfaces";
import { Category } from "../domain/types";

export class SupabaseCategoryRepository implements ICategoryRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async findAll(organizationId: string): Promise<Category[]> {
    const { data, error } = await this.supabaseClient
      .from("categories")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch categories: ${error.message}`);
    }

    return data || [];
  }

  async findById(categoryId: string, organizationId: string): Promise<Category | null> {
    const { data, error } = await this.supabaseClient
      .from("categories")
      .select("*")
      .eq("id", categoryId)
      .eq("organization_id", organizationId)
      .single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 = no rows found
      throw new Error(`Failed to fetch category: ${error.message}`);
    }

    return data || null;
  }

  async create(name: string, organizationId: string): Promise<Category> {
    const { data, error } = await this.supabaseClient
      .from("categories")
      .insert([{ name: name.trim(), organization_id: organizationId }])
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation
        throw new Error("Category name already exists");
      }
      throw new Error(`Failed to create category: ${error.message}`);
    }

    return data;
  }

  async update(categoryId: string, name: string, organizationId: string): Promise<Category> {
    const { data, error } = await this.supabaseClient
      .from("categories")
      .update({ name: name.trim() })
      .eq("id", categoryId)
      .eq("organization_id", organizationId)
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        // Unique constraint violation
        throw new Error("Category name already exists");
      }
      throw new Error(`Failed to update category: ${error.message}`);
    }

    return data;
  }

  async delete(categoryId: string, organizationId: string): Promise<void> {
    const { error } = await this.supabaseClient
      .from("categories")
      .delete()
      .eq("id", categoryId)
      .eq("organization_id", organizationId);

    if (error) {
      throw new Error(`Failed to delete category: ${error.message}`);
    }
  }

  async hasProducts(categoryId: string, organizationId: string): Promise<boolean> {
    const { count, error } = await this.supabaseClient
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("category_id", categoryId)
      .eq("organization_id", organizationId);

    if (error) {
      throw new Error(`Failed to check category products: ${error.message}`);
    }

    return (count ?? 0) > 0;
  }
}
