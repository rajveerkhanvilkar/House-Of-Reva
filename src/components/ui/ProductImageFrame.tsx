import React from "react";

interface ProductImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  children?: React.ReactNode;
}

/**
 * Mandatory 4:5 portrait container enforcing uncropped, undistorted dress photography
 * via `object-fit: contain; object-position: center; width: 100%; height: 100%`.
 */
export function ProductImageFrame({
  src,
  alt,
  className = "",
  priority = false,
  children,
}: ProductImageFrameProps) {
  return (
    <div className={`reva-product-frame rounded-2xl p-2 sm:p-3 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        style={{
          objectFit: "contain",
          objectPosition: "center",
          width: "100%",
          height: "100%",
        }}
        className="transition-transform duration-700 ease-out"
      />
      {children}
    </div>
  );
}
