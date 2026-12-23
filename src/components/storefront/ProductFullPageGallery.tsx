"use client";

import React, { useState } from "react";
import type { ProductImageItem } from "@/types/product";
import { ProductImageCarousel } from "@/components/ui/ProductImageCarousel";
import { ProductGalleryLightbox } from "@/components/ui/ProductGalleryLightbox";

interface ProductFullPageGalleryProps {
  images: ProductImageItem[];
  productName: string;
}

export function ProductFullPageGallery({
  images,
  productName,
}: ProductFullPageGalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  return (
    <div className="w-full space-y-2">
      <ProductImageCarousel
        images={images}
        alt={productName}
        priority
        showExpandButton
        onImageTap={(idx) => setLightboxIndex(idx)}
      />
      <p className="text-center text-[10.5px] font-medium tracking-[0.14em] uppercase text-[#7A3B3A]">
        {images.length > 1
          ? "Swipe photos or tap image for full gallery"
          : "Tap dress photo for full gallery"}
      </p>

      <ProductGalleryLightbox
        open={lightboxIndex !== null}
        images={images}
        title={productName}
        initialIndex={lightboxIndex ?? 0}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
