/**
 * Badge Atom Component
 *
 * Generic colored badge for displaying status or labels.
 * Pure component: props in, JSX out, no business logic.
 * Semantic HTML.
 */

import React from "react";

type BadgeColor =
  | "blue"
  | "green"
  | "red"
  | "yellow"
  | "gray"
  | "purple"
  | "orange";

interface BadgeProps {
  color?: BadgeColor;
  children: React.ReactNode;
  className?: string;
}

const colorStyles: Record<BadgeColor, string> = {
  blue: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  green: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
  red: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
  yellow: "bg-amber-50 text-amber-700 ring-1 ring-amber-200",
  gray: "bg-secondary text-muted-foreground ring-1 ring-border",
  purple: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
  orange: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
};

export function Badge({
  color = "gray",
  children,
  className = "",
}: BadgeProps): React.ReactElement {
  const colorClass = colorStyles[color];
  const combinedClassName =
    `inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${colorClass} ${className}`.trim();

  return <span className={combinedClassName}>{children}</span>;
}
