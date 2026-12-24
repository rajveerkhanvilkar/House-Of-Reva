"use client";

import React, { useEffect } from "react";
import { LENS_CARD_DATA_URI, LENS_PILL_DATA_URI } from "@/lib/lens-maps";

const GLASS_SELECTOR =
  ".liquid-glass, .liquid-glass-nav, .liquid-glass-nav-menu, .liquid-glass-nav-pill, .liquid-glass-subtle, .liquid-glass-menu, .liquid-glass-dark, .liquid-glass-on-dark";

/**
 * Global SVG optical refraction filters + laptop/desktop-only mouse specular glint tracker.
 * Completely skips touch/mobile pointer events so Android and iOS scroll smoothly at 60fps.
 */
export function OpticalGlassDefs() {
  useEffect(() => {
    const canHoverFine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!canHoverFine.matches || reducedMotion.matches) {
      return;
    }

    let rafId = 0;
    let activeEl: HTMLElement | null = null;
    let pendingX = 0;
    let pendingY = 0;
    let lastAppliedX = -999;
    let lastAppliedY = -999;

    const applyPointerLight = () => {
      rafId = 0;
      const targetEl = activeEl;
      if (!targetEl) return;
      if (Math.abs(pendingX - lastAppliedX) < 6 && Math.abs(pendingY - lastAppliedY) < 6) return;
      lastAppliedX = pendingX;
      lastAppliedY = pendingY;

      const rect = targetEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = ((pendingX - rect.left) / rect.width) * 100;
      const py = ((pendingY - rect.top) / rect.height) * 100;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angleDeg = (Math.atan2(pendingY - cy, pendingX - cx) * 180) / Math.PI + 90;

      targetEl.style.setProperty("--mx", `${px.toFixed(1)}%`);
      targetEl.style.setProperty("--my", `${py.toFixed(1)}%`);
      targetEl.style.setProperty("--glass-angle", `${angleDeg.toFixed(1)}deg`);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as HTMLElement | null;
      const glass = target?.closest(GLASS_SELECTOR) as HTMLElement | null;
      if (activeEl !== glass) {
        lastAppliedX = -999;
        lastAppliedY = -999;
      }
      activeEl = glass;
      if (!glass) return;

      pendingX = e.clientX;
      pendingY = e.clientY;
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyPointerLight);
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 overflow-hidden opacity-0"
      focusable="false"
    >
      <defs>
        {/* Sharp, crystal-clear convex optical lens filter for pills, navbar, buttons, and dropdowns */}
        <filter
          id="reva-lens-pill"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_PILL_DATA_URI}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="dispMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dispMap"
            scale="28"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.2"
            specularConstant="0.58"
            specularExponent="38"
            lightingColor="#FFFFFF"
            result="specTop"
          >
            <fePointLight x="180" y="-130" z="220" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.2"
            specularConstant="0.56"
            specularExponent="38"
            lightingColor="#FFFFFF"
            result="specBottom"
          >
            <fePointLight x="180" y="370" z="220" />
          </feSpecularLighting>
          <feMerge result="specBoth">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
          </feMerge>
          <feComposite in="specBoth" in2="SourceAlpha" operator="in" result="specMask" />
          <feBlend in="refracted" in2="specMask" mode="screen" />
        </filter>

        {/* Crystal-clear optical convex droplet filter for cards, hero lens, and modals */}
        <filter
          id="reva-lens-card"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_CARD_DATA_URI}
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="dispMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="dispMap"
            scale="22"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="2.6"
            specularConstant="0.45"
            specularExponent="36"
            lightingColor="#FFFFFF"
            result="specTop"
          >
            <fePointLight x="120" y="-140" z="240" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="2.6"
            specularConstant="0.42"
            specularExponent="36"
            lightingColor="#FFFFFF"
            result="specBottom"
          >
            <fePointLight x="240" y="420" z="240" />
          </feSpecularLighting>
          <feMerge result="specBoth">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
          </feMerge>
          <feComposite in="specBoth" in2="SourceAlpha" operator="in" result="specMask" />
          <feBlend in="refracted" in2="specMask" mode="screen" />
        </filter>

        {/* Subtle organic water-surface caustic shimmer filter */}
        <filter id="reva-water-caustic" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.014 0.022"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="14"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
