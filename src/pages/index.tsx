/**
 * Catalog Page
 *
 * Shows one card per product with aggregated stock and variant count.
 * Click a product to see its variants on the detail page.
 * Auth required: redirects to /login if not authenticated.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { CatalogTemplate } from "@/components/templates/CatalogTemplate";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { ProductService } from "@/core/services/ProductService";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type {
  ProductListItem,
  ProductFilters,
  AvailabilityStatus,
} from "@/core/domain/types";

interface CatalogPageProps {
  initialProducts: ProductListItem[];
  isAdmin: boolean;
}

export default function CatalogPage({
  initialProducts,
  isAdmin,
}: CatalogPageProps): React.ReactElement {
  const router = useRouter();
  const [products, setProducts] = useState<ProductListItem[]>(initialProducts);
  const [filters, setFilters] = useState<ProductFilters>({});
  const [isLoading, setIsLoading] = useState(false);
  const [expandedProductId, setExpandedProductId] = useState<string | null>(
    null,
  );

  const handleToggleExpand = (productId: string) => {
    setExpandedProductId((current) =>
      current === productId ? null : productId,
    );
  };

  const handleFilterChange = async (newFilters: ProductFilters) => {
    setFilters(newFilters);

    // Only refetch from server when search text changes
    const searchChanged = newFilters.search !== filters.search;
    if (!searchChanged) return;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const queryParams = new URLSearchParams();
      if (newFilters.search) queryParams.append("search", newFilters.search);
      // Status filtering is done client-side at the variant level — don't send to server

      const response = await fetch(
        `/api/inventory/products?${queryParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include", // Include cookies for auth
        },
      );
      if (response.ok) setProducts(await response.json());
    } catch (error) {
      console.error("Filter error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleProductClick = (productId: string) => {
    router.push(`/products/${productId}`);
  };

  const handleCreateClick = () => {
    router.push("/products/new");
  };

  const handleSellOne = async (productId: string, variantId: string) => {
    // Optimistic UI update — decrement immediately
    setProducts((currentProducts) =>
      currentProducts.map((product) => {
        if (product.id !== productId) return product;

        const updatedVariants = product.variants.map((v) => {
          if (v.variant_id !== variantId || v.stock_count <= 0) return v;
          const newStock = v.stock_count - 1;
          return {
            ...v,
            stock_count: newStock,
            availability_status: (newStock === 0
              ? "Sold"
              : v.availability_status) as AvailabilityStatus,
          };
        });

        const newTotalStock = updatedVariants.reduce(
          (sum, v) => sum + v.stock_count,
          0,
        );

        let derivedStatus: AvailabilityStatus = "Sold";
        if (
          updatedVariants.some((v) => v.availability_status === "Available")
        ) {
          derivedStatus = "Available";
        } else if (
          updatedVariants.some((v) => v.availability_status === "Reserved")
        ) {
          derivedStatus = "Reserved";
        }

        return {
          ...product,
          variants: updatedVariants,
          total_stock: newTotalStock,
          availability_status: derivedStatus,
        };
      }),
    );

    // Call API in background
    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        `/api/inventory/products/${productId}/variants/${variantId}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          credentials: "include", // Include cookies for auth
          body: JSON.stringify({ quantity: 1 }),
        },
      );

      if (!response.ok) {
        // Revert on failure — refetch products
        const refetchResponse = await fetch(`/api/inventory/products`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: "include",
        });
        if (refetchResponse.ok) setProducts(await refetchResponse.json());
      }
    } catch (error) {
      console.error("Sell error:", error);
    }
  };

  return (
    <CatalogTemplate
      products={products}
      filters={filters}
      isAdmin={isAdmin}
      isLoading={isLoading}
      expandedProductId={expandedProductId}
      onToggleExpand={handleToggleExpand}
      onFilterChange={handleFilterChange}
      onProductClick={handleProductClick}
      onCreateClick={handleCreateClick}
      onSellOne={handleSellOne}
    />
  );
}

export const getServerSideProps: GetServerSideProps<CatalogPageProps> = async (
  context,
) => {
  try {
    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    const authResult = await validateAuthSession(
      context.req as any,
      supabaseServerClient,
      userRepository,
    );

    if (!authResult.authenticated || !authResult.userProfile) {
      return { redirect: { destination: "/login", permanent: false } };
    }

    const organizationId = authResult.userProfile.organization_id;
    if (!organizationId) {
      return { redirect: { destination: "/login", permanent: false } };
    }

    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const productService = new ProductService(productRepository);
    const products = await productService.findAllProducts(organizationId);

    return {
      props: {
        initialProducts: products,
        isAdmin: authResult.userProfile.role === "admin",
      },
    };
  } catch (error) {
    console.error("Catalog page error:", error);
    return { redirect: { destination: "/login", permanent: false } };
  }
};
