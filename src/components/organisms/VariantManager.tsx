/**
 * VariantManager Organism Component
 *
 * Manages product color variants inline on the product detail page.
 * Each variant card shows: color_name, sku, stock_count, availability_status, sell_price override, images.
 * Admin can add/edit/delete variants and upload images per variant.
 * Pure component: receives variants and callbacks, no data fetching.
 *
 * PERFORMANCE OPTIMIZATION: Implements optimistic UI for image uploads.
 * Images show IMMEDIATELY from local file while uploading in background.
 */

"use client";

import React, { useRef, useState } from "react";
import { Image } from "@/components/atoms/Image";
import type {
  ProductVariantDetail,
  AvailabilityStatus,
} from "@/core/domain/types";

interface VariantManagerProps {
  productId: string;
  variants: ProductVariantDetail[];
  isAdmin: boolean;
  onAdd: (
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number,
  ) => Promise<void>;
  onUpdate: (
    variantId: string,
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number | null,
  ) => Promise<void>;
  onDelete: (variantId: string) => Promise<void>;
  onImageUpload: (variantId: string, file: File) => Promise<void>;
  onImageDelete: (variantId: string, imageId: string) => Promise<void>;
  isLoading?: boolean;
}

const STATUS_OPTIONS: {
  value: AvailabilityStatus;
  label: string;
  activeClass: string;
}[] = [
  {
    value: "Available",
    label: "Available",
    activeClass: "bg-emerald-500 text-white border-emerald-500",
  },
  {
    value: "Sold",
    label: "Sold",
    activeClass: "bg-rose-500 text-white border-rose-500",
  },
  {
    value: "Reserved",
    label: "Reserved",
    activeClass: "bg-amber-500 text-white border-amber-500",
  },
];

function VariantCard({
  variant,
  isAdmin,
  onUpdate,
  onDelete,
  onImageUpload,
  onImageDelete,
  isLoading,
}: {
  variant: ProductVariantDetail;
  isAdmin: boolean;
  onUpdate: (
    colorName: string,
    stockCount: number,
    sku?: string,
    availabilityStatus?: AvailabilityStatus,
    sellPrice?: number | null,
  ) => Promise<void>;
  onDelete: () => Promise<void>;
  onImageUpload: (file: File) => Promise<void>;
  onImageDelete: (imageId: string) => Promise<void>;
  isLoading?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [colorName, setColorName] = useState(variant.color_name);
  const [sku, setSku] = useState(variant.sku ?? "");
  const [stockCount, setStockCount] = useState(variant.stock_count.toString());
  const [availabilityStatus, setAvailabilityStatus] =
    useState<AvailabilityStatus>(variant.availability_status);
  const [sellPriceInput, setSellPriceInput] = useState(
    variant.sell_price !== null ? variant.sell_price.toString() : "",
  );
  const [saving, setSaving] = useState(false);

  // OPTIMISTIC UI: Track images being uploaded with local preview
  const [uploadingImages, setUploadingImages] = useState<
    Array<{
      id: string;
      localUrl: string;
      file: File;
    }>
  >([]);

  const isLow = variant.stock_count > 0 && variant.stock_count <= 5;
  const isOut = variant.stock_count === 0;

  const handleSave = async () => {
    setSaving(true);
    const parsedSellPrice =
      sellPriceInput.trim() !== "" ? parseFloat(sellPriceInput) : null;
    await onUpdate(
      colorName,
      parseInt(stockCount) || 0,
      sku.trim() || undefined,
      availabilityStatus,
      parsedSellPrice,
    );
    setSaving(false);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setColorName(variant.color_name);
    setSku(variant.sku ?? "");
    setStockCount(variant.stock_count.toString());
    setAvailabilityStatus(variant.availability_status);
    setSellPriceInput(
      variant.sell_price !== null ? variant.sell_price.toString() : "",
    );
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size before compression to avoid browser memory issues with massive files
    const MAX_SIZE = 20 * 1024 * 1024; // 20MB
    if (file.size > MAX_SIZE) {
      alert("Image is too large. Please select an image smaller than 20MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // OPTIMISTIC UI: Show image IMMEDIATELY from local file
    const localUrl = URL.createObjectURL(file);
    const tempId = `temp-${Date.now()}`;

    setUploadingImages((prev) => [...prev, { id: tempId, localUrl, file }]);

    // Upload in background (compression + upload happens here)
    try {
      await onImageUpload(file);
      // Remove from uploading state after successful upload
      setUploadingImages((prev) => prev.filter((img) => img.id !== tempId));
      // Clean up object URL to prevent memory leaks
      URL.revokeObjectURL(localUrl);
    } catch (error) {
      // On error, remove the optimistic image
      setUploadingImages((prev) => prev.filter((img) => img.id !== tempId));
      URL.revokeObjectURL(localUrl);
      alert("Failed to upload image. Please try again.");
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const statusStyle = {
    Available: "bg-emerald-100 text-emerald-700",
    Sold: "bg-rose-100 text-rose-700",
    Reserved: "bg-amber-100 text-amber-700",
  }[variant.availability_status];

  return (
    <div className="bg-white rounded-2xl border border-border overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          {isEditing ? (
            <input
              type="text"
              value={colorName}
              onChange={(e) => setColorName(e.target.value)}
              className="text-sm font-semibold text-foreground bg-secondary rounded-lg px-2 py-1 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 w-36"
              autoFocus
            />
          ) : (
            <span className="text-sm font-bold text-foreground">
              {variant.color_name}
            </span>
          )}

          <div className="flex items-center gap-2">
            {!isEditing && (
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusStyle}`}
              >
                {variant.availability_status}
              </span>
            )}
            {!isEditing && (
              <span
                className={`text-xs font-bold px-2 py-1 rounded-lg ${
                  isOut
                    ? "bg-rose-100 text-rose-700"
                    : isLow
                      ? "bg-amber-100 text-amber-700"
                      : "bg-emerald-100 text-emerald-700"
                }`}
              >
                {variant.stock_count} pcs
              </span>
            )}

            {isAdmin && (
              <div className="flex items-center gap-1">
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      className="text-xs font-semibold text-white bg-primary px-2.5 py-1 rounded-lg hover:bg-primary/90 disabled:opacity-50 transition-colors"
                    >
                      {saving ? "..." : "Save"}
                    </button>
                    <button
                      onClick={handleCancel}
                      className="text-xs font-semibold text-muted-foreground px-2 py-1 rounded-lg hover:bg-secondary transition-colors"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="w-7 h-7 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                      title="Edit variant"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={onDelete}
                      disabled={isLoading}
                      className="w-7 h-7 rounded-lg hover:bg-rose-50 flex items-center justify-center text-muted-foreground hover:text-rose-600 transition-colors"
                      title="Delete variant"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Edit fields */}
        {isEditing && (
          <div className="space-y-3">
            {/* SKU */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="e.g. BNR-RED-001"
                className="flex-1 px-3 py-1.5 rounded-lg border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>

            {/* Stock count */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                Stock
              </label>
              <div className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() =>
                    setStockCount(
                      String(Math.max(0, parseInt(stockCount || "0") - 1)),
                    )
                  }
                  className="w-7 h-7 rounded-lg border border-border bg-secondary flex items-center justify-center text-foreground hover:bg-border transition-colors"
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M20 12H4"
                    />
                  </svg>
                </button>
                <input
                  type="number"
                  min="0"
                  value={stockCount}
                  onChange={(e) => setStockCount(e.target.value)}
                  className="w-16 text-center text-sm font-bold border border-border rounded-lg px-1 py-1 focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <button
                  type="button"
                  onClick={() =>
                    setStockCount(String(parseInt(stockCount || "0") + 1))
                  }
                  className="w-7 h-7 rounded-lg border border-border bg-secondary flex items-center justify-center text-foreground hover:bg-border transition-colors"
                >
                  <svg
                    className="w-3 h-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Availability status */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                Status
              </label>
              <div className="flex gap-1.5 flex-1">
                {STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAvailabilityStatus(opt.value)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                      availabilityStatus === opt.value
                        ? opt.activeClass
                        : "border-border text-muted-foreground hover:border-primary/30"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sell price override */}
            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                Price ₹
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={sellPriceInput}
                onChange={(e) => setSellPriceInput(e.target.value)}
                placeholder="Uses product price"
                className="flex-1 px-3 py-1.5 rounded-lg border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
        )}

        {/* View mode: show sku and sell_price if set */}
        {!isEditing && (
          <div className="flex items-center gap-3 flex-wrap">
            {variant.sku && (
              <span className="text-xs font-mono text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                {variant.sku}
              </span>
            )}
            {variant.sell_price !== null ? (
              <span className="text-xs font-semibold text-foreground">
                ₹{variant.sell_price}
              </span>
            ) : (
              <span className="text-xs text-muted-foreground italic">
                Uses product price
              </span>
            )}
          </div>
        )}
      </div>

      {/* Images */}
      <div className="p-3">
        <div className="flex gap-2 flex-wrap">
          {/* Show uploaded images from server */}
          {variant.images.map((img, idx) => (
            <div
              key={img.id}
              className="relative group w-16 h-16 rounded-xl overflow-hidden bg-secondary ring-1 ring-border shrink-0"
            >
              <Image
                src={img.url}
                alt={`${variant.color_name} ${idx + 1}`}
                fill
                objectFit="cover"
              />
              {isAdmin && (
                <button
                  onClick={() => onImageDelete(img.id)}
                  className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                >
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center shadow">
                    <svg
                      className="w-3 h-3 text-destructive"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </div>
                </button>
              )}
            </div>
          ))}

          {/* OPTIMISTIC UI: Show uploading images with spinner overlay */}
          {uploadingImages.map((img) => (
            <div
              key={img.id}
              className="relative w-16 h-16 rounded-xl overflow-hidden bg-secondary ring-2 ring-primary shrink-0"
            >
              <img
                src={img.localUrl}
                alt="Uploading..."
                className="w-full h-full object-cover"
              />
              {/* Uploading overlay with spinner */}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            </div>
          ))}

          {isAdmin && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                onChange={handleImageSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="w-16 h-16 rounded-xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-secondary/50 flex flex-col items-center justify-center gap-0.5 transition-all shrink-0 disabled:opacity-50"
              >
                <svg
                  className="w-4 h-4 text-muted-foreground"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                <span className="text-[10px] text-muted-foreground">Photo</span>
              </button>
            </>
          )}

          {variant.images.length === 0 &&
            uploadingImages.length === 0 &&
            !isAdmin && (
              <p className="text-xs text-muted-foreground py-2">
                No images yet
              </p>
            )}
        </div>
      </div>
    </div>
  );
}

export function VariantManager({
  productId,
  variants,
  isAdmin,
  onAdd,
  onUpdate,
  onDelete,
  onImageUpload,
  onImageDelete,
  isLoading,
}: VariantManagerProps): React.ReactElement {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newColor, setNewColor] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newStock, setNewStock] = useState("0");
  const [newStatus, setNewStatus] = useState<AvailabilityStatus>("Available");
  const [newSellPrice, setNewSellPrice] = useState("");
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    if (!newColor.trim()) return;
    setAdding(true);
    const parsedSellPrice =
      newSellPrice.trim() !== "" ? parseFloat(newSellPrice) : undefined;
    await onAdd(
      newColor.trim(),
      parseInt(newStock) || 0,
      newSku.trim() || undefined,
      newStatus,
      parsedSellPrice,
    );
    setNewColor("");
    setNewSku("");
    setNewStock("0");
    setNewStatus("Available");
    setNewSellPrice("");
    setShowAddForm(false);
    setAdding(false);
  };

  const handleCancelAdd = () => {
    setShowAddForm(false);
    setNewColor("");
    setNewSku("");
    setNewStock("0");
    setNewStatus("Available");
    setNewSellPrice("");
  };

  // productId is used by the parent page to wire callbacks — kept in props for context
  void productId;

  return (
    <div className="space-y-3">
      {variants.map((variant) => (
        <VariantCard
          key={variant.id}
          variant={variant}
          isAdmin={isAdmin}
          onUpdate={(
            colorName,
            stockCount,
            sku,
            availabilityStatus,
            sellPrice,
          ) =>
            onUpdate(
              variant.id,
              colorName,
              stockCount,
              sku,
              availabilityStatus,
              sellPrice,
            )
          }
          onDelete={() => onDelete(variant.id)}
          onImageUpload={(file) => onImageUpload(variant.id, file)}
          onImageDelete={(imageId) => onImageDelete(variant.id, imageId)}
          isLoading={isLoading}
        />
      ))}

      {variants.length === 0 && (
        <div className="text-center py-8 bg-secondary/50 rounded-2xl border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No color variants yet</p>
          {isAdmin && (
            <p className="text-xs text-muted-foreground mt-1">
              Add variants below
            </p>
          )}
        </div>
      )}

      {isAdmin &&
        (showAddForm ? (
          <div className="bg-white rounded-2xl border border-primary/30 p-4 space-y-3">
            <p className="text-sm font-bold text-foreground">
              New Color Variant
            </p>

            <div className="space-y-2">
              {/* Color name */}
              <input
                type="text"
                value={newColor}
                onChange={(e) => setNewColor(e.target.value)}
                placeholder="Color name (e.g. Red, Navy Blue)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                autoFocus
              />

              {/* SKU */}
              <input
                type="text"
                value={newSku}
                onChange={(e) => setNewSku(e.target.value)}
                placeholder="SKU (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
              />

              {/* Stock count */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                  Stock
                </label>
                <div className="flex items-center gap-2 flex-1">
                  <button
                    type="button"
                    onClick={() =>
                      setNewStock(
                        String(Math.max(0, parseInt(newStock || "0") - 1)),
                      )
                    }
                    className="w-8 h-8 rounded-lg border border-border bg-secondary flex items-center justify-center hover:bg-border transition-colors"
                  >
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M20 12H4"
                      />
                    </svg>
                  </button>
                  <input
                    type="number"
                    min="0"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="flex-1 text-center text-sm font-bold border border-border rounded-xl px-2 py-2 focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setNewStock(String(parseInt(newStock || "0") + 1))
                    }
                    className="w-8 h-8 rounded-lg border border-border bg-secondary flex items-center justify-center hover:bg-border transition-colors"
                  >
                    <svg
                      className="w-3 h-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                  Status
                </label>
                <div className="flex gap-1.5 flex-1">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setNewStatus(opt.value)}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                        newStatus === opt.value
                          ? opt.activeClass
                          : "border-border text-muted-foreground hover:border-primary/30"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sell price override */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-muted-foreground w-20 shrink-0">
                  Price ₹
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newSellPrice}
                  onChange={(e) => setNewSellPrice(e.target.value)}
                  placeholder="Uses product price"
                  className="flex-1 px-3 py-1.5 rounded-lg border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleAdd}
                disabled={adding || !newColor.trim()}
                className="flex-1 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {adding ? "Adding..." : "Add Variant"}
              </button>
              <button
                onClick={handleCancelAdd}
                className="px-4 py-2.5 border border-border text-sm font-semibold text-muted-foreground rounded-xl hover:bg-secondary transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowAddForm(true)}
            className="w-full py-3 border-2 border-dashed border-border rounded-2xl text-sm font-semibold text-muted-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2"
          >
            <svg
              className="w-4 h-4"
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
            Add Color Variant
          </button>
        ))}
    </div>
  );
}
