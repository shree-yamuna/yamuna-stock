/**
 * Supabase Image Repository Implementation
 *
 * Implements IImageRepository using Supabase Storage and Postgres.
 * Images are stored per-variant in variant_images table.
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { IImageRepository } from "./interfaces";
import type { VariantImage } from "../domain/types";
import { v4 as uuidv4 } from "uuid";

const STORAGE_BUCKET_NAME = "product-images";

export class SupabaseImageRepository implements IImageRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async upload(
    productId: string,
    file: Buffer,
    filename: string,
    mimeType: string,
    organizationId: string
  ): Promise<VariantImage> {
    const fileExtension = filename.split(".").pop() || "jpg";
    const uniqueFilename = `${uuidv4()}.${fileExtension}`;
    const storagePath = `products/${productId}/${uniqueFilename}`;

    const { error: uploadError } = await this.supabaseClient.storage
      .from(STORAGE_BUCKET_NAME)
      .upload(storagePath, file, { contentType: mimeType, upsert: false });

    if (uploadError) {
      throw new Error(`Failed to upload image: ${uploadError.message}`);
    }

    const { data: publicUrlData } = this.supabaseClient.storage
      .from(STORAGE_BUCKET_NAME)
      .getPublicUrl(storagePath);

    const publicUrl = publicUrlData.publicUrl;

    const { data: existingImages, error: fetchError } =
      await this.supabaseClient
        .from("variant_images")
        .select("display_order")
        .eq("product_id", productId)
        .eq("organization_id", organizationId)
        .order("display_order", { ascending: false })
        .limit(1);

    if (fetchError) {
      throw new Error(`Failed to fetch existing images: ${fetchError.message}`);
    }

    const nextDisplayOrder =
      (existingImages && existingImages.length > 0
        ? (existingImages[0].display_order as number)
        : -1) + 1;

    const { data: imageRecord, error: insertError } = await this.supabaseClient
      .from("variant_images")
      .insert([
        {
          product_id: productId,
          variant_id: null,
          url: publicUrl,
          storage_path: storagePath,
          display_order: nextDisplayOrder,
          organization_id: organizationId,
        },
      ])
      .select()
      .single();

    if (insertError) {
      await this.supabaseClient.storage
        .from(STORAGE_BUCKET_NAME)
        .remove([storagePath]);
      throw new Error(`Failed to create image record: ${insertError.message}`);
    }

    return imageRecord as VariantImage;
  }

  async delete(imageId: string, organizationId: string): Promise<void> {
    const { data: imageRecord, error: fetchError } = await this.supabaseClient
      .from("variant_images")
      .select("storage_path")
      .eq("id", imageId)
      .eq("organization_id", organizationId)
      .single();

    if (fetchError) {
      throw new Error(`Failed to fetch image: ${fetchError.message}`);
    }
    if (!imageRecord) {
      throw new Error("Image not found");
    }

    const { error: deleteStorageError } = await this.supabaseClient.storage
      .from(STORAGE_BUCKET_NAME)
      .remove([(imageRecord as { storage_path: string }).storage_path]);

    if (deleteStorageError) {
      throw new Error(
        `Failed to delete image from storage: ${deleteStorageError.message}`,
      );
    }

    const { error: deleteDbError } = await this.supabaseClient
      .from("variant_images")
      .delete()
      .eq("id", imageId)
      .eq("organization_id", organizationId);

    if (deleteDbError) {
      throw new Error(
        `Failed to delete image record: ${deleteDbError.message}`,
      );
    }
  }

  async deleteAllForProduct(productId: string, organizationId: string): Promise<void> {
    const { data: images, error: fetchError } = await this.supabaseClient
      .from("variant_images")
      .select("storage_path")
      .eq("product_id", productId)
      .eq("organization_id", organizationId);

    if (fetchError) {
      throw new Error(`Failed to fetch product images: ${fetchError.message}`);
    }

    if (!images || images.length === 0) return;

    const storagePaths = (images as { storage_path: string }[]).map(
      (img) => img.storage_path,
    );
    const { error: deleteStorageError } = await this.supabaseClient.storage
      .from(STORAGE_BUCKET_NAME)
      .remove(storagePaths);

    if (deleteStorageError) {
      throw new Error(
        `Failed to delete images from storage: ${deleteStorageError.message}`,
      );
    }

    const { error: deleteDbError } = await this.supabaseClient
      .from("variant_images")
      .delete()
      .eq("product_id", productId)
      .eq("organization_id", organizationId);

    if (deleteDbError) {
      throw new Error(
        `Failed to delete image records: ${deleteDbError.message}`,
      );
    }
  }

  async findByProductId(productId: string, organizationId: string): Promise<VariantImage[]> {
    const { data, error } = await this.supabaseClient
      .from("variant_images")
      .select("*")
      .eq("product_id", productId)
      .eq("organization_id", organizationId)
      .order("display_order", { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch product images: ${error.message}`);
    }

    return (data || []) as VariantImage[];
  }
}
