/**
 * FormTemplate Component
 *
 * Create/edit product page. No header — AppShell provides it.
 * Sticky top bar with cancel + save. Sticky bottom save bar.
 * 320px+ mobile-first.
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
      {/* Sub-header: cancel + title + save */}
      <div className="sticky top-12 z-30 bg-white/95 backdrop-blur-md border-b border-border">
        <div className="flex items-center justify-between h-12 px-3 sm:px-6 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors shrink-0"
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

          <h1 className="text-sm font-bold text-foreground truncate">
            {title}
          </h1>

          <Button
            type="submit"
            form="product-form"
            variant="primary"
            size="sm"
            isLoading={isLoading}
            disabled={isLoading}
          >
            Save
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="px-3 sm:px-6 py-4 pb-28 max-w-2xl mx-auto">
        <section className="bg-white rounded-2xl border border-border p-4 sm:p-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">
            Product Details
          </p>
          <ProductForm
            initialProduct={initialProduct}
            onSubmit={onSubmit}
            isLoading={isLoading}
          />
        </section>
      </div>

      {/* Sticky bottom save bar — full width, iPhone safe area */}
      <div
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-border px-3 pt-3"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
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
