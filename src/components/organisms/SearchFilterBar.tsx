/**
 * SearchFilterBar Organism Component
 *
 * Search input only — status filtering is handled by stat pills in CatalogTemplate.
 * Mobile-first, clean single-line search.
 * Pure component: receives filter values and emits onFilterChange callback.
 */

import React from "react";
import type { ProductFilters } from "@/core/domain/types";

interface SearchFilterBarProps {
  filters: ProductFilters;
  onFilterChange: (filters: ProductFilters) => void;
}

export function SearchFilterBar({
  filters,
  onFilterChange,
}: SearchFilterBarProps): React.ReactElement {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, search: e.target.value || undefined });
  };

  return (
    <div className="relative">
      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
        <svg
          className="h-4 w-4 text-muted-foreground"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>
      <input
        type="text"
        value={filters.search || ""}
        onChange={handleSearchChange}
        placeholder="Search by name..."
        className="w-full pl-10 pr-10 py-2.5 bg-white border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
      />
      {filters.search && (
        <button
          type="button"
          onClick={() => onFilterChange({ ...filters, search: undefined })}
          className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Clear search"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
