"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import type { ProductImageItem } from "@/types/product";

interface ProductGalleryLightboxProps {
  open: boolean;
  images: ProductImageItem[];
  title: string;
  initialIndex?: number;
  onClose: () => void;
}

/**
 * Full-screen gallery photo viewer with swipeable slides,
 * conditional pagination dots (only when >1 photo), zoom button, and 2-finger pinch zoom.
 */
export function ProductGalleryLightbox({
  open,
  images,
  title,
  initialIndex = 0,
  onClose,
}: ProductGalleryLightboxProps) {
  if (!open || images.length === 0 || typeof document === "undefined") {
    return null;
  }

  const safeInitial = Math.max(0, Math.min(initialIndex, images.length - 1));
  return (
    <ProductGalleryLightboxInner
      key={`${title}-${safeInitial}-${images.length}`}
      images={images}
      title={title}
      safeInitial={safeInitial}
      onClose={onClose}
    />
  );
}

function ProductGalleryLightboxInner({
  images,
  title,
  safeInitial,
  onClose,
}: {
  images: ProductImageItem[];
  title: string;
  safeInitial: number;
  onClose: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [zoomScale, setZoomScale] = useState(1);
  const trackRef = useRef<HTMLDivElement>(null);
  const pinchRef = useRef<{ startDist: number; startScale: number } | null>(null);
  const zoomed = zoomScale > 1.04;

  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(idx, images.length - 1));
      setActiveIndex(clamped);
      setZoomScale(1);
      const track = trackRef.current;
      if (track) {
        track.scrollTo({ left: track.clientWidth * clamped, behavior: "smooth" });
      }
    },
    [images.length],
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const track = trackRef.current;
      if (track && safeInitial > 0) {
        track.scrollTo({
          left: track.clientWidth * safeInitial,
          behavior: "instant" as ScrollBehavior,
        });
      }
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && activeIndex < images.length - 1) {
        goToSlide(activeIndex + 1);
      } else if (e.key === "ArrowLeft" && activeIndex > 0) {
        goToSlide(activeIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [safeInitial, activeIndex, images.length, goToSlide, onClose]);

  const handleTrackScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const nextIdx = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < images.length) {
      setActiveIndex(nextIdx);
      setZoomScale(1);
    }
  };

  const getTouchDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchRef.current = {
        startDist: getTouchDistance(e.touches[0], e.touches[1]),
        startScale: zoomScale,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      if (pinchRef.current.startDist > 10) {
        const nextScale = Math.max(
          1,
          Math.min(3.5, pinchRef.current.startScale * (dist / pinchRef.current.startDist)),
        );
        setZoomScale(nextScale);
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchRef.current = null;
      if (zoomScale < 1.06) {
        setZoomScale(1);
      }
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} Photo Gallery`}
      data-testid="photo-gallery-lightbox"
      className="fixed inset-0 z-[120] flex flex-col justify-between bg-[#140404]/95 backdrop-blur-md text-[#FAF5F0] select-none"
      onClick={onClose}
    >
      {/* Top Gallery Toolbar */}
      <div
        className="relative z-20 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 bg-gradient-to-b from-black/50 to-transparent"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="font-serif text-base sm:text-xl font-bold truncate text-[#FAF5F0]">
            {title}
          </p>
          {images.length > 1 && (
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#E4D4C7]/85">
              Photo {activeIndex + 1} of {images.length}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomScale((s) => (s > 1.04 ? 1 : 1.85))}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            className="liquid-glass-on-dark liquid-jelly inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF5F0] cursor-pointer"
          >
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
              <span className="hidden sm:inline">{zoomed ? "1x" : "Zoom"}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo gallery"
            className="liquid-glass-on-dark liquid-jelly inline-flex h-10 w-10 items-center justify-center rounded-full text-[#FAF5F0] cursor-pointer"
          >
            <X className="relative z-10 h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Swipeable + 2-Finger Pinch-Zoom Gallery Viewport (NO tap zoom, NO guide copy) */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className={`flex h-full w-full items-center ${
            zoomed
              ? "overflow-auto"
              : "overflow-x-auto overflow-y-hidden snap-x snap-mandatory"
          } [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
          style={{
            WebkitOverflowScrolling: "touch",
            touchAction: zoomed ? "pan-x pan-y pinch-zoom" : "pan-x pinch-zoom",
          }}
        >
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className="w-full h-full shrink-0 snap-center flex items-center justify-center p-2 sm:p-8 overflow-auto"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={`${title} view ${idx + 1}`}
                className="transition-transform duration-150 ease-out"
                style={{
                  objectFit: "contain",
                  objectPosition: "center",
                  maxWidth: zoomed ? "none" : "100%",
                  maxHeight: zoomed ? "none" : "78dvh",
                  width: zoomed ? "auto" : "100%",
                  height: zoomed ? "auto" : "100%",
                  transform:
                    idx === activeIndex && zoomScale > 1.01
                      ? `scale(${zoomScale.toFixed(3)})`
                      : "scale(1)",
                  transformOrigin: "center",
                }}
              />
            </div>
          ))}
        </div>

        {/* Prev / Next Navigation Buttons when >1 Photo */}
        {images.length > 1 && activeIndex > 0 && !zoomed && (
          <button
            type="button"
            onClick={() => goToSlide(activeIndex - 1)}
            aria-label="Previous photo"
            className="liquid-glass-on-dark liquid-jelly hidden sm:inline-flex absolute left-4 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full text-[#FAF5F0] cursor-pointer"
          >
            <ChevronLeft className="relative z-10 h-5 w-5" />
          </button>
        )}

        {images.length > 1 && activeIndex < images.length - 1 && !zoomed && (
          <button
            type="button"
            onClick={() => goToSlide(activeIndex + 1)}
            aria-label="Next photo"
            className="liquid-glass-on-dark liquid-jelly hidden sm:inline-flex absolute right-4 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full text-[#FAF5F0] cursor-pointer"
          >
            <ChevronRight className="relative z-10 h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bottom Dots Indicator — STRICTLY shown ONLY when images.length > 1 */}
      <div
        className="relative z-20 flex items-center justify-center gap-2.5 px-4 py-4 min-h-[44px]"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 &&
          images.map((_, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`View gallery photo ${idx + 1}`}
                onClick={() => goToSlide(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active ? "w-7 bg-[#FAF5F0]" : "w-2.5 bg-white/40 hover:bg-white/70"
                }`}
              />
            );
          })}
      </div>
    </div>,
    document.body,
  );
}
