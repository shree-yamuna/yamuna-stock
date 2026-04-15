/**
 * ProductAvailabilityBadge Molecule Component
 *
 * Badge with color-coded product availability status.
 * Pure component: props in, JSX out, no business logic.
 */

import React from "react";
import { Badge } from "@/components/atoms/Badge";
import type { AvailabilityStatus } from "@/core/domain/types";

interface ProductAvailabilityBadgeProps {
  status: AvailabilityStatus;
}

const statusColorMap: Record<AvailabilityStatus, "green" | "red" | "yellow"> = {
  Available: "green",
  Sold: "red",
  Reserved: "yellow",
};

const statusLabelMap: Record<AvailabilityStatus, string> = {
  Available: "Available",
  Sold: "Sold Out",
  Reserved: "Reserved",
};

const statusDotMap: Record<AvailabilityStatus, string> = {
  Available: "bg-emerald-500",
  Sold: "bg-rose-500",
  Reserved: "bg-amber-500",
};

export function ProductAvailabilityBadge({
  status,
}: ProductAvailabilityBadgeProps): React.ReactElement {
  const color = statusColorMap[status];
  const label = statusLabelMap[status];
  const dot = statusDotMap[status];

  return (
    <Badge color={color}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {label}
    </Badge>
  );
}
