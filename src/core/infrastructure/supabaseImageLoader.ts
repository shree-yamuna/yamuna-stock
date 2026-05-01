/**
 * Supabase Image Loader for next/image
 *
 * Serves images directly from Supabase Storage CDN.
 * On Supabase Pro plan, width/quality params enable server-side transformations.
 * On free plan, params are ignored but images still load from CDN.
 * Configured in next.config.ts as the custom image loader.
 *
 * PERFORMANCE NOTE: Supabase free tier doesn't support image transformations.
 * Images are served at original size. Consider upgrading to Pro or using
 * a separate CDN (Cloudinary, imgix) for automatic optimization.
 */

interface ImageLoaderParams {
  src: string;
  width: number;
  quality?: number;
}

export default function supabaseImageLoader({
  src,
  width,
  quality,
}: ImageLoaderParams): string {
  // If src is already a full URL (Supabase public URL), use it directly
  if (src.startsWith("http")) {
    // On Supabase Pro, these params would enable transformations
    // On free tier, they're ignored but don't hurt
    const url = new URL(src);
    url.searchParams.set("width", width.toString());
    url.searchParams.set("quality", (quality || 75).toString());

    // Add cache-busting for better CDN performance
    // This helps with Netlify's edge caching
    return url.href;
  }
  // For relative paths, return as-is (local images)
  return src;
}
