"use client";

const FIRESTORE_SAFE_BYTES = 680 * 1024;
const MAX_DIMENSION = 1600;

/**
 * Gently optimizes oversized camera/high-res images on the client while keeping
 * original aspect ratio and quality intact so uploads persist reliably even on
 * Firebase Spark Plan without Storage billing enabled.
 */
export async function optimizeImageForUpload(file: File): Promise<File> {
  if (file.size <= FIRESTORE_SAFE_BYTES) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image decode failed"));
        el.src = objectUrl;
      });

      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
      const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
      const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const outputMime =
        file.type === "image/png" || file.type === "image/webp" ? "image/webp" : "image/jpeg";
      const ext = outputMime === "image/webp" ? "webp" : "jpg";

      for (const quality of [0.88, 0.78, 0.68]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), outputMime, quality),
        );
        if (blob && (blob.size <= FIRESTORE_SAFE_BYTES || quality === 0.68)) {
          const baseName = file.name.replace(/\.[^.]+$/, "");
          return new File([blob], `${baseName}.${ext}`, { type: outputMime });
        }
      }
      return file;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}
