/**
 * PriceDisplay Molecule Component
 *
 * Formatted price with currency symbol.
 * Pure component: props in, JSX out, no business logic.
 */

import React from "react";

interface PriceDisplayProps {
  price: number | null;
  currency?: string;
  className?: string;
}

export function PriceDisplay({
  price,
  currency = "₹",
  className = "",
}: PriceDisplayProps): React.ReactElement {
  if (price === null) {
    return (
      <span className={`font-semibold text-gray-500 ${className}`.trim()}>
        —
      </span>
    );
  }

  const formattedPrice = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);

  return (
    <span className={`font-semibold text-gray-900 ${className}`.trim()}>
      {currency}
      {formattedPrice}
    </span>
  );
}
