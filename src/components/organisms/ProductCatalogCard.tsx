/**
 * ProductCatalogCard Organism Component
 *
 * Row-based product display for the catalog.
 * Collapsed: compact row with product thumbnail, name, total stock.
 * Expanded: grid of large variant images with stock overlay + quick sell button.
 * Pure component: receives ProductListItem, emits callbacks.
 */

import React from "react";
import { Image } from "@/components/atoms/Image";
import type { ProductListItem, VariantSummary } from "@/core/domain/types";

interface ProductCatalogCardProps {
  product: ProductListItem;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onNavigate: () => void;
  onSellOne: (productId: string, variantId: string) => void;
}

const STATUS_DOT: Record<string, string> = {
  Available: "bg-emerald-400",
  Sold: "bg-rose-400",
  Reserved: "bg-amber-400",
};

export function VariantImageCard({
  variant,
  productId,
  productSellPrice,
  productName,
  onSellOne,
}: {
  variant: VariantSummary;
  productId: string;
  productSellPrice: number;
  productName?: string;
  onSellOne: (productId: string, variantId: string) => void;
}) {
  const isOutOfStock = variant.stock_count === 0;
  const isLowStock = variant.stock_count > 0 && variant.stock_count <= 5;

  const stockBg = isOutOfStock
    ? "bg-rose-600"
    : isLowStock
      ? "bg-amber-500"
      : "bg-emerald-600";

  const statusDot = STATUS_DOT[variant.availability_status] ?? "bg-gray-400";
  const displayPrice = variant.sell_price ?? productSellPrice;

  return (
    <div className="relative rounded-xl overflow-hidden border border-border bg-secondary">
      {/* Large variant image */}
      <div className="relative w-full aspect-3/4">
        {variant.primary_image_url ? (
          <Image
            src={variant.primary_image_url}
            alt={`${variant.color_name} variant`}
            fill
            objectFit="cover"
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 22vw"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground/30">
            <svg
              className="w-10 h-10"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span className="text-[10px] font-medium">No image</span>
          </div>
        )}

        {/* Stock count overlay */}
        <div
          className={`absolute bottom-0 left-0 right-0 ${stockBg} px-2.5 py-2 flex items-center justify-between`}
        >
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-white leading-none">
              {variant.stock_count}
            </span>
            <span className="text-[10px] font-semibold text-white/80 uppercase tracking-wide">
              {isOutOfStock ? "out" : "pcs"}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span
              className={`w-1.5 h-1.5 rounded-full ${statusDot} ring-1 ring-white/40`}
            />
            <span className="text-[10px] font-semibold text-white/90">
              {variant.availability_status}
            </span>
          </div>
        </div>

        {/* Low stock pulse */}
        {isLowStock && (
          <div className="absolute top-1.5 left-1.5">
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-amber-900 ring-1 ring-white/50">
              <span className="w-1 h-1 rounded-full bg-amber-700 animate-pulse" />
              Low
            </span>
          </div>
        )}
      </div>

      {/* Color name + price + sell button */}
      <div className="px-2 py-1.5 space-y-1.5">
        <div>
          {productName && (
            <p className="text-[10px] font-bold text-primary truncate mb-0.5">
              {productName}
            </p>
          )}
          <p className="text-xs font-semibold text-foreground truncate">
            {variant.color_name}
          </p>
          <div className="flex items-center justify-between gap-1">
            {variant.sku && (
              <span className="text-[10px] text-muted-foreground truncate">
                {variant.sku}
              </span>
            )}
            <span className="text-[10px] font-bold text-foreground ml-auto">
              ₹{displayPrice.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Quick sell button */}
        <button
          onClick={() => onSellOne(productId, variant.variant_id)}
          disabled={isOutOfStock}
          className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 ${
            isOutOfStock
              ? "bg-gray-100 text-gray-400 cursor-not-allowed"
              : "bg-rose-50 text-rose-600 hover:bg-rose-100 active:bg-rose-200 border border-rose-200"
          }`}
        >
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
          </svg>
          {isOutOfStock ? "Out of stock" : "Sold 1"}
        </button>
      </div>
    </div>
  );
}

export function ProductCatalogCard({
  product,
  isExpanded,
  onToggleExpand,
  onNavigate,
  onSellOne,
}: ProductCatalogCardProps): React.ReactElement {
  const isOutOfStock = product.total_stock === 0;
  const isLowStock = product.total_stock > 0 && product.total_stock <= 5;

  const stockColor = isOutOfStock
    ? "text-rose-600"
    : isLowStock
      ? "text-amber-600"
      : "text-emerald-600";

  return (
    <div
      className={`bg-white rounded-2xl border overflow-hidden transition-all duration-200 ${
        isExpanded
          ? "border-primary/40 shadow-lg shadow-primary/5"
          : "border-border"
      }`}
    >
      {/* Row header — always visible */}
      <button
        onClick={onToggleExpand}
        className="w-full flex items-center gap-3 px-3 py-3 text-left hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-inset"
        aria-label={`${product.name} - ${product.variant_count} colors - ${product.total_stock} pieces`}
        aria-expanded={isExpanded}
      >
        {/* Product thumbnail */}
        <div className="w-14 h-14 rounded-xl bg-secondary overflow-hidden shrink-0 border border-border/50">
          {product.primary_image_url ? (
            <Image
              src={product.primary_image_url}
              alt={product.name}
              width={56}
              height={56}
              objectFit="cover"
              sizes="56px"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
              <svg
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Product info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-foreground leading-snug line-clamp-1">
            {product.name}
          </p>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground">
              {product.variant_count} color
              {product.variant_count !== 1 ? "s" : ""}
            </span>
            <span className="text-muted-foreground/40">·</span>
            <span className="text-xs font-semibold text-foreground">
              ₹{product.sell_price.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Stock count + chevron */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="text-right">
            <span className={`text-lg font-black leading-none ${stockColor}`}>
              {product.total_stock}
            </span>
            <p className="text-[10px] text-muted-foreground">
              {isOutOfStock ? "out" : "pcs"}
            </p>
          </div>
          <svg
            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
              isExpanded ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </div>
      </button>

      {/* Expanded: variant image grid */}
      {isExpanded && (
        <div className="border-t border-border">
          {product.variants.length > 0 ? (
            <div className="p-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {product.variants.map((variant) => (
                <VariantImageCard
                  key={variant.variant_id}
                  variant={variant}
                  productId={product.id}
                  productSellPrice={product.sell_price}
                  onSellOne={onSellOne}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No variants added yet
            </p>
          )}

          {/* Navigate to full detail */}
          <button
            onClick={onNavigate}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 border-t border-border text-xs font-semibold text-primary hover:bg-primary/5 transition-colors"
          >
            View full details
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
