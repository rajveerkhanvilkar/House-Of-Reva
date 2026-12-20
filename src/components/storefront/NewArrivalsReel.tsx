"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import type { Product } from "@/types/product";
import { formatInr } from "@/lib/format";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";

interface NewArrivalsReelProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

/**
 * Seamless horizontal auto-flow runway for New Arrivals with instant native
 * high-speed touch swipe, desktop mouse-drag, and seamless infinite wrapping.
 */
export function NewArrivalsReel({ products, onSelectProduct }: NewArrivalsReelProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const pausedUntilRef = useRef<number>(0);
  const subpixelRef = useRef<number>(0);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  // Repeat items enough times so even 1-3 arrivals flow continuously across viewports
  const repeatCount = useMemo(() => {
    if (products.length === 0) return 0;
    return Math.max(4, Math.ceil(8 / products.length));
  }, [products.length]);

  const loopedProducts = useMemo(() => {
    if (products.length === 0) return [];
    const items: Array<{ product: Product; copyIdx: number }> = [];
    for (let copyIdx = 0; copyIdx < repeatCount; copyIdx++) {
      for (const product of products) {
        items.push({ product, copyIdx });
      }
    }
    return items;
  }, [products, repeatCount]);

  const wrapScrollPosition = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || repeatCount < 2) return;
    const singleSetWidth = el.scrollWidth / repeatCount;
    if (singleSetWidth <= 0) return;

    if (el.scrollLeft >= singleSetWidth * 2) {
      el.scrollLeft -= singleSetWidth;
    } else if (el.scrollLeft <= 2) {
      el.scrollLeft += singleSetWidth;
    }
  }, [repeatCount]);

  // Seed starting scroll offset at one full set width so bidirectional touch swipes never hit a wall
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || repeatCount < 2) return;
    const id = window.requestAnimationFrame(() => {
      const singleSetWidth = el.scrollWidth / repeatCount;
      if (singleSetWidth > 0 && el.scrollLeft < singleSetWidth * 0.5) {
        el.scrollLeft = singleSetWidth;
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [repeatCount, products.length]);

  // Gentle automatic horizontal flow unless reduced-motion or actively interacted with
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || products.length === 0) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.064, (now - lastTime) / 1000);
      lastTime = now;

      if (now >= pausedUntilRef.current && !dragStateRef.current.active) {
        const singleSetWidth = repeatCount > 0 ? el.scrollWidth / repeatCount : 0;
        subpixelRef.current += dt * 44; // Smooth luxury editorial drift (~44px/s)
        const wholePx = Math.trunc(subpixelRef.current);
        if (wholePx >= 1) {
          subpixelRef.current -= wholePx;
          el.scrollLeft += wholePx;
          if (singleSetWidth > 0 && el.scrollLeft >= singleSetWidth * 2) {
            el.scrollLeft -= singleSetWidth;
          }
        }
      } else {
        subpixelRef.current = 0;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [products.length, repeatCount]);

  const pauseAutoDrift = useCallback((durationMs = 1800) => {
    pausedUntilRef.current = performance.now() + durationMs;
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pauseAutoDrift(2200);
    if (e.pointerType !== "mouse") return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = scrollerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    el.scrollLeft = dragStateRef.current.startScrollLeft - dx * 1.45;
    wrapScrollPosition();
  };

  const handlePointerEnd = () => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      pauseAutoDrift(1600);
    }
  };

  return (
    <div
      className="relative -mx-2.5 sm:-mx-2 px-2.5 sm:px-2"
      onMouseEnter={() => pauseAutoDrift(1600)}
      onMouseLeave={handlePointerEnd}
    >
      <div
        ref={scrollerRef}
        data-testid="new-arrivals-reel"
        onScroll={wrapScrollPosition}
        onTouchStart={() => pauseAutoDrift(2200)}
        onTouchMove={() => pauseAutoDrift(2200)}
        onTouchEnd={() => pauseAutoDrift(1500)}
        onWheel={() => pauseAutoDrift(1800)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{
          touchAction: "pan-x pan-y",
          WebkitOverflowScrolling: "touch",
          overscrollBehaviorX: "contain",
        }}
        className="no-scrollbar flex flex-nowrap gap-2.5 sm:gap-4 lg:gap-6 overflow-x-auto py-1.5 px-0.5 cursor-grab active:cursor-grabbing"
      >
        {loopedProducts.map(({ product, copyIdx }) => (
          <article
            key={`${product.id}-reel-${copyIdx}`}
            aria-hidden={copyIdx > 0 ? true : undefined}
            onClick={() => {
              if (dragStateRef.current.moved) {
                dragStateRef.current.moved = false;
                return;
              }
              onSelectProduct(product);
            }}
            className="liquid-glass liquid-glass-refract group flex-none w-[124px] sm:w-[172px] md:w-[214px] lg:w-[258px] rounded-2xl sm:rounded-[1.65rem] lg:rounded-[2rem] p-1.5 sm:p-2.5 lg:p-3.5 flex flex-col cursor-pointer"
          >
            <ProductImageFrame src={product.image_url} alt={product.name}>
              <span className="liquid-glass-dark absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 z-10 rounded-full px-1.5 sm:px-2.5 py-[1px] sm:py-0.5 text-[6.5px] sm:text-[8.5px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#FAF5F0]">
                <span className="relative z-10">New</span>
              </span>
            </ProductImageFrame>

            <div className="relative z-10 mt-2 sm:mt-3 lg:mt-4 flex-1 flex flex-col justify-between px-0.5 sm:px-1 min-w-0">
              <div className="min-w-0">
                <p className="text-[7px] sm:text-[9px] lg:text-[10px] uppercase tracking-[0.16em] lg:tracking-[0.22em] text-[#682A29] truncate">
                  {product.category}
                </p>
                <h3 className="mt-0.5 font-serif text-xs sm:text-sm md:text-base lg:text-xl font-semibold text-[#3A0706] line-clamp-1 leading-tight">
                  {product.name}
                </h3>
                <p className="mt-0.5 font-serif text-xs sm:text-sm md:text-base lg:text-lg font-semibold tabular-nums text-[#491012] truncate">
                  {formatInr(product.price)}
                </p>
              </div>

              <button
                type="button"
                tabIndex={copyIdx > 0 ? -1 : 0}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectProduct(product);
                }}
                className="liquid-glass-subtle liquid-jelly mt-2 sm:mt-3 lg:mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full py-1.5 sm:py-2 lg:py-2.5 px-2 text-[8.5px] sm:text-[10.5px] lg:text-xs font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer whitespace-nowrap"
              >
                <span className="relative z-10 sm:hidden">View</span>
                <span className="relative z-10 hidden sm:inline">View Details</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
