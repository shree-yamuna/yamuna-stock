import imageCompression from "browser-image-compression";

/**
 * Image Utilities Infrastructure Layer
 * 
 * Provides methods for handling and processing images,
 * including client-side compression to optimize storage.
 */

interface CompressionOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  useWebWorker?: boolean;
  initialQuality?: number;
}

const DEFAULT_OPTIONS: CompressionOptions = {
  maxSizeMB: 1, // Max file size in MB
  maxWidthOrHeight: 1920, // Max dimensions
  useWebWorker: true,
  initialQuality: 0.8, // 80% quality
};

export async function compressImage(
  file: File,
  options: CompressionOptions = {}
): Promise<File> {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };

  // iPhone HEIC images can be massive. If it's HEIC, we'll convert it to JPEG.
  const isHEIC = file.name.toLowerCase().endsWith(".heic") || file.name.toLowerCase().endsWith(".heif") || file.type === "image/heic";
  
  console.log(`[Compression] Input: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB), Type: ${file.type}`);

  try {
    const compressedFile = await imageCompression(file, mergedOptions);
    
    console.log(`[Compression] Output: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB, Type: ${compressedFile.type}`);

    // If it's a HEIC file, browser-image-compression usually converts it.
    // We'll ensure the extension is appropriate if it was HEIC.
    let newName = file.name;
    if (isHEIC && !compressedFile.type.includes("heic")) {
      newName = file.name.replace(/\.(heic|heif)$/i, ".jpg");
    }

    return new File([compressedFile], newName, {
      type: compressedFile.type,
      lastModified: Date.now(),
    });
  } catch (error) {
    console.error("Image compression failed:", error);
    return file;
  }
}
