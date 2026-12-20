"use client";

import React, { useEffect, useRef, useState } from "react";

interface ProductImageFrameProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
  edgeToEdge?: boolean;
  adaptiveAspect?: boolean;
  children?: React.ReactNode;
}

/**
 * Borderless couture image container enforcing uncropped, undistorted dress photography
 * via `object-fit: contain; object-position: center; width: 100%; height: 100%`.
 * Grid cards keep uniform 7:10 proportions with a muted silk ambient continuation,
 * while detail views (`adaptiveAspect`) match the photo's natural aspect cleanly.
 */
export function ProductImageFrame({
  src,
  alt,
  className = "",
  priority = false,
  edgeToEdge = false,
  adaptiveAspect = false,
  children,
}: ProductImageFrameProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState<{ src: string; ratio: number } | null>(null);

  useEffect(() => {
    if (!adaptiveAspect) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      setLoaded({ src, ratio: img.naturalWidth / img.naturalHeight });
    }
  }, [src, adaptiveAspect]);

  const radiusClass = edgeToEdge
    ? "rounded-none"
    : "rounded-xl sm:rounded-2xl lg:rounded-[1.5rem]";

  const activeRatio = adaptiveAspect && loaded?.src === src ? loaded.ratio : null;
  const containerStyle: React.CSSProperties | undefined = activeRatio
    ? { aspectRatio: String(Math.max(0.56, Math.min(1.45, activeRatio))) }
    : undefined;

  return (
    <div
      className={`reva-product-frame relative z-10 ${radiusClass} ${className}`}
      style={containerStyle}
    >
      {/* Muted color-matched ambient continuation + champagne silk veil (zero loud pillars) */}
      {src && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 scale-125 bg-cover bg-center blur-2xl opacity-50 saturate-95"
          style={{ backgroundImage: `url("${src.replace(/"/g, '\\"')}")` }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, rgba(250, 244, 238, 0.24) 0%, rgba(238, 226, 214, 0.34) 72%, rgba(226, 210, 196, 0.44) 100%)",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        onLoad={(e) => {
          if (!adaptiveAspect) return;
          const img = e.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setLoaded({ src, ratio: img.naturalWidth / img.naturalHeight });
          }
        }}
        style={{
          objectFit: "contain",
          objectPosition: "center",
          width: "100%",
          height: "100%",
        }}
        className="relative z-[1] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
      />
      {children}
    </div>
  );
}
