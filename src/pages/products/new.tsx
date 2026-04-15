/**
 * Create Product Page
 *
 * Admin-only page for creating new products.
 * Auth required: redirects to /login if not authenticated.
 * Admin-only: redirects to / if not admin.
 * After creation, redirects to product detail page where variants can be added.
 */

import React, { useState } from "react";
import { useRouter } from "next/router";
import type { GetServerSideProps } from "next";
import { ProductForm } from "@/components/organisms/ProductForm";
import { Button } from "@/components/atoms/Button";
import { SupabaseUserRepository } from "@/core/repositories/SupabaseUserRepository";
import { getSupabaseServerClient } from "@/core/infrastructure/supabaseClient";
import { validateAuthSession } from "@/core/infrastructure/authMiddleware";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "@/core/domain/types";

export default function CreateProductPage(): React.ReactElement {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (
    data: CreateProductInput | UpdateProductInput,
  ) => {
    setIsLoading(true);

    try {
      const token = localStorage.getItem("access_token");

      const response = await fetch("/api/inventory/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        alert(errorData.error || "Failed to create product");
        setIsLoading(false);
        return;
      }

      const newProduct = await response.json();
      router.push(`/products/${newProduct.id}`);
    } catch (error) {
      console.error("Create product error:", error);
      alert("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push("/");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              Cancel
            </button>

            <h1 className="text-base font-bold text-foreground">
              Create New Product
            </h1>

            <Button
              type="submit"
              form="product-form"
              variant="primary"
              size="sm"
              isLoading={isLoading}
              disabled={isLoading}
            >
              {isLoading ? "Creating..." : "Create"}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-28">
        <section className="bg-white rounded-2xl border border-border p-5">
          <div className="flex items-center gap-2 mb-5">
            <div className="w-7 h-7 bg-primary/10 rounded-lg flex items-center justify-center">
              <svg
                className="w-4 h-4 text-primary"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Product Details
              </h2>
              <p className="text-xs text-muted-foreground">
                Add color variants and images after creating the product
              </p>
            </div>
          </div>
          <ProductForm onSubmit={handleSubmit} isLoading={isLoading} />
        </section>
      </main>

      {/* Sticky Bottom Save Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-md border-t border-border px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <Button
            type="submit"
            form="product-form"
            variant="primary"
            isLoading={isLoading}
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? "Creating..." : "Create Product"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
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

    if (authResult.userProfile.role !== "admin") {
      return { redirect: { destination: "/", permanent: false } };
    }

    return { props: {} };
  } catch (error) {
    console.error("Create product page error:", error);
    return { redirect: { destination: "/login", permanent: false } };
  }
};
