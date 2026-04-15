/**
 * CatalogTemplate Component
 *
 * Shows each product variant as its own card — image + stock per color.
 * Mobile: 2-column grid. Tablet: 3 columns. Desktop: 4-5 columns.
 * Pure component: receives data and callbacks, no data fetching.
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

interface StatPillProps {
  label: string;
  value: number;
  dotColor: string;
  active?: boolean;
  onClick: () => void;
}

function StatPill({ label, value, dotColor, active, onClick }: StatPillProps) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all ${
        active
          ? "bg-primary text-white border-primary shadow-sm"
          : "bg-white text-foreground border-border hover:border-primary/40"
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${active ? "bg-white" : dotColor}`}
      />
      <span>{label}</span>
      <span
        className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${active ? "bg-white/20 text-white" : "bg-secondary text-muted-foreground"}`}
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

  const handleStatusFilter = (status: AvailabilityStatus | undefined) => {
    onFilterChange({ ...filters, status });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="Yamuna"
                className="h-9 w-auto object-contain"
              />
            </div>

            {isAdmin && (
              <Button
                onClick={onCreateClick}
                variant="primary"
                size="sm"
                disabled={isLoading}
              >
                <svg
                  className="w-4 h-4 mr-1"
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
                <span className="hidden sm:inline">Add Product</span>
                <span className="sm:hidden">Add</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Stat Pills — quick status filter */}
        <div className="flex flex-wrap gap-2">
          <StatPill
            label="All"
            value={total}
            dotColor="bg-primary"
            active={!filters.status}
            onClick={() => handleStatusFilter(undefined)}
          />
          <StatPill
            label="Available"
            value={available}
            dotColor="bg-emerald-500"
            active={filters.status === "Available"}
            onClick={() => handleStatusFilter("Available")}
          />
          <StatPill
            label="Sold"
            value={sold}
            dotColor="bg-rose-500"
            active={filters.status === "Sold"}
            onClick={() => handleStatusFilter("Sold")}
          />
          <StatPill
            label="Reserved"
            value={reserved}
            dotColor="bg-amber-500"
            active={filters.status === "Reserved"}
            onClick={() => handleStatusFilter("Reserved")}
          />
        </div>

        {/* Search */}
        <SearchFilterBar filters={filters} onFilterChange={onFilterChange} />

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-20 gap-3">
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
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-secondary rounded-3xl flex items-center justify-center mb-4">
              <svg
                className="w-10 h-10 text-muted-foreground/40"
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
            <p className="text-lg font-semibold text-foreground">
              {hasFilters ? "No variants found" : "No products yet"}
            </p>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              {hasFilters
                ? "Try a different search or filter"
                : "Add your first saree to get started"}
            </p>
            {hasFilters && (
              <button
                onClick={() => onFilterChange({})}
                className="mt-4 text-sm font-semibold text-primary hover:underline"
              >
                Clear filters
              </button>
            )}
            {!hasFilters && isAdmin && (
              <Button
                onClick={onCreateClick}
                variant="primary"
                size="sm"
                className="mt-5"
              >
                + Add Product
              </Button>
            )}
          </div>
        )}

        {/* Variant Grid */}
        {!isLoading && variants.length > 0 && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {variants.map((variant) => (
                <ProductCard
                  key={variant.variant_id}
                  variant={variant}
                  onClick={() => onVariantClick(variant.product_id)}
                />
              ))}
            </div>
            <p className="text-xs text-center text-muted-foreground pb-4">
              {variants.length} variant{variants.length !== 1 ? "s" : ""}
              {hasFilters && " matching filters"}
            </p>
          </>
        )}
      </main>
    </div>
  );
}
