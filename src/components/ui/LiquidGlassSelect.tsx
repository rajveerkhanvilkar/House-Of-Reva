"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface LiquidGlassOption {
  value: string;
  label: string;
}

interface LiquidGlassSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: LiquidGlassOption[];
  ariaLabel: string;
  icon?: React.ReactNode;
  className?: string;
  rounded?: "full" | "2xl";
}

/**
 * Custom iOS Optical Liquid Glass dropdown with Fresnel edge refraction and convex droplet menu.
 */
export function LiquidGlassSelect({
  value,
  onChange,
  options,
  ariaLabel,
  icon,
  className = "",
  rounded = "full",
}: LiquidGlassSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = options.findIndex((o) => o.value === value);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % options.length
            : (idx - 1 + options.length) % options.length;
        onChange(options[nextIdx].value);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, options, value, onChange]);

  const shapeClass = rounded === "full" ? "rounded-full" : "rounded-2xl";

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((prev) => !prev)}
        className={`liquid-glass-subtle liquid-jelly w-full h-11 min-h-[44px] flex items-center justify-between gap-2.5 ${shapeClass} px-4 text-sm font-medium text-[#3A0706] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#491012]/35`}
      >
        <span className="relative z-10 flex items-center gap-2.5 min-w-0 truncate">
          {icon && <span className="shrink-0 text-[#7A3B3A]">{icon}</span>}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={`relative z-10 h-4 w-4 shrink-0 text-[#491012]/80 transition-transform duration-300 ${
            open ? "rotate-180" : "rotate-0"
          }`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-menu liquid-glass-dropdown absolute right-0 left-0 mt-2 z-50 rounded-3xl overflow-hidden origin-top"
          >
            <ul
              id={listId}
              role="listbox"
              aria-label={ariaLabel}
              className="relative z-10 max-h-64 overflow-y-auto overscroll-contain p-1.5 space-y-1"
            >
              {options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <li key={option.value} role="option" aria-selected={isSelected} className="relative z-10">
                    <button
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                      className={`liquid-jelly relative z-10 w-full flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                        isSelected
                          ? "liquid-glass-dark text-[#FAF5F0] font-medium"
                          : "font-medium text-[#320505] [text-shadow:0_1px_8px_rgba(255,255,255,0.92)] hover:bg-white/40"
                      }`}
                    >
                      <span className="relative z-10 truncate">{option.label}</span>
                      {isSelected && <Check className="relative z-10 h-3.5 w-3.5 shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
