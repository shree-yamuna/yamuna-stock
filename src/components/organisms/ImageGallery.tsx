/**
 * ImageGallery Organism Component
 *
 * Scrollable/navigable image gallery for product detail view.
 * Pure component: receives ProductImage[] as props.
 * Keyboard-accessible navigation controls.
 */

import React, { useState } from "react";
import { Image } from "@/components/atoms/Image";
import { Button } from "@/components/atoms/Button";
import type { VariantImage } from "@/core/domain/types";

interface ImageGalleryProps {
  images: VariantImage[];
}

export function ImageGallery({
  images,
}: ImageGalleryProps): React.ReactElement {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
        No images available
      </div>
    );
  }

  const currentImage = images[currentIndex];

  const handlePrevious = () => {
    setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      handlePrevious();
    } else if (e.key === "ArrowRight") {
      handleNext();
    }
  };

  return (
    <div
      className="space-y-4"
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Product image gallery"
    >
      {/* Main Image */}
      <div className="relative w-full h-96 bg-gray-100 rounded-lg overflow-hidden">
        <Image
          src={currentImage.url}
          alt={`Product image ${currentIndex + 1}`}
          fill
          objectFit="cover"
          className="w-full h-full"
        />

        {/* Navigation Buttons */}
        {images.length > 1 && (
          <>
            <Button
              onClick={handlePrevious}
              variant="secondary"
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10"
              aria-label="Previous image"
            >
              ←
            </Button>
            <Button
              onClick={handleNext}
              variant="secondary"
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10"
              aria-label="Next image"
            >
              →
            </Button>
          </>
        )}

        {/* Image Counter */}
        {images.length > 1 && (
          <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded text-sm">
            {currentIndex + 1} / {images.length}
          </div>
        )}
      </div>

      {/* Thumbnail Strip */}
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setCurrentIndex(index)}
              className={`shrink-0 w-16 h-16 rounded border-2 overflow-hidden transition-colors ${
                index === currentIndex
                  ? "border-blue-500"
                  : "border-gray-300 hover:border-gray-400"
              }`}
              aria-label={`View image ${index + 1}`}
              aria-current={index === currentIndex}
            >
              <div className="relative w-full h-full">
                <Image
                  src={image.url}
                  alt={`Thumbnail ${index + 1}`}
                  fill
                  objectFit="cover"
                  className="w-full h-full"
                />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
