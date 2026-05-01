/**
 * Product Detail Page
 *
 * Displays product detail with gallery, info, variants, and admin controls.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { ProductDetailTemplate } from "@/components/templates/ProductDetailTemplate";
import { ConfirmDialog } from "@/components/organisms/ConfirmDialog";
import { SupabaseProductRepository } from "@/core/repositories/SupabaseProductRepository";
import { SupabaseVariantRepository } from "@/core/repositories/SupabaseVariantRepository";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { compressImage } from "@/core/infrastructure/imageUtils";
import { ProductService } from "@/core/services/ProductService";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type {
  ProductDetail,
  ProductVariantDetail,
  AvailabilityStatus,
} from "@/core/domain/types";

interface ProductDetailPageProps {
  product: ProductDetail;
  isAdmin: boolean;
}

export default function ProductDetailPage({
  product: initialProduct,
  isAdmin,
}: ProductDetailPageProps): React.ReactElement {
  const router = useRouter();
  const [product, setProduct] = useState<ProductDetail>(initialProduct);
  const [variants, setVariants] = useState<ProductVariantDetail[]>(
    initialProduct.variants,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Suppress unused warning — product state kept for future use
  void setProduct;

  const token = () => localStorage.getItem("access_token");

  const refreshVariants = async () => {
    const res = await fetch(`/api/inventory/products/${product.id}/variants`, {
      headers: { Authorization: `Bearer ${token()}` },
    });
    if (res.ok) setVariants(await res.json());
  };

  const handleEdit = () => {
    router.push(`/products/${product.id}/edit`);
  };

  const handleDelete = async () => {
    setIsLoading(true);

    try {
      const response = await fetch(`/api/inventory/products/${product.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });

      if (!response.ok) {
        alert("Failed to delete product");
        setIsLoading(false);
        return;
      }

      router.push("/");
    } catch (error) {
      console.error("Delete error:", error);
      alert("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    router.push("/");
  };

  const handleVariantAdd = async (
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number,
  ) => {
    await fetch(`/api/inventory/products/${product.id}/variants`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token()}`,
      },
      body: JSON.stringify({
        color_name: colorName,
        stock_count: stockCount,
        sku,
        availability_status: availabilityStatus,
        sell_price: sellPrice,
      }),
    });
    await refreshVariants();
  };

  const handleVariantUpdate = async (
    variantId: string,
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number | null,
  ) => {
    const formData = new FormData();
    formData.append("color_name", colorName);
    formData.append("stock_count", stockCount.toString());
    if (sku !== undefined) formData.append("sku", sku);
    if (availabilityStatus !== undefined)
      formData.append("availability_status", availabilityStatus);
    if (sellPrice !== undefined && sellPrice !== null)
      formData.append("sell_price", sellPrice.toString());
    else if (sellPrice === null) formData.append("sell_price", "");

    await fetch(`/api/inventory/products/${product.id}/variants/${variantId}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token()}` },
      body: formData,
    });
    await refreshVariants();
  };

  const handleVariantDelete = async (variantId: string) => {
    await fetch(`/api/inventory/products/${product.id}/variants/${variantId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token()}` },
    });
    await refreshVariants();
  };

  const handleVariantImageUpload = async (variantId: string, file: File) => {
    setIsLoading(true);
    try {
      // Compress image asynchronously (non-blocking with progress feedback)
      const compressedFile = await compressImage(file);

      const formData = new FormData();
      formData.append("image", compressedFile);

      // Upload image
      const response = await fetch(
        `/api/inventory/products/${product.id}/variants/${variantId}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token()}` },
          credentials: "include",
          body: formData,
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        alert(errorData.error || "Failed to upload image");
        return;
      }

      // Optimistic UI update - only refetch the specific variant instead of all variants
      const variantResponse = await fetch(
        `/api/inventory/products/${product.id}/variants`,
        {
          headers: { Authorization: `Bearer ${token()}` },
          credentials: "include",
        },
      );

      if (variantResponse.ok) {
        const updatedVariants = await variantResponse.json();
        setVariants(updatedVariants);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("An error occurred during image upload.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVariantImageDelete = async (
    _variantId: string,
    imageId: string,
  ) => {
    await fetch(`/api/inventory/variants/images/${imageId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token()}` },
    });
    await refreshVariants();
  };

  return (
    <>
      <ProductDetailTemplate
        product={product}
        variants={variants}
        isAdmin={isAdmin}
        isLoading={isLoading}
        onEdit={handleEdit}
        onDelete={() => setShowDeleteConfirm(true)}
        onBack={handleBack}
        onVariantAdd={handleVariantAdd}
        onVariantUpdate={handleVariantUpdate}
        onVariantDelete={handleVariantDelete}
        onVariantImageUpload={handleVariantImageUpload}
        onVariantImageDelete={handleVariantImageDelete}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        isDangerous
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
        isLoading={isLoading}
      />
    </>
  );
}

export const getServerSideProps: GetServerSideProps<
  ProductDetailPageProps
> = async (context) => {
  try {
    const { id } = context.params as { id: string };

    const supabaseServerClient = getSupabaseServerClient();
    const userRepository = new SupabaseUserRepository(supabaseServerClient);

    // Validate auth session
    const authResult = await validateAuthSession(
      context.req as any,
      supabaseServerClient,
      userRepository,
    );

    if (!authResult.authenticated || !authResult.userProfile) {
      return {
        redirect: {
          destination: "/login",
          permanent: false,
        },
      };
    }

    const productRepository = new SupabaseProductRepository(
      supabaseServerClient,
    );
    const variantRepository = new SupabaseVariantRepository(
      supabaseServerClient,
    );
    const productService = new ProductService(productRepository);
    const organizationId = authResult.userProfile.organization_id;

    if (!organizationId) {
      return {
        redirect: {
          destination: "/login",
          permanent: false,
        },
      };
    }

    const product = await productService.findProductById(id, organizationId);
    if (!product) return { notFound: true };

    const variants = await variantRepository.findByProductId(
      id,
      organizationId,
    );
    product.variants = variants;

    return {
      props: {
        product,
        isAdmin: authResult.userProfile.role === "admin",
      },
    };
  } catch (error) {
    console.error("Product detail page error:", error);
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }
};
