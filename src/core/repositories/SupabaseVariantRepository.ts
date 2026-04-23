/**
 * Supabase Variant Repository Implementation
 *
 * Handles product color variants and their images.
 * Images stored in Supabase Storage under products/{productId}/variants/{variantId}/{uuid}.{ext}
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { v4 as uuidv4 } from "uuid";
import { IVariantRepository } from "./interfaces";
import type {
  ProductVariant,
  ProductVariantDetail,
  VariantImage,
  CreateVariantInput,
  UpdateVariantInput,
} from "../domain/types";

const STORAGE_BUCKET = "product-images";

export class SupabaseVariantRepository implements IVariantRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async findByProductId(
    productId: string,
    organizationId: string,
  ): Promise<ProductVariantDetail[]> {
    const { data, error } = await this.supabaseClient
      .from("product_variants")
      .select(
        `
        id, product_id, color_name, sku, stock_count, availability_status, sell_price, display_order, organization_id, created_at, updated_at,
        variant_images(id, variant_id, product_id, url, storage_path, display_order, created_at)
      `,
      )
      .eq("product_id", productId)
      .eq("organization_id", organizationId)
      .order("display_order", { ascending: true });

    if (error) throw new Error(`Failed to fetch variants: ${error.message}`);

    return (data || []).map((row: any) => ({
      id: row.id,
      product_id: row.product_id,
      color_name: row.color_name,
      sku: row.sku ?? null,
      stock_count: row.stock_count,
      availability_status: row.availability_status,
      sell_price: row.sell_price ?? null,
      display_order: row.display_order,
      organization_id: row.organization_id,
      created_at: row.created_at,
      updated_at: row.updated_at,
      images: (row.variant_images || []).sort(
        (a: any, b: any) => a.display_order - b.display_order,
      ),
    }));
  }

  async findById(
    variantId: string,
    organizationId: string,
  ): Promise<ProductVariantDetail | null> {
    const { data, error } = await this.supabaseClient
      .from("product_variants")
      .select(
        `
        id, product_id, color_name, sku, stock_count, availability_status, sell_price, display_order, organization_id, created_at, updated_at,
        variant_images(id, variant_id, product_id, url, storage_path, display_order, created_at)
      `,
      )
      .eq("id", variantId)
      .eq("organization_id", organizationId)
      .single();

    if (error && error.code !== "PGRST116")
      throw new Error(`Failed to fetch variant: ${error.message}`);
    if (!data) return null;

    return {
      id: data.id,
      product_id: data.product_id,
      color_name: data.color_name,
      sku: data.sku ?? null,
      stock_count: data.stock_count,
      availability_status: data.availability_status,
      sell_price: data.sell_price ?? null,
      display_order: data.display_order,
      organization_id: data.organization_id,
      created_at: data.created_at,
      updated_at: data.updated_at,
      images: (data.variant_images || []).sort(
        (a: any, b: any) => a.display_order - b.display_order,
      ),
    };
  }

  async create(
    productId: string,
    data: CreateVariantInput,
    organizationId: string,
  ): Promise<ProductVariant> {
    const { data: variant, error } = await this.supabaseClient
      .from("product_variants")
      .insert([
        {
          product_id: productId,
          color_name: data.color_name.trim(),
          sku: data.sku?.trim() ?? null,
          stock_count: data.stock_count,
          availability_status: data.availability_status ?? "Available",
          sell_price: data.sell_price ?? null,
          display_order: data.display_order ?? 0,
          organization_id: organizationId,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(`Failed to create variant: ${error.message}`);
    return variant;
  }

  async update(
    variantId: string,
    data: UpdateVariantInput,
    organizationId: string,
  ): Promise<ProductVariant> {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.color_name !== undefined)
      payload.color_name = data.color_name.trim();
    if (data.sku !== undefined) payload.sku = data.sku?.trim() ?? null;
    if (data.stock_count !== undefined) payload.stock_count = data.stock_count;
    if (data.availability_status !== undefined)
      payload.availability_status = data.availability_status;
    if (data.sell_price !== undefined)
      payload.sell_price = data.sell_price ?? null;
    if (data.display_order !== undefined)
      payload.display_order = data.display_order;

    // Auto-sync availability_status with stock_count
    if (data.stock_count !== undefined) {
      if (data.stock_count === 0) {
        payload.availability_status = "Sold";
      } else if (data.stock_count > 0) {
        // If status was Sold (either passed in or currently in DB), flip to Available
        // Only auto-flip from Sold → Available; leave Reserved alone
        if (
          data.availability_status === "Sold" ||
          data.availability_status === undefined
        ) {
          // Need to check current status when not explicitly provided
          if (data.availability_status === undefined) {
            const { data: current } = await this.supabaseClient
              .from("product_variants")
              .select("availability_status")
              .eq("id", variantId)
              .eq("organization_id", organizationId)
              .single();
            if (current?.availability_status === "Sold") {
              payload.availability_status = "Available";
            }
          } else {
            // Explicitly passed "Sold" but stock > 0 → override to Available
            payload.availability_status = "Available";
          }
        }
      }
    }

    const { data: variant, error } = await this.supabaseClient
      .from("product_variants")
      .update(payload)
      .eq("id", variantId)
      .eq("organization_id", organizationId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update variant: ${error.message}`);
    return variant;
  }

  async decrementStock(
    variantId: string,
    quantity: number,
    organizationId: string,
  ): Promise<ProductVariant> {
    // Fetch current stock first to validate
    const { data: current, error: fetchError } = await this.supabaseClient
      .from("product_variants")
      .select("stock_count")
      .eq("id", variantId)
      .eq("organization_id", organizationId)
      .single();

    if (fetchError || !current) {
      throw new Error("Variant not found");
    }

    const newStock = current.stock_count - quantity;
    if (newStock < 0) {
      throw new Error(
        `Insufficient stock. Current: ${current.stock_count}, requested: ${quantity}`,
      );
    }

    const updatePayload: Record<string, unknown> = {
      stock_count: newStock,
      updated_at: new Date().toISOString(),
    };

    // Auto-mark as Sold when stock hits 0
    if (newStock === 0) {
      updatePayload.availability_status = "Sold";
    }

    const { data: variant, error } = await this.supabaseClient
      .from("product_variants")
      .update(updatePayload)
      .eq("id", variantId)
      .eq("organization_id", organizationId)
      .select()
      .single();

    if (error) throw new Error(`Failed to decrement stock: ${error.message}`);
    return variant;
  }

  async delete(variantId: string, organizationId: string): Promise<void> {
    // Get all images to delete from storage
    const { data: images } = await this.supabaseClient
      .from("variant_images")
      .select("storage_path")
      .eq("variant_id", variantId)
      .eq("organization_id", organizationId);

    if (images && images.length > 0) {
      const paths = images.map((img: any) => img.storage_path);
      await this.supabaseClient.storage.from(STORAGE_BUCKET).remove(paths);
    }

    const { error } = await this.supabaseClient
      .from("product_variants")
      .delete()
      .eq("id", variantId)
      .eq("organization_id", organizationId);

    if (error) throw new Error(`Failed to delete variant: ${error.message}`);
  }

  async uploadImage(
    variantId: string,
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
    organizationId: string,
  ): Promise<VariantImage> {
    const ext = filename.split(".").pop() || "jpg";
    const storagePath = `products/${productId}/variants/${variantId}/${uuidv4()}.${ext}`;

    const { error: uploadError } = await this.supabaseClient.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, { contentType: mimeType, upsert: false });

    if (uploadError)
      throw new Error(`Failed to upload variant image: ${uploadError.message}`);

    const {
      data: { publicUrl },
    } = this.supabaseClient.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);

    // Get current max display_order
    const { data: existing } = await this.supabaseClient
      .from("variant_images")
      .select("display_order")
      .eq("variant_id", variantId)
      .eq("organization_id", organizationId)
      .order("display_order", { ascending: false })
      .limit(1);

    const displayOrder =
      existing && existing.length > 0 ? existing[0].display_order + 1 : 0;

    const { data: imageRecord, error: dbError } = await this.supabaseClient
      .from("variant_images")
      .insert([
        {
          variant_id: variantId,
          product_id: productId,
          url: publicUrl,
          storage_path: storagePath,
          display_order: displayOrder,
          organization_id: organizationId,
        },
      ])
      .select()
      .single();

    if (dbError)
      throw new Error(
        `Failed to save variant image record: ${dbError.message}`,
      );
    return imageRecord;
  }

  async deleteImage(imageId: string, organizationId: string): Promise<void> {
    const { data: image } = await this.supabaseClient
      .from("variant_images")
      .select("storage_path")
      .eq("id", imageId)
      .eq("organization_id", organizationId)
      .single();

    if (image?.storage_path) {
      await this.supabaseClient.storage
        .from(STORAGE_BUCKET)
        .remove([image.storage_path]);
    }

    const { error } = await this.supabaseClient
      .from("variant_images")
      .delete()
      .eq("id", imageId)
      .eq("organization_id", organizationId);

    if (error)
      throw new Error(`Failed to delete variant image: ${error.message}`);
  }
}
