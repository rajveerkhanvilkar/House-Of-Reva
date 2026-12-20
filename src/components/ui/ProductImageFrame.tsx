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
 * via `object-fit: contain; object-position: center; width: 100%; height: 100%`,
 * paired with a soft ambient photo-toned silk backdrop so any aspect ratio fits seamlessly.
 */
export function ProductImageFrame({
  src,
  alt,
  className = "",
  priority = false,
  children,
}: ProductImageFrameProps) {
  return (
    <div className={`reva-product-frame rounded-lg sm:rounded-xl lg:rounded-2xl ${className}`}>
      {src && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-115 bg-cover bg-center blur-xl opacity-55 saturate-110"
          style={{ backgroundImage: `url("${src.replace(/"/g, '\\"')}")` }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF5F0]/22 via-[#EFE2D5]/12 to-[#E4D4C7]/28"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        style={{
          objectFit: "contain",
          objectPosition: "center",
          width: "100%",
          height: "100%",
        }}
        className="relative z-[1] drop-shadow-[0_10px_22px_rgba(50,5,5,0.12)] transition-transform duration-700 ease-out"
      />
      {children}
    </div>
  );
}
