"use client";

import React, { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import type { ProductImageItem } from "@/types/product";

interface ProductImageCarouselProps {
  images: ProductImageItem[];
  alt: string;
  className?: string;
  frameClassName?: string;
  priority?: boolean;
  showExpandButton?: boolean;
  onImageTap?: (activeIndex: number) => void;
  children?: React.ReactNode;
}

/**
 * Swipeable uncropped dress gallery supporting 1..4 sequential images:
 * - Zero dots when only 1 photo exists; renders exact N dots below when N > 1
 * - Smooth touch horizontal swipe + desktop arrow navigation
 * - Strict `object-fit: contain; object-position: center` inside bordered silk frame
 * - Supports tap-to-open phone gallery lightbox without triggering drag clicks
 */
export function ProductImageCarousel({
  images,
  alt,
  className = "",
  frameClassName = "",
  priority = false,
  showExpandButton = false,
  onImageTap,
  children,
}: ProductImageCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const startPointRef = useRef<{ x: number; y: number; scrollLeft: number } | null>(null);
  const draggedRef = useRef(false);

  const safeImages = images.length > 0 ? images : [{ url: "/images/collection-silk.jpg" }];
  const hasMultiple = safeImages.length > 1;
  const clampedIndex = Math.min(activeIndex, safeImages.length - 1);

  const scrollToSlide = (idx: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const next = Math.max(0, Math.min(idx, safeImages.length - 1));
    setActiveIndex(next);
    const track = trackRef.current;
    if (track) {
      track.scrollTo({ left: track.clientWidth * next, behavior: "smooth" });
    }
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const next = Math.round(track.scrollLeft / track.clientWidth);
    if (next !== clampedIndex && next >= 0 && next < safeImages.length) {
      setActiveIndex(next);
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    startPointRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: trackRef.current?.scrollLeft ?? 0,
    };
    draggedRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!startPointRef.current) return;
    const dx = Math.abs(e.clientX - startPointRef.current.x);
    const dy = Math.abs(e.clientY - startPointRef.current.y);
    const trackMoved = Math.abs((trackRef.current?.scrollLeft ?? 0) - startPointRef.current.scrollLeft);
    if (dx > 16 || dy > 16 || trackMoved > 10) {
      draggedRef.current = true;
    }
  };

  const handlePointerCancel = () => {
    startPointRef.current = null;
    draggedRef.current = false;
  };

  const handleSlideClick = (e: React.MouseEvent, idx: number) => {
    if (draggedRef.current) {
      e.stopPropagation();
      draggedRef.current = false;
      startPointRef.current = null;
      return;
    }
    startPointRef.current = null;
    if (onImageTap) {
      e.stopPropagation();
      onImageTap(idx);
    }
  };

  return (
    <div className={`relative z-10 w-full ${className}`}>
      <div
        className={`reva-product-frame relative z-10 rounded-lg sm:rounded-xl lg:rounded-2xl ${frameClassName}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerCancel={handlePointerCancel}
      >
        {/* Horizontal Swipe Track */}
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className={`flex h-full w-full ${
            hasMultiple ? "overflow-x-auto snap-x snap-mandatory" : "overflow-hidden"
          } [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}
          style={{
            touchAction: hasMultiple ? "pan-x pan-y" : "pan-y",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {safeImages.map((item, idx) => (
            <div
              key={`${item.url}-${idx}`}
              role={onImageTap ? "button" : undefined}
              tabIndex={onImageTap ? 0 : undefined}
              aria-label={onImageTap ? `View ${alt} photo ${idx + 1}` : undefined}
              onClick={(e) => handleSlideClick(e, idx)}
              onKeyDown={(e) => {
                if (onImageTap && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  e.stopPropagation();
                  onImageTap(idx);
                }
              }}
              className={`relative h-full w-full shrink-0 snap-center flex items-center justify-center ${
                onImageTap ? "cursor-pointer" : ""
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={hasMultiple ? `${alt} — Photo ${idx + 1}` : alt}
                loading={priority && idx === 0 ? "eager" : "lazy"}
                decoding={priority && idx === 0 ? "sync" : "async"}
                style={{
                  objectFit: "contain",
                  objectPosition: "center",
                  width: "100%",
                  height: "100%",
                }}
                className="relative z-[1] drop-shadow-[0_10px_22px_rgba(50,5,5,0.12)]"
              />
            </div>
          ))}
        </div>

        {/* Overlay Badges / Controls */}
        {children}

        {/* Optional Quick Phone-Gallery Zoom Trigger */}
        {showExpandButton && onImageTap && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onImageTap(clampedIndex);
            }}
            aria-label={`Open full gallery for ${alt}`}
            className="liquid-glass-subtle liquid-jelly absolute bottom-2 right-2 z-20 inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
          >
            <Expand className="relative z-10 h-3.5 w-3.5" />
          </button>
        )}

        {/* Prev / Next Controls on Multi-Image Frames */}
        {hasMultiple && clampedIndex > 0 && (
          <button
            type="button"
            onClick={(e) => scrollToSlide(clampedIndex - 1, e)}
            aria-label="Previous dress photo"
            className="liquid-glass-subtle hidden sm:inline-flex absolute left-1.5 top-1/2 -translate-y-1/2 z-20 h-7 w-7 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
          >
            <ChevronLeft className="relative z-10 h-4 w-4" />
          </button>
        )}

        {hasMultiple && clampedIndex < safeImages.length - 1 && (
          <button
            type="button"
            onClick={(e) => scrollToSlide(clampedIndex + 1, e)}
            aria-label="Next dress photo"
            className="liquid-glass-subtle hidden sm:inline-flex absolute right-1.5 top-1/2 -translate-y-1/2 z-20 h-7 w-7 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
          >
            <ChevronRight className="relative z-10 h-4 w-4" />
          </button>
        )}
      </div>

      {/* Conditional Sequence Dots Below Image: NEVER render when 1 photo; N dots for N > 1 photos */}
      {hasMultiple && (
        <div
          data-testid="carousel-dots"
          className="mt-2 flex items-center justify-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          {safeImages.map((_, idx) => {
            const active = idx === clampedIndex;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Show photo ${idx + 1} of ${safeImages.length}`}
                aria-pressed={active}
                onClick={(e) => scrollToSlide(idx, e)}
                className={`h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? "w-4 sm:w-5 bg-[#491012]"
                    : "w-1.5 sm:w-2 bg-[#491012]/30 hover:bg-[#491012]/60"
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
