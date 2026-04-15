/**
 * FormTemplate Component
 *
 * Create/edit product page layout.
 * Shows product details form with sticky header and save bar.
 * Pure component: receives data and callbacks, no data fetching.
 * Images are managed per-variant on the product detail page.
 */

import React from "react";
import { ProductForm } from "@/components/organisms/ProductForm";
import { Button } from "@/components/atoms/Button";
import type {
  ProductDetail,
  CreateProductInput,
  UpdateProductInput,
} from "@/core/domain/types";

interface FormTemplateProps {
  title: string;
  initialProduct?: ProductDetail;
  isLoading?: boolean;
  onSubmit: (data: CreateProductInput | UpdateProductInput) => Promise<void>;
  onCancel: () => void;
}

export function FormTemplate({
  title,
  initialProduct,
  isLoading = false,
  onSubmit,
  onCancel,
}: FormTemplateProps): React.ReactElement {
  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <button
              type="button"
              onClick={onCancel}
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

            <h1 className="text-base font-bold text-foreground">{title}</h1>

            <Button
              type="submit"
              form="product-form"
              variant="primary"
              size="sm"
              isLoading={isLoading}
              disabled={isLoading}
            >
              {isLoading ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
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
                Name, prices and description
              </p>
            </div>
          </div>
          <ProductForm
            initialProduct={initialProduct}
            onSubmit={onSubmit}
            isLoading={isLoading}
          />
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
            {isLoading
              ? "Saving..."
              : initialProduct
                ? "Update Product"
                : "Create Product"}
          </Button>
        </div>
      </div>
    </div>
  );
}
