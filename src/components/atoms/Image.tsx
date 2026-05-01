/**
 * Image Atom Component
 *
 * Wrapper around next/image with alt text enforcement.
 * Uses Next.js image optimization for automatic WebP conversion,
 * responsive sizing, and lazy loading.
 * Pure component: props in, JSX out, no business logic.
 */

import React from "react";
import NextImage from "next/image";

interface ImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  fill?: boolean;
  objectFit?: "contain" | "cover" | "fill" | "scale-down";
  sizes?: string;
  quality?: number;
}

export function Image({
  src,
  alt,
  width,
  height,
  className = "",
  priority = false,
  fill = false,
  objectFit = "cover",
  sizes,
  quality = 75,
}: ImageProps): React.ReactElement {
  if (!alt || alt.trim().length === 0) {
    console.warn(
      `Image component: alt text is required for accessibility. src: ${src}`,
    );
  }

  if (fill) {
    return (
      <NextImage
        src={src}
        alt={alt}
        className={className}
        priority={priority}
        quality={quality}
        loading={priority ? undefined : "lazy"}
        fill
        style={{ objectFit }}
        sizes={
          sizes || "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        }
        placeholder="blur"
        blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI2YzZjRmNiIvPjwvc3ZnPg=="
      />
    );
  }

  return (
    <NextImage
      src={src}
      alt={alt}
      className={className}
      priority={priority}
      quality={quality}
      loading={priority ? undefined : "lazy"}
      width={width || 300}
      height={height || 300}
      sizes={sizes}
      placeholder="blur"
      blurDataURL="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI2YzZjRmNiIvPjwvc3ZnPg=="
    />
  );
}
