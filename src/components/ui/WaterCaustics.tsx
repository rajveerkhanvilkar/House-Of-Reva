"use client";

import React from "react";

export function WaterCaustics({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`silk-atmosphere pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    />
  );
}

export function WaterHorizonDivider() {
  return (
    <div aria-hidden="true" className="relative my-3 flex items-center justify-center px-6">
      <div className="h-px w-full max-w-5xl bg-gradient-to-r from-transparent via-[#491012]/22 to-transparent" />
      <span className="liquid-glass-subtle absolute inline-flex h-3.5 w-3.5 rotate-45 rounded-[3px]" />
    </div>
  );
}
