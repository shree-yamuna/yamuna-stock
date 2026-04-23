/**
 * Supabase Product Repository Implementation
 *
 * Implements IProductRepository using Supabase Postgres.
 * Products hold common fields; per-color data lives in product_variants.
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { IProductRepository } from "./interfaces";
import type {
  Product,
  ProductListItem,
  VariantCatalogItem,
  VariantSummary,
  ProductDetail,
  CreateProductInput,
  UpdateProductInput,
  ProductFilters,
  AvailabilityStatus,
  Category,
  ProductVariantDetail,
  InventoryAnalytics,
} from "../domain/types";

export class SupabaseProductRepository implements IProductRepository {
  constructor(private readonly supabaseClient: SupabaseClient) {}

  async findAll(
    organizationId: string,
    filters?: ProductFilters,
  ): Promise<ProductListItem[]> {
    let query = this.supabaseClient
      .from("products")
      .select(
        `
        id, name, purchase_price, sell_price, created_at, organization_id,
        product_variants(id, color_name, sku, stock_count, availability_status, sell_price, display_order,
          variant_images(url, display_order)
        )
      `,
      )
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (filters?.search) {
      query = query.ilike("name", `%${filters.search}%`);
    }

    const { data, error } = await query;
    if (error) throw new Error(`Failed to fetch products: ${error.message}`);

    return (data || [])
      .map((row: Record<string, unknown>) => {
        const variants =
          (row.product_variants as Record<string, unknown>[]) || [];
        const totalStock = variants.reduce(
          (sum: number, v: Record<string, unknown>) =>
            sum + ((v.stock_count as number) || 0),
          0,
        );

        // Derive status: if any Available → Available, else if any Reserved → Reserved, else Sold
        let derivedStatus: AvailabilityStatus = "Sold";
        if (
          variants.some(
            (v: Record<string, unknown>) =>
              v.availability_status === "Available",
          )
        ) {
          derivedStatus = "Available";
        } else if (
          variants.some(
            (v: Record<string, unknown>) =>
              v.availability_status === "Reserved",
          )
        ) {
          derivedStatus = "Reserved";
        }

        // Filter by status if requested
        if (filters?.status && derivedStatus !== filters.status) return null;

        // Get primary image from first variant sorted by display_order
        const sortedVariants = [...variants].sort(
          (a: Record<string, unknown>, b: Record<string, unknown>) =>
            ((a.display_order as number) || 0) -
            ((b.display_order as number) || 0),
        );
        let primaryImageUrl: string | null = null;
        for (const variant of sortedVariants) {
          const images = (
            (variant.variant_images as Record<string, unknown>[]) || []
          ).sort(
            (a: Record<string, unknown>, b: Record<string, unknown>) =>
              ((a.display_order as number) || 0) -
              ((b.display_order as number) || 0),
          );
          if (images.length > 0) {
            primaryImageUrl = images[0].url as string;
            break;
          }
        }

        // Build variant summaries for expand view
        const variantSummaries: VariantSummary[] = sortedVariants.map(
          (v: Record<string, unknown>) => {
            const images = (
              (v.variant_images as Record<string, unknown>[]) || []
            ).sort(
              (a: Record<string, unknown>, b: Record<string, unknown>) =>
                ((a.display_order as number) || 0) -
                ((b.display_order as number) || 0),
            );
            return {
              variant_id: v.id as string,
              color_name: v.color_name as string,
              sku: (v.sku as string | null) ?? null,
              stock_count: (v.stock_count as number) || 0,
              availability_status:
                (v.availability_status as AvailabilityStatus) || "Available",
              sell_price: (v.sell_price as number | null) ?? null,
              primary_image_url:
                images.length > 0 ? (images[0].url as string) : null,
            };
          },
        );

        return {
          id: row.id as string,
          name: row.name as string,
          purchase_price: (row.purchase_price as number) || 0,
          sell_price: (row.sell_price as number) || 0,
          total_stock: totalStock,
          variant_count: variants.length,
          primary_image_url: primaryImageUrl,
          availability_status: derivedStatus,
          variants: variantSummaries,
        } satisfies ProductListItem;
      })
      .filter((item): item is ProductListItem => item !== null);
  }

  async findAllVariants(
    organizationId: string,
    filters?: ProductFilters,
  ): Promise<VariantCatalogItem[]> {
    let query = this.supabaseClient
      .from("product_variants")
      .select(
        `
        id, product_id, color_name, sku, stock_count, availability_status, sell_price, display_order, organization_id,
        variant_images(url, display_order),
        products(name, sell_price)
      `,
      )
      .eq("organization_id", organizationId)
      .order("display_order", { ascending: true });

    const { data, error } = await query;
    if (error) throw new Error(`Failed to fetch variants: ${error.message}`);

    return (data || [])
      .map((row: any) => {
        const product = row.products as any;
        const productName: string = product?.name || "";
        const productSellPrice: number = product?.sell_price || 0;

        // Filter by search on product name
        if (filters?.search) {
          const search = filters.search.toLowerCase();
          if (
            !productName.toLowerCase().includes(search) &&
            !(row.color_name as string).toLowerCase().includes(search) &&
            !(row.sku as string | null)?.toLowerCase().includes(search)
          ) {
            return null;
          }
        }

        // Filter by status
        if (filters?.status && row.availability_status !== filters.status) {
          return null;
        }

        // Get primary image
        const images = ((row.variant_images as any[]) || []).sort(
          (a: any, b: any) => (a.display_order || 0) - (b.display_order || 0),
        );
        const primaryImageUrl = images.length > 0 ? images[0].url : null;

        return {
          product_id: row.product_id as string,
          product_name: productName,
          sell_price: (row.sell_price as number | null) ?? productSellPrice,
          variant_id: row.id as string,
          color_name: row.color_name as string,
          sku: (row.sku as string | null) ?? null,
          stock_count: row.stock_count as number,
          availability_status: row.availability_status as AvailabilityStatus,
          primary_image_url: primaryImageUrl,
        } satisfies VariantCatalogItem;
      })
      .filter((item): item is VariantCatalogItem => item !== null);
  }

  async findById(
    productId: string,
    organizationId: string,
  ): Promise<ProductDetail | null> {
    const { data, error } = await this.supabaseClient
      .from("products")
      .select(
        `
        id, name, description, purchase_price, sell_price, category_id, organization_id, created_at, updated_at,
        categories(id, name, created_at, updated_at),
        product_variants(
          id, product_id, color_name, sku, stock_count, availability_status, sell_price, display_order, organization_id, created_at, updated_at,
          variant_images(id, variant_id, product_id, url, storage_path, display_order, created_at)
        )
      `,
      )
      .eq("id", productId)
      .eq("organization_id", organizationId)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new Error(`Failed to fetch product: ${error.message}`);
    }
    if (!data) return null;

    const rawVariants =
      (data.product_variants as Record<string, unknown>[]) || [];
    const variants: ProductVariantDetail[] = rawVariants
      .sort(
        (a: Record<string, unknown>, b: Record<string, unknown>) =>
          ((a.display_order as number) || 0) -
          ((b.display_order as number) || 0),
      )
      .map((v: Record<string, unknown>) => {
        const rawImages = (v.variant_images as Record<string, unknown>[]) || [];
        return {
          id: v.id as string,
          product_id: v.product_id as string,
          color_name: v.color_name as string,
          sku: (v.sku as string | null) ?? null,
          stock_count: v.stock_count as number,
          availability_status: v.availability_status as AvailabilityStatus,
          sell_price: (v.sell_price as number | null) ?? null,
          display_order: v.display_order as number,
          organization_id: v.organization_id as string,
          created_at: v.created_at as string,
          updated_at: v.updated_at as string,
          images: rawImages
            .sort(
              (a: Record<string, unknown>, b: Record<string, unknown>) =>
                ((a.display_order as number) || 0) -
                ((b.display_order as number) || 0),
            )
            .map((img: Record<string, unknown>) => ({
              id: img.id as string,
              variant_id: img.variant_id as string,
              product_id: img.product_id as string,
              url: img.url as string,
              storage_path: img.storage_path as string,
              display_order: img.display_order as number,
              created_at: img.created_at as string,
            })),
        };
      });

    return {
      id: data.id as string,
      name: data.name as string,
      description: (data.description as string | null) ?? null,
      purchase_price: (data.purchase_price as number) || 0,
      sell_price: (data.sell_price as number) || 0,
      category_id: (data.category_id as string | null) ?? null,
      organization_id: data.organization_id as string,
      created_at: data.created_at as string,
      updated_at: data.updated_at as string,
      category: (data.categories as unknown as Category) ?? null,
      variants,
    };
  }

  async create(
    data: CreateProductInput,
    organizationId: string,
  ): Promise<Product> {
    const { data: product, error } = await this.supabaseClient
      .from("products")
      .insert([
        {
          name: data.name.trim(),
          description: data.description?.trim() ?? null,
          purchase_price: data.purchase_price,
          sell_price: data.sell_price,
          category_id: data.category_id ?? null,
          organization_id: organizationId,
        },
      ])
      .select()
      .single();

    if (error) throw new Error(`Failed to create product: ${error.message}`);
    return product as Product;
  }

  async update(
    productId: string,
    data: UpdateProductInput,
    organizationId: string,
  ): Promise<Product> {
    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (data.name !== undefined) payload.name = data.name.trim();
    if (data.description !== undefined)
      payload.description = data.description?.trim() ?? null;
    if (data.purchase_price !== undefined)
      payload.purchase_price = data.purchase_price;
    if (data.sell_price !== undefined) payload.sell_price = data.sell_price;
    if (data.category_id !== undefined) payload.category_id = data.category_id;

    const { data: product, error } = await this.supabaseClient
      .from("products")
      .update(payload)
      .eq("id", productId)
      .eq("organization_id", organizationId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update product: ${error.message}`);
    return product as Product;
  }

  async delete(productId: string, organizationId: string): Promise<void> {
    const { error } = await this.supabaseClient
      .from("products")
      .delete()
      .eq("id", productId)
      .eq("organization_id", organizationId);

    if (error) throw new Error(`Failed to delete product: ${error.message}`);
  }

  async getAnalyticsSummary(
    organizationId: string,
  ): Promise<InventoryAnalytics> {
    // Fetch all products with their variants and categories
    const { data, error } = await this.supabaseClient
      .from("products")
      .select(
        `
        id, purchase_price, sell_price, category_id,
        categories(id, name),
        product_variants(stock_count, availability_status, sell_price)
      `,
      )
      .eq("organization_id", organizationId);

    if (error)
      throw new Error(`Failed to fetch analytics data: ${error.message}`);

    const products = data || [];

    let totalProducts = products.length;
    let totalVariants = 0;
    let totalItems = 0;
    let lowStockVariants = 0;
    let outOfStockVariants = 0;
    let totalInventoryValuePurchase = 0;
    let totalInventoryValueSell = 0;

    const categoryMap = new Map<
      string,
      { id: string; name: string; count: number }
    >();
    const statusCounts: Record<AvailabilityStatus, number> = {
      Available: 0,
      Sold: 0,
      Reserved: 0,
    };

    for (const prod of products) {
      const variants = (prod.product_variants as any[]) || [];
      totalVariants += variants.length;

      const category = prod.categories as any;
      if (category) {
        const existing = categoryMap.get(category.id);
        if (existing) {
          existing.count++;
        } else {
          categoryMap.set(category.id, {
            id: category.id,
            name: category.name,
            count: 1,
          });
        }
      }

      for (const v of variants) {
        const stock = v.stock_count || 0;
        totalItems += stock;

        if (stock === 0) outOfStockVariants++;
        else if (stock <= 5) lowStockVariants++;

        if (v.availability_status) {
          statusCounts[v.availability_status as AvailabilityStatus]++;
        }

        // Financials
        totalInventoryValuePurchase += (prod.purchase_price || 0) * stock;
        const effectiveSellPrice = v.sell_price ?? prod.sell_price ?? 0;
        totalInventoryValueSell += effectiveSellPrice * stock;
      }
    }

    return {
      totalProducts,
      totalVariants,
      totalItems,
      lowStockVariants,
      outOfStockVariants,
      totalInventoryValuePurchase,
      totalInventoryValueSell,
      potentialProfit: totalInventoryValueSell - totalInventoryValuePurchase,
      categoryDistribution: Array.from(categoryMap.values()).sort(
        (a, b) => b.count - a.count,
      ),
      statusDistribution: Object.entries(statusCounts).map(
        ([status, count]) => ({
          status: status as AvailabilityStatus,
          count,
        }),
      ),
    };
  }
}
