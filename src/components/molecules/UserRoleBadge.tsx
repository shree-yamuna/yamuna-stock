/**
 * UserRoleBadge Molecule Component
 *
 * Badge with color-coded user role.
 * Pure component: props in, JSX out, no business logic.
 */

import React from "react";
import { Badge } from "@/components/atoms/Badge";
import type { UserRole } from "@/core/domain/types";

interface UserRoleBadgeProps {
  role: UserRole;
}

const roleColorMap: Record<UserRole, "blue" | "gray"> = {
  admin: "blue",
  user: "gray",
};

const roleLabelMap: Record<UserRole, string> = {
  admin: "Admin",
  user: "User",
};

export function UserRoleBadge({
  role,
}: UserRoleBadgeProps): React.ReactElement {
  const color = roleColorMap[role];
  const label = roleLabelMap[role];

  return <Badge color={color}>{label}</Badge>;
}
