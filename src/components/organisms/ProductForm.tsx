/**
 * ProductForm Organism Component
 *
 * Create/edit form for product-level fields: name, description, purchase_price, sell_price.
 * SKU, stock count, and availability status are managed per-variant in VariantManager.
 * Form id="product-form" so an external submit button works.
 * Pure component: receives optional initialProduct, emits onSubmit callback.
 */

import React, { useState, useId } from "react";
import type {
  ProductDetail,
  CreateProductInput,
  UpdateProductInput,
} from "@/core/domain/types";

interface ProductFormProps {
  initialProduct?: ProductDetail;
  onSubmit: (data: CreateProductInput | UpdateProductInput) => Promise<void>;
  isLoading?: boolean;
}

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, required, error, hint, children }: FieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-foreground">
          {label}
          {required && <span className="text-destructive ml-0.5">*</span>}
        </label>
        {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error && (
        <p className="text-xs text-destructive flex items-center gap-1">
          <svg
            className="w-3.5 h-3.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
            />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

const inputClass = (hasError?: boolean) =>
  `w-full px-3.5 py-2.5 rounded-xl border text-sm text-foreground bg-white placeholder:text-muted-foreground focus:outline-none focus:ring-2 transition-all ${
    hasError
      ? "border-destructive/50 focus:ring-destructive/20 focus:border-destructive"
      : "border-border focus:ring-primary/20 focus:border-primary hover:border-primary/40"
  }`;

export function ProductForm({
  initialProduct,
  onSubmit,
  isLoading = false,
}: ProductFormProps): React.ReactElement {
  const descId = useId();
  const [formData, setFormData] = useState({
    name: initialProduct?.name ?? "",
    description: initialProduct?.description ?? "",
    purchase_price: initialProduct?.purchase_price?.toString() ?? "",
    sell_price: initialProduct?.sell_price?.toString() ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const updated = { ...prev };
        delete updated[field];
        return updated;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = "Product name is required";
    }

    const purchasePrice = parseFloat(formData.purchase_price);
    if (
      formData.purchase_price !== "" &&
      (isNaN(purchasePrice) || purchasePrice < 0)
    ) {
      newErrors.purchase_price = "Must be a non-negative number";
    }

    const sellPrice = parseFloat(formData.sell_price);
    if (formData.sell_price !== "" && (isNaN(sellPrice) || sellPrice < 0)) {
      newErrors.sell_price = "Must be a non-negative number";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    await onSubmit({
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      purchase_price:
        formData.purchase_price !== ""
          ? parseFloat(formData.purchase_price)
          : undefined,
      sell_price:
        formData.sell_price !== ""
          ? parseFloat(formData.sell_price)
          : undefined,
    });
  };

  return (
    <form id="product-form" onSubmit={handleSubmit} className="space-y-5">
      {/* Name */}
      <Field label="Product Name" required error={errors.name}>
        <input
          type="text"
          value={formData.name}
          onChange={(e) => set("name", e.target.value)}
          placeholder="e.g. Banarasi Silk Saree"
          disabled={isLoading}
          className={inputClass(!!errors.name)}
        />
      </Field>

      {/* Prices — stack on 320px, side by side on sm+ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field
          label="Purchase Price ₹"
          hint="Optional"
          error={errors.purchase_price}
        >
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.purchase_price}
            onChange={(e) => set("purchase_price", e.target.value)}
            placeholder="0"
            disabled={isLoading}
            className={inputClass(!!errors.purchase_price)}
          />
        </Field>

        <Field label="Sell Price ₹" hint="Optional" error={errors.sell_price}>
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.sell_price}
            onChange={(e) => set("sell_price", e.target.value)}
            placeholder="0"
            disabled={isLoading}
            className={inputClass(!!errors.sell_price)}
          />
        </Field>
      </div>

      {/* Description */}
      <Field label="Description" hint="Optional">
        <textarea
          id={descId}
          value={formData.description}
          onChange={(e) => set("description", e.target.value)}
          placeholder="Add details about fabric, design, occasion..."
          rows={3}
          disabled={isLoading}
          className={`${inputClass()} resize-none`}
        />
      </Field>
    </form>
  );
}
