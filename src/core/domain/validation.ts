/**
 * Validation Module for Clothing Inventory Management System
 *
 * Pure functions for validating domain inputs.
 * Zero dependencies on other layers — can be tested independently.
 */

import { AvailabilityStatus } from "./types";

/**
 * Validation result type
 */
interface ValidationResult {
  valid: boolean;
  error?: string;
}

interface ValidationResultWithErrors {
  valid: boolean;
  errors: string[];
}

/**
 * Validates a category name
 * - Must not be empty or whitespace-only
 * - Trimmed before validation
 */
export function validateCategoryName(name: unknown): ValidationResult {
  if (typeof name !== "string") {
    return { valid: false, error: "Category name must be a string" };
  }

  const trimmedName = name.trim();

  if (trimmedName.length === 0) {
    return { valid: false, error: "Category name cannot be empty" };
  }

  if (trimmedName.length > 100) {
    return {
      valid: false,
      error: "Category name cannot exceed 100 characters",
    };
  }

  return { valid: true };
}

/**
 * Validates product input for creation or update
 * - name: required, non-empty string
 * - description: optional string
 * - purchase_price: required non-negative number for create; optional for update
 * - sell_price: required non-negative number for create; optional for update
 * - category_id: optional string
 */
export function validateProductInput(
  data: unknown,
): ValidationResultWithErrors {
  const errors: string[] = [];

  if (typeof data !== "object" || data === null) {
    return { valid: false, errors: ["Input must be an object"] };
  }

  const input = data as Record<string, unknown>;

  if (
    !input.name ||
    typeof input.name !== "string" ||
    input.name.trim().length === 0
  ) {
    errors.push("name");
  }

  if (input.description !== undefined && input.description !== null) {
    if (typeof input.description !== "string") {
      errors.push("description");
    }
  }

  if (input.purchase_price !== undefined && input.purchase_price !== null) {
    if (typeof input.purchase_price !== "number" || input.purchase_price < 0) {
      errors.push("purchase_price");
    }
  }

  if (input.sell_price !== undefined && input.sell_price !== null) {
    if (typeof input.sell_price !== "number" || input.sell_price < 0) {
      errors.push("sell_price");
    }
  }

  if (input.category_id !== undefined && input.category_id !== null) {
    if (typeof input.category_id !== "string") {
      errors.push("category_id");
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validates an availability status value
 * - Must be one of: "Available", "Sold", "Reserved"
 */
export function validateAvailabilityStatus(status: unknown): ValidationResult {
  const validStatuses: AvailabilityStatus[] = ["Available", "Sold", "Reserved"];

  if (typeof status !== "string") {
    return { valid: false, error: "Status must be a string" };
  }

  if (!validStatuses.includes(status as AvailabilityStatus)) {
    return {
      valid: false,
      error: `Status must be one of: ${validStatuses.join(", ")}`,
    };
  }

  return { valid: true };
}

/**
 * Validates an image MIME type
 * - Accepts: image/jpeg, image/png, image/webp, image/heic, image/heif
 */
export function validateImageMimeType(mimeType: string): boolean {
  const supportedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
  ];
  return supportedMimeTypes.includes(mimeType);
}

/**
 * Validates a price range filter
 * - Both min and max must be non-negative if provided
 * - Min must be <= max if both provided
 */
export function validatePriceRange(
  minPrice?: number,
  maxPrice?: number,
): ValidationResult {
  if (
    minPrice !== undefined &&
    (typeof minPrice !== "number" || minPrice < 0)
  ) {
    return {
      valid: false,
      error: "Minimum price must be a non-negative number",
    };
  }

  if (
    maxPrice !== undefined &&
    (typeof maxPrice !== "number" || maxPrice < 0)
  ) {
    return {
      valid: false,
      error: "Maximum price must be a non-negative number",
    };
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    return {
      valid: false,
      error: "Minimum price cannot be greater than maximum price",
    };
  }

  return { valid: true };
}

/**
 * --- Auth Module Validators (loosely coupled — no inventory domain imports) ---
 */

/**
 * Validates a user role value
 * - Must be one of: "admin", "user"
 */
export function validateUserRole(role: unknown): ValidationResult {
  const validRoles = ["admin", "user"];

  if (typeof role !== "string") {
    return { valid: false, error: "Role must be a string" };
  }

  if (!validRoles.includes(role)) {
    return {
      valid: false,
      error: `Role must be one of: ${validRoles.join(", ")}`,
    };
  }

  return { valid: true };
}

export function validateLoginCredentials(
  data: unknown,
): ValidationResultWithErrors {
  const errors: string[] = [];

  if (typeof data !== "object" || data === null) {
    return { valid: false, errors: ["Input must be an object"] };
  }

  const input = data as Record<string, unknown>;

  if (!input.email || typeof input.email !== "string") {
    errors.push("email");
  } else {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(input.email)) {
      errors.push("email");
    }
  }

  if (!input.password || typeof input.password !== "string") {
    errors.push("password");
  } else if (input.password.length < 6) {
    errors.push("password");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
