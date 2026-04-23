import imageCompression from "browser-image-compression";

/**
 * Image Utilities Infrastructure Layer
 *
 * Client-side image compression before upload to Supabase Storage.
 * Optimized for inventory/catalog images — keeps quality good enough
 * for visual identification while minimizing storage and load times.
 */

interface CompressionOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  useWebWorker?: boolean;
  initialQuality?: number;
}

const DEFAULT_OPTIONS: CompressionOptions = {
  maxSizeMB: 0.3, // 300KB max — plenty for catalog images
  maxWidthOrHeight: 1200, // 1200px max dimension — covers retina mobile
  useWebWorker: true,
  initialQuality: 0.7, // 70% quality — good balance for product photos
};

export async function compressImage(
  file: File,
  options: CompressionOptions = {},
): Promise<File> {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };

  const isHEIC =
    file.name.toLowerCase().endsWith(".heic") ||
    file.name.toLowerCase().endsWith(".heif") ||
    file.type === "image/heic";

  try {
    const compressedFile = await imageCompression(file, mergedOptions);

    let newName = file.name;
    if (isHEIC && !compressedFile.type.includes("heic")) {
      newName = file.name.replace(/\.(heic|heif)$/i, ".jpg");
    }

    return new File([compressedFile], newName, {
      type: compressedFile.type,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error("Image compression failed, using original:", error);
    return file;
  }
}
