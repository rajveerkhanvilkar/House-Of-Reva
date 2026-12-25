"use client";

import React from "react";

export function WaterCaustics({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    >
      {/* Ultra-lightweight GPU radial light wash — zero blur-3xl / turbulence repaint lag */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 10%, rgba(255, 253, 250, 0.72) 0%, transparent 55%), radial-gradient(circle at 86% 18%, rgba(255, 252, 248, 0.56) 0%, transparent 52%), radial-gradient(circle at 18% 58%, rgba(73, 16, 18, 0.08) 0%, transparent 56%), radial-gradient(circle at 86% 78%, rgba(73, 16, 18, 0.10) 0%, transparent 56%)",
        }}
      />
    </div>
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
