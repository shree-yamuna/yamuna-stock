/**
 * Catalog Page
 *
 * Shows each product variant as its own card — image + stock per color.
 * Auth required: redirects to /login if not authenticated.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { CatalogTemplate } from "@/components/templates/CatalogTemplate";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type { VariantCatalogItem, ProductFilters } from "@/core/domain/types";

interface CatalogPageProps {
  initialVariants: VariantCatalogItem[];
  isAdmin: boolean;
}

export default function CatalogPage({
  initialVariants,
  isAdmin,
}: CatalogPageProps): React.ReactElement {
  const router = useRouter();
  const [variants, setVariants] =
    useState<VariantCatalogItem[]>(initialVariants);
  const [filters, setFilters] = useState<ProductFilters>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleFilterChange = async (newFilters: ProductFilters) => {
    setFilters(newFilters);
    setIsLoading(true);
    try {
      const token = localStorage.getItem("access_token");
      const queryParams = new URLSearchParams();
      if (newFilters.search) queryParams.append("search", newFilters.search);
      if (newFilters.status) queryParams.append("status", newFilters.status);

      const response = await fetch(
        `/api/inventory/products/variants?${queryParams.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (response.ok) setVariants(await response.json());
    } catch (error) {
      console.error("Filter error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVariantClick = (productId: string) => {
    router.push(`/products/${productId}`);
  };

  const handleCreateClick = () => {
    router.push("/products/new");
  };

  return (
    <CatalogTemplate
      variants={variants}
      filters={filters}
      isAdmin={isAdmin}
      isLoading={isLoading}
      onFilterChange={handleFilterChange}
      onVariantClick={handleVariantClick}
      onCreateClick={handleCreateClick}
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

    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const variants = await productRepository.findAllVariants();

    return {
      props: {
        initialVariants: variants,
        isAdmin: authResult.userProfile.role === "admin",
      },
    };
  } catch (error) {
    console.error("Catalog page error:", error);
    return { redirect: { destination: "/login", permanent: false } };
  }
};
