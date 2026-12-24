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
    <div className="w-full">
      <ProductImageCarousel
        images={images}
        alt={productName}
        priority
        showExpandButton
        onImageTap={(idx) => setLightboxIndex(idx)}
      />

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
