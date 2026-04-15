/**
 * ImageUploader Organism Component
 *
 * Professional image upload with drag-drop zone and preview grid.
 * Mobile-first. Validates JPEG/PNG/WebP, max 5MB.
 * Pure component: receives existingImages, emits onUpload and onRemove callbacks.
 */

import React, { useRef, useState } from "react";
import { Image } from "@/components/atoms/Image";
import type { VariantImage } from "@/core/domain/types";

interface ImageUploaderProps {
  existingImages?: VariantImage[];
  onUpload: (file: File) => void;
  onRemove: (imageId: string) => void;
  isLoading?: boolean;
  error?: string;
}

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export function ImageUploader({
  existingImages = [],
  onUpload,
  onRemove,
  isLoading = false,
  error: externalError,
}: ImageUploaderProps): React.ReactElement {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validationError, setValidationError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const error = externalError || validationError;
  const totalImages = existingImages.length;

  const processFile = (file: File) => {
    setValidationError("");
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setValidationError("Only JPEG, PNG, WebP, or HEIC images are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setValidationError("Image must be smaller than 20MB.");
      return;
    }
    onUpload(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
          isDragging
            ? "border-primary bg-primary/5 scale-[1.01]"
            : error
              ? "border-destructive/50 bg-destructive/5"
              : "border-border hover:border-primary/50 hover:bg-secondary/50"
        }`}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          onChange={handleFileSelect}
          disabled={isLoading}
          className="hidden"
          aria-label="Upload product image"
        />

        <div className="flex flex-col items-center gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isDragging ? "bg-primary/10" : "bg-secondary"
            }`}
          >
            <svg
              className={`w-6 h-6 ${isDragging ? "text-primary" : "text-muted-foreground"}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              {isLoading ? "Uploading..." : "Tap to upload or drag & drop"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              JPEG, PNG, WebP, HEIC · Max 20MB
            </p>
          </div>
        </div>
      </div>

      {/* Validation Error */}
      {error && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive">
          <svg
            className="w-4 h-4 shrink-0"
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
        </div>
      )}

      {/* Image Preview Grid */}
      {totalImages > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
            {totalImages} image{totalImages !== 1 ? "s" : ""} selected
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {existingImages.map((image, idx) => (
              <div
                key={image.id}
                className="relative group aspect-square rounded-xl overflow-hidden bg-secondary ring-1 ring-border"
              >
                <Image
                  src={image.url}
                  alt={`Product image ${idx + 1}`}
                  fill
                  objectFit="cover"
                />
                {/* Primary badge */}
                {idx === 0 && (
                  <div className="absolute bottom-1 left-1">
                    <span className="text-[10px] font-bold bg-primary text-white px-1.5 py-0.5 rounded-md">
                      Main
                    </span>
                  </div>
                )}
                {/* Remove overlay */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(image.id);
                  }}
                  disabled={isLoading}
                  className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                  aria-label="Remove image"
                >
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-lg">
                    <svg
                      className="w-4 h-4 text-destructive"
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
              </div>
            ))}

            {/* Add more button */}
            <button
              type="button"
              onClick={() => !isLoading && fileInputRef.current?.click()}
              disabled={isLoading}
              className="aspect-square rounded-xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-secondary/50 flex flex-col items-center justify-center gap-1 transition-all disabled:opacity-50"
            >
              <svg
                className="w-5 h-5 text-muted-foreground"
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
              <span className="text-xs text-muted-foreground">Add</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
