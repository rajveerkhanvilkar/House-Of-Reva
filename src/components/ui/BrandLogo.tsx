import React from "react";

interface BrandLogoProps {
  variant?: "transparent" | "silk";
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  src?: string;
}

/**
 * Renders the authentic HOUSE OF REVA logo with strict aspect ratio preservation
 * and zero distortion or alteration.
 */
export function BrandLogo({
  variant = "transparent",
  size = "md",
  className = "",
  src,
}: BrandLogoProps) {
  const dimensions = {
    sm: "h-10 w-10",
    md: "h-14 w-14",
    lg: "h-24 w-24",
    xl: "h-36 w-36",
  }[size];

  const resolvedSrc = src || (variant === "silk" ? "/brand/Logo.jpeg" : "/brand/logo.png");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={resolvedSrc}
      alt="HOUSE OF REVA"
      className={`aspect-square object-contain object-center select-none ${
        variant === "silk" ? "rounded-2xl shadow-sm" : ""
      } ${dimensions} ${className}`}
    />
  );
}
