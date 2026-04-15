/**
 * CatalogTemplate Component
 *
 * Variant-per-card inventory grid.
 * 320px+: 2 columns, horizontal-scroll stat pills.
 * iPhone safe-area aware.
 * Pure component: no data fetching.
 */

import React from "react";
import { SearchFilterBar } from "@/components/organisms/SearchFilterBar";
import { ProductCard } from "@/components/organisms/ProductCard";
import { Button } from "@/components/atoms/Button";
import type {
  VariantCatalogItem,
  ProductFilters,
  AvailabilityStatus,
} from "@/core/domain/types";

interface CatalogTemplateProps {
  variants: VariantCatalogItem[];
  filters: ProductFilters;
  isAdmin: boolean;
  isLoading?: boolean;
  onFilterChange: (filters: ProductFilters) => void;
  onVariantClick: (productId: string) => void;
  onCreateClick?: () => void;
}

function StatPill({
  label,
  value,
  dotColor,
  active,
  onClick,
}: {
  label: string;
  value: number;
  dotColor: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
        active
          ? "bg-primary text-white border-primary shadow-sm"
          : "bg-white text-foreground border-border"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${active ? "bg-white" : dotColor}`}
      />
      {label}
      <span
        className={`text-xs font-bold px-1 py-0.5 rounded ${active ? "bg-white/20 text-white" : "bg-secondary text-muted-foreground"}`}
      >
        {value}
      </span>
    </button>
  );
}

export function CatalogTemplate({
  variants,
  filters,
  isAdmin,
  isLoading = false,
  onFilterChange,
  onVariantClick,
  onCreateClick,
}: CatalogTemplateProps): React.ReactElement {
  const total = variants.length;
  const available = variants.filter(
    (v) => v.availability_status === "Available",
  ).length;
  const sold = variants.filter((v) => v.availability_status === "Sold").length;
  const reserved = variants.filter(
    (v) => v.availability_status === "Reserved",
  ).length;
  const hasFilters = !!(filters.search || filters.status);

  const setStatus = (status: AvailabilityStatus | undefined) =>
    onFilterChange({ ...filters, status });

  return (
    <div className="py-4 space-y-4">
      {/* Stat pills row — horizontal scroll on 320px, no wrap */}
      <div className="flex items-center gap-2 overflow-x-auto px-3 sm:px-6 pb-0.5 scrollbar-none">
        <StatPill
          label="All"
          value={total}
          dotColor="bg-primary"
          active={!filters.status}
          onClick={() => setStatus(undefined)}
        />
        <StatPill
          label="Available"
          value={available}
          dotColor="bg-emerald-500"
          active={filters.status === "Available"}
          onClick={() => setStatus("Available")}
        />
        <StatPill
          label="Sold"
          value={sold}
          dotColor="bg-rose-500"
          active={filters.status === "Sold"}
          onClick={() => setStatus("Sold")}
        />
        <StatPill
          label="Reserved"
          value={reserved}
          dotColor="bg-amber-500"
          active={filters.status === "Reserved"}
          onClick={() => setStatus("Reserved")}
        />

        {isAdmin && (
          <div className="shrink-0 ml-auto pl-2">
            <Button
              onClick={onCreateClick}
              variant="primary"
              size="sm"
              disabled={isLoading}
            >
              <svg
                className="w-3.5 h-3.5 mr-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add
            </Button>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="px-3 sm:px-6">
        <SearchFilterBar filters={filters} onFilterChange={onFilterChange} />
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-16 gap-3">
          <svg
            className="w-5 h-5 animate-spin text-primary"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
          <span className="text-sm text-muted-foreground">Loading...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && variants.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-16 h-16 bg-secondary rounded-2xl flex items-center justify-center mb-3">
            <svg
              className="w-8 h-8 text-muted-foreground/40"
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
          <p className="text-base font-semibold text-foreground">
            {hasFilters ? "No variants found" : "No products yet"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {hasFilters ? "Try a different filter" : "Add your first saree"}
          </p>
          {hasFilters && (
            <button
              onClick={() => onFilterChange({})}
              className="mt-3 text-sm font-semibold text-primary"
            >
              Clear filters
            </button>
          )}
          {!hasFilters && isAdmin && (
            <Button
              onClick={onCreateClick}
              variant="primary"
              size="sm"
              className="mt-4"
            >
              + Add Product
            </Button>
          )}
        </div>
      )}

      {/* Grid — 2 cols on 320px, 3 on sm, 4 on lg, 5 on xl */}
      {!isLoading && variants.length > 0 && (
        <div className="px-3 sm:px-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 sm:gap-4">
            {variants.map((variant) => (
              <ProductCard
                key={variant.variant_id}
                variant={variant}
                onClick={() => onVariantClick(variant.product_id)}
              />
            ))}
          </div>
          <p className="text-xs text-center text-muted-foreground mt-4 pb-2">
            {variants.length} item{variants.length !== 1 ? "s" : ""}
            {hasFilters && " · filtered"}
          </p>
        </div>
      )}
    </div>
  );
}
