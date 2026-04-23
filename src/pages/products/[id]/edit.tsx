/**
 * Edit Product Page
 *
 * Admin-only page for editing existing products.
 * Auth required: redirects to /login if not authenticated.
 * Admin-only: redirects to / if not admin.
 * Images are managed per-variant on the product detail page.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { FormTemplate } from "@/components/templates/FormTemplate";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type { ProductDetail, UpdateProductInput } from "@/core/domain/types";

interface EditProductPageProps {
  product: ProductDetail;
}

export default function EditProductPage({
  product: initialProduct,
}: EditProductPageProps): React.ReactElement {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (data: UpdateProductInput) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");
      const response = await fetch(
        `/api/inventory/products/${initialProduct.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(data),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        alert(errorData.error || "Failed to update product");
        setIsLoading(false);
        return;
      }

      router.push(`/products/${initialProduct.id}`);
    } catch (error) {
      console.error("Update product error:", error);
      alert("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push(`/products/${initialProduct.id}`);
  };

  return (
    <FormTemplate
      title="Edit Product"
      initialProduct={initialProduct}
      isLoading={isLoading}
      onSubmit={handleSubmit}
      onCancel={handleCancel}
    />
  );
}

export const getServerSideProps: GetServerSideProps<
  EditProductPageProps
> = async (context) => {
  try {
    const { id } = context.params as { id: string };

    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    const authResult = await validateAuthSession(
      context.req as Parameters<typeof validateAuthSession>[0],
      supabaseServerClient,
      userRepository,
    );

    if (!authResult.authenticated || !authResult.userProfile) {
      return { redirect: { destination: "/login", permanent: false } };
    }

    if (authResult.userProfile.role !== "admin") {
      return { redirect: { destination: "/", permanent: false } };
    }

    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const organizationId = authResult.userProfile.organization_id;
    if (!organizationId) {
      return { redirect: { destination: "/login", permanent: false } };
    }
    const product = await productRepository.findById(id, organizationId);

    if (!product) return { notFound: true };

    return { props: { product } };
  } catch (error) {
    console.error("Edit product page error:", error);
    return { redirect: { destination: "/login", permanent: false } };
  }
};
