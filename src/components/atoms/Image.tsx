/**
 * Image Atom Component
 *
 * Wrapper around next/image with alt text enforcement.
 * Pure component: props in, JSX out, no business logic.
 * Enforces accessibility best practices.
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
}: ImageProps): React.ReactElement {
  // Enforce alt text is not empty
  if (!alt || alt.trim().length === 0) {
    console.warn(
      `Image component: alt text is required for accessibility. src: ${src}`,
    );
  }

  const imageProps: any = {
    src,
    alt,
    className,
    priority,
    unoptimized: true, // Bypass Next.js image optimization for debugging
  };


  if (fill) {
    imageProps.fill = true;
    imageProps.style = { objectFit };
  } else {
    imageProps.width = width || 300;
    imageProps.height = height || 300;
  }

  return <NextImage {...imageProps} />;
}
