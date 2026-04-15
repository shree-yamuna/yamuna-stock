/**
 * ProductCard Organism Component
 *
 * Inventory-first card: large image + stock count as the hero element.
 * Stock number is the biggest, most visible thing on the card.
 * Pure component: receives VariantCatalogItem as props, emits onClick callback.
 */

import React from "react";
import { Image } from "@/components/atoms/Image";
import type { VariantCatalogItem } from "@/core/domain/types";

interface ProductCardProps {
  variant: VariantCatalogItem;
  onClick?: () => void;
}

export function ProductCard({
  variant,
  onClick,
}: ProductCardProps): React.ReactElement {
  const isOutOfStock = variant.stock_count === 0;
  const isLowStock = variant.stock_count > 0 && variant.stock_count <= 5;

  const stockBg = isOutOfStock
    ? "bg-rose-600"
    : isLowStock
      ? "bg-amber-500"
      : "bg-emerald-600";

  const statusDot =
    {
      Available: "bg-emerald-400",
      Sold: "bg-rose-400",
      Reserved: "bg-amber-400",
    }[variant.availability_status] ?? "bg-gray-400";

  return (
    <button
      onClick={onClick}
      className="group w-full text-left bg-white rounded-2xl border border-border overflow-hidden hover:shadow-xl hover:shadow-black/8 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      aria-label={`${variant.product_name} - ${variant.color_name} - ${variant.stock_count} pieces`}
    >
      {/* IMAGE — tall ratio so image dominates */}
      <div className="relative w-full aspect-3/4 bg-secondary overflow-hidden">
        {variant.primary_image_url ? (
          <Image
            src={variant.primary_image_url}
            alt={`${variant.product_name} ${variant.color_name}`}
            fill
            objectFit="cover"
            className="group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground/30">
            <svg
              className="w-12 h-12"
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
            <span className="text-xs font-medium">No image</span>
          </div>
        )}

        {/* STOCK COUNT — bottom overlay, biggest element */}
        <div
          className={`absolute bottom-0 left-0 right-0 ${stockBg} px-3 py-2.5 flex items-center justify-between`}
        >
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-black text-white leading-none">
              {variant.stock_count}
            </span>
            <span className="text-xs font-semibold text-white/80 uppercase tracking-wide">
              {isOutOfStock ? "out" : "pcs"}
            </span>
          </div>
          {/* Status dot */}
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${statusDot} ring-1 ring-white/40`}
            />
            <span className="text-xs font-semibold text-white/90">
              {variant.availability_status}
            </span>
          </div>
        </div>

        {/* Low stock warning pulse */}
        {isLowStock && (
          <div className="absolute top-2 left-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-amber-900 ring-1 ring-white/50">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-pulse" />
              Low
            </span>
          </div>
        )}
      </div>

      {/* INFO — compact, below image */}
      <div className="px-3 pt-2.5 pb-3 space-y-0.5">
        <p className="font-bold text-sm text-foreground leading-snug line-clamp-1 group-hover:text-primary transition-colors">
          {variant.product_name}
        </p>
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs text-muted-foreground truncate">
            {variant.color_name}
            {variant.sku && (
              <span className="ml-1 font-mono opacity-50">#{variant.sku}</span>
            )}
          </span>
          <span className="text-xs font-bold text-foreground shrink-0">
            ₹{variant.sell_price.toLocaleString("en-IN")}
          </span>
        </div>
      </div>
    </button>
  );
}
