"use client";

import React, { useState } from "react";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

interface LiquidGlassButtonProps {
  variant?: "primary" | "glass" | "outline" | "dark-glass";
  size?: "sm" | "md" | "lg";
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  "aria-label"?: string;
  title?: string;
  children: React.ReactNode;
}

/**
 * Primary liquid-glass CTA button wired into the global 60fps slime-stretch
 * damped-spring controller (.liquid-jelly) with optical click water ripples.
 */
export function LiquidGlassButton({
  variant = "primary",
  size = "md",
  type = "button",
  disabled = false,
  className = "",
  onClick,
  "aria-label": ariaLabel,
  title,
  children,
}: LiquidGlassButtonProps) {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const ry = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-2), { id, x: rx, y: ry }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 750);
    onClick?.(e);
  };

  const sizeStyles = {
    sm: "px-4 py-2 text-xs tracking-[0.14em]",
    md: "px-6 py-3 text-xs sm:text-sm tracking-[0.16em]",
    lg: "px-8 py-3.5 text-sm tracking-[0.18em]",
  }[size];

  const variantStyles = {
    primary: "liquid-glass-dark text-[#E8D5BC] hover:brightness-110",
    glass: "liquid-glass text-[#3A0706]",
    outline: "liquid-glass-subtle text-[#491012] hover:bg-[#491012] hover:text-[#E8D5BC]",
    "dark-glass": "liquid-glass-on-dark text-[#E8D5BC] hover:brightness-115",
  }[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      onClick={handleClick}
      className={`liquid-jelly relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full font-medium uppercase cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed transition-[filter,background-color] duration-200 active:brightness-110 ${sizeStyles} ${variantStyles} ${className}`}
    >
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          aria-hidden="true"
          className="animate-water-ripple pointer-events-none absolute h-24 w-24 rounded-full bg-[#E8D5BC]/35 z-10"
          style={{ left: ripple.x, top: ripple.y }}
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-1 lg:gap-2 max-w-full min-w-0">{children}</span>
    </button>
  );
}
