"use client";

import React, { useEffect } from "react";
import {
  LENS_CARD_DATA_URI,
  LENS_MENU_DATA_URI,
  LENS_PILL_DATA_URI,
} from "@/lib/lens-maps";

const GLASS_SELECTOR =
  ".liquid-glass, .liquid-glass-nav, .liquid-glass-nav-menu, .liquid-glass-nav-pill, .liquid-glass-nav-menu-btn, .liquid-glass-subtle, .liquid-glass-menu, .liquid-glass-dark, .liquid-glass-on-dark, .liquid-glass-focal, .liquid-glass-focal-card";

/**
 * Global SVG optical refraction filters + laptop/desktop-only mouse specular glint tracker.
 * Also pre-decodes optical lens displacement maps on mount so drawer glass effects paint on Frame 1.
 */
export function OpticalGlassDefs() {
  useEffect(() => {
    [LENS_PILL_DATA_URI, LENS_MENU_DATA_URI, LENS_CARD_DATA_URI].forEach((uri) => {
      const img = new window.Image();
      img.src = uri;
      img.decode?.().catch(() => {});
    });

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
        {/* Full-span convex magnifying optical lens filter for whole navbar & nav pills */}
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
            scale="46"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.4"
            specularConstant="0.44"
            specularExponent="28"
            lightingColor="#FFF8E8"
            result="specTop"
          >
            <feDistantLight azimuth="270" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.4"
            specularConstant="0.42"
            specularExponent="28"
            lightingColor="#FFF8E8"
            result="specBottom"
          >
            <feDistantLight azimuth="90" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.0"
            specularConstant="0.28"
            specularExponent="34"
            lightingColor="#FFFFFF"
            result="specSweep"
          >
            <feDistantLight azimuth="215" elevation="58" />
          </feSpecularLighting>
          <feMerge result="specAll">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
            <feMergeNode in="specSweep" />
          </feMerge>
          <feComposite in="specAll" in2="SourceAlpha" operator="in" result="specMask" />
          <feBlend in="refracted" in2="specMask" mode="screen" />
        </filter>

        {/* Dedicated full-panel magnifying optical lens filter for mobile menubar & glass menus */}
        <filter
          id="reva-lens-menu"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_MENU_DATA_URI}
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
            scale="50"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.4"
            specularConstant="0.42"
            specularExponent="28"
            lightingColor="#FFF8E8"
            result="specTop"
          >
            <feDistantLight azimuth="270" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.4"
            specularConstant="0.40"
            specularExponent="28"
            lightingColor="#FFF8E8"
            result="specBottom"
          >
            <feDistantLight azimuth="90" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.0"
            specularConstant="0.28"
            specularExponent="34"
            lightingColor="#FFFFFF"
            result="specSweep"
          >
            <feDistantLight azimuth="225" elevation="58" />
          </feSpecularLighting>
          <feMerge result="specAll">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
            <feMergeNode in="specSweep" />
          </feMerge>
          <feComposite in="specAll" in2="SourceAlpha" operator="in" result="specMask" />
          <feBlend in="refracted" in2="specMask" mode="screen" />
        </filter>

        {/* Dedicated high-refraction magnifying optical lens filter for responsive menubar box */}
        <filter
          id="reva-lens-menubar-box"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_MENU_DATA_URI}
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
            scale="76"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="4.0"
            specularConstant="0.62"
            specularExponent="26"
            lightingColor="#FFFDF5"
            result="specTop"
          >
            <feDistantLight azimuth="270" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="4.0"
            specularConstant="0.58"
            specularExponent="26"
            lightingColor="#FFFFFF"
            result="specBottom"
          >
            <feDistantLight azimuth="90" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.6"
            specularConstant="0.42"
            specularExponent="32"
            lightingColor="#FFFFFF"
            result="specSweep"
          >
            <feDistantLight azimuth="225" elevation="58" />
          </feSpecularLighting>
          <feMerge result="specAll">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
            <feMergeNode in="specSweep" />
          </feMerge>
          <feComposite in="specAll" in2="SourceAlpha" operator="in" result="specMask" />
          <feBlend in="refracted" in2="specMask" mode="screen" />
        </filter>

        {/* Clear magnifying optical lens filter for transparent yellowish menubar option buttons */}
        <filter
          id="reva-lens-menubar-pill"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_MENU_DATA_URI}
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
            scale="20"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.8"
            specularConstant="0.62"
            specularExponent="32"
            lightingColor="#FFFFFF"
            result="specTop"
          >
            <feDistantLight azimuth="270" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.8"
            specularConstant="0.58"
            specularExponent="32"
            lightingColor="#FFFFFF"
            result="specBottom"
          >
            <feDistantLight azimuth="90" elevation="52" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="3.4"
            specularConstant="0.38"
            specularExponent="36"
            lightingColor="#FFFFFF"
            result="specSweep"
          >
            <feDistantLight azimuth="215" elevation="58" />
          </feSpecularLighting>
          <feMerge result="specAll">
            <feMergeNode in="specTop" />
            <feMergeNode in="specBottom" />
            <feMergeNode in="specSweep" />
          </feMerge>
          <feComposite in="specAll" in2="SourceAlpha" operator="in" result="specMask" />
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
            scale="28"
            xChannelSelector="R"
            yChannelSelector="G"
            result="refracted"
          />
          <feSpecularLighting
            in="dispMap"
            surfaceScale="2.6"
            specularConstant="0.34"
            specularExponent="36"
            lightingColor="#FFFFFF"
            result="specTop"
          >
            <feDistantLight azimuth="270" elevation="55" />
          </feSpecularLighting>
          <feSpecularLighting
            in="dispMap"
            surfaceScale="2.6"
            specularConstant="0.32"
            specularExponent="36"
            lightingColor="#FFFFFF"
            result="specBottom"
          >
            <feDistantLight azimuth="90" elevation="55" />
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
