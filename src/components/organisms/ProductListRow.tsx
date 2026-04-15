/**
 * ProductListRow Organism Component
 *
 * Professional product row for inventory list view.
 * Mobile-first card layout on mobile, table row on desktop.
 * Pure component: receives ProductListItem as props, emits onClick callback.
 */

import React from "react";
import { Image } from "@/components/atoms/Image";
import { ProductAvailabilityBadge } from "@/components/molecules/ProductAvailabilityBadge";
import type { ProductListItem } from "@/core/domain/types";

interface ProductListRowProps {
  product: ProductListItem;
  onClick?: () => void;
}

export function ProductListRow({
  product,
  onClick,
}: ProductListRowProps): React.ReactElement {
  const isOutOfStock = product.total_stock === 0;
  const isLowStock = product.total_stock > 0 && product.total_stock <= 5;

  return (
    <button
      onClick={onClick}
      className="w-full text-left group hover:bg-primary/2 active:bg-primary/5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30"
    >
      {/* Desktop Row */}
      <div className="hidden md:grid grid-cols-12 gap-4 px-6 py-4 items-center">
        {/* Image */}
        <div className="col-span-1">
          <div className="relative w-11 h-11 bg-secondary rounded-lg overflow-hidden ring-1 ring-border">
            {product.primary_image_url ? (
              <Image
                src={product.primary_image_url}
                alt={product.name}
                fill
                objectFit="cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-muted-foreground/40"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* Name */}
        <div className="col-span-4">
          <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
            {product.name}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {product.variant_count} color
            {product.variant_count !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Sell Price */}
        <div className="col-span-2">
          <span className="text-sm font-semibold text-foreground">
            ₹{product.sell_price.toLocaleString("en-IN")}
          </span>
        </div>

        {/* Stock */}
        <div className="col-span-2">
          <span
            className={`text-sm font-semibold ${
              isOutOfStock
                ? "text-destructive"
                : isLowStock
                  ? "text-amber-600"
                  : "text-foreground"
            }`}
          >
            {product.total_stock}
            <span className="text-xs font-normal text-muted-foreground ml-1">
              pcs
            </span>
          </span>
        </div>

        {/* Status */}
        <div className="col-span-2">
          <ProductAvailabilityBadge status={product.availability_status} />
        </div>

        {/* Action */}
        <div className="col-span-1 flex justify-end">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
            View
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
          </span>
        </div>
      </div>

      {/* Mobile Card */}
      <div className="md:hidden px-4 py-4">
        <div className="flex gap-3 items-start">
          {/* Image */}
          <div className="relative w-16 h-16 bg-secondary rounded-xl overflow-hidden ring-1 ring-border shrink-0">
            {product.primary_image_url ? (
              <Image
                src={product.primary_image_url}
                alt={product.name}
                fill
                objectFit="cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-muted-foreground/40"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground truncate">
              {product.name}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-muted-foreground">
                {product.variant_count} color
                {product.variant_count !== 1 ? "s" : ""}
              </span>
              <span
                className={`text-xs font-medium ${
                  isOutOfStock ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {product.total_stock} pcs
              </span>
              <span className="text-xs font-semibold text-foreground">
                ₹{product.sell_price.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2">
              <ProductAvailabilityBadge status={product.availability_status} />
            </div>
          </div>

          {/* Arrow */}
          <svg
            className="w-4 h-4 text-muted-foreground/40 shrink-0 mt-1"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 5l7 7-7 7"
            />
          </svg>
        </div>
      </div>
    </button>
  );
}
