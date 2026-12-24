"use client";

import React from "react";
import { LENS_CARD_DATA_URI, LENS_PILL_DATA_URI } from "@/lib/lens-maps";

/**
 * Static SVG optical lens definitions kept lightweight in DOM with zero continuous pointer-move repaints.
 */
export function OpticalGlassDefs() {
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
