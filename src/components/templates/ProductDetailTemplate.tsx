/**
 * ProductDetailTemplate Component
 *
 * Professional product detail page.
 * Mobile-first: info top, variants below.
 * Shows: name, purchase_price, sell_price, description, total stock, variant count, admin controls.
 * Pure component: receives data and callbacks, no data fetching.
 */

import React from "react";
import { Button } from "@/components/atoms/Button";
import { VariantManager } from "@/components/organisms/VariantManager";
import type {
  ProductDetail,
  ProductVariantDetail,
  AvailabilityStatus,
} from "@/core/domain/types";

interface ProductDetailTemplateProps {
  product: ProductDetail;
  variants: ProductVariantDetail[];
  isAdmin: boolean;
  isLoading?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onBack?: () => void;
  onVariantAdd: (
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number,
  ) => Promise<void>;
  onVariantUpdate: (
    variantId: string,
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number | null,
  ) => Promise<void>;
  onVariantDelete: (variantId: string) => Promise<void>;
  onVariantImageUpload: (variantId: string, file: File) => Promise<void>;
  onVariantImageDelete: (variantId: string, imageId: string) => Promise<void>;
}

export function ProductDetailTemplate({
  product,
  variants,
  isAdmin,
  isLoading = false,
  onEdit,
  onDelete,
  onBack,
  onVariantAdd,
  onVariantUpdate,
  onVariantDelete,
  onVariantImageUpload,
  onVariantImageDelete,
}: ProductDetailTemplateProps): React.ReactElement {
  const totalStock = variants.reduce((sum, v) => sum + v.stock_count, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <button
              onClick={onBack}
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
              Back
            </button>

            {isAdmin && (
              <div className="flex items-center gap-2">
                <Button
                  onClick={onEdit}
                  variant="secondary"
                  size="sm"
                  disabled={isLoading}
                >
                  <svg
                    className="w-3.5 h-3.5 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                  Edit
                </Button>
                <Button
                  onClick={onDelete}
                  variant="danger"
                  size="sm"
                  disabled={isLoading}
                >
                  <svg
                    className="w-3.5 h-3.5 mr-1"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                  Delete
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Product Info */}
        <div className="bg-white rounded-2xl border border-border p-5 space-y-4">
          {/* Name + category */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground leading-tight">
              {product.name}
            </h1>
            {product.category && (
              <p className="text-sm text-muted-foreground mt-1">
                {product.category.name}
              </p>
            )}
          </div>

          {/* Prices side by side */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="bg-secondary rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Purchase Price
              </p>
              <p className="text-xl font-black text-foreground mt-0.5">
                ₹{product.purchase_price.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-primary/5 rounded-xl px-4 py-3">
              <p className="text-xs font-semibold text-primary/70 uppercase tracking-wider">
                Sell Price
              </p>
              <p className="text-xl font-black text-primary mt-0.5">
                ₹{product.sell_price.toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                Description
              </p>
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {product.description}
              </p>
            </div>
          )}

          {/* Stock summary */}
          <div className="flex items-center gap-4 pt-1 border-t border-border">
            <div className="flex items-center gap-1.5">
              <svg
                className="w-4 h-4 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                />
              </svg>
              <span className="text-sm font-semibold text-foreground">
                {totalStock} pcs total
              </span>
            </div>
            <span className="text-muted-foreground">·</span>
            <span className="text-sm text-muted-foreground">
              {variants.length} color{variants.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* Meta */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground border-t border-border pt-3">
            <span>
              Added{" "}
              {new Date(product.created_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <span>•</span>
            <span>
              Updated{" "}
              {new Date(product.updated_at).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>
        </div>

        {/* Color Variants Section */}
        <div>
          <div className="flex items-center gap-2 mb-4">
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
                  d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Color Variants
              </h2>
              <p className="text-xs text-muted-foreground">
                {variants.length > 0
                  ? `${variants.length} color${variants.length !== 1 ? "s" : ""} · ${totalStock} total pieces`
                  : "No variants yet"}
              </p>
            </div>
          </div>
          <VariantManager
            productId={product.id}
            variants={variants}
            isAdmin={isAdmin}
            onAdd={onVariantAdd}
            onUpdate={onVariantUpdate}
            onDelete={onVariantDelete}
            onImageUpload={onVariantImageUpload}
            onImageDelete={onVariantImageDelete}
            isLoading={isLoading}
          />
        </div>
      </main>
    </div>
  );
}
