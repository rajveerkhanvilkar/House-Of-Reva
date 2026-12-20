"use client";

import React from "react";

export function WaterCaustics({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    >
      {/* Organic Water-Caustic Light Ribbons & Oxblood/Champagne Reflections (Soft Feathered Radials for 120fps Scroll) */}
      <div
        className="animate-caustic-slow absolute -top-24 left-[4%] h-[34rem] w-[38rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 253, 250, 0.72) 0%, rgba(228, 212, 199, 0.40) 44%, transparent 72%)",
        }}
      />
      <div
        className="animate-caustic-counter absolute -top-16 right-[4%] h-[32rem] w-[34rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(73, 16, 18, 0.16) 0%, rgba(184, 165, 148, 0.30) 46%, transparent 72%)",
        }}
      />
      <div
        className="animate-caustic-slow absolute top-[44%] -left-24 h-[30rem] w-[34rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(73, 16, 18, 0.14) 0%, rgba(228, 212, 199, 0.34) 46%, transparent 72%)",
        }}
      />
      <div
        className="animate-caustic-counter absolute top-[46%] -right-24 h-[30rem] w-[34rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 252, 248, 0.68) 0%, rgba(73, 16, 18, 0.12) 48%, transparent 72%)",
        }}
      />
      <div
        className="animate-caustic-counter absolute bottom-[4%] right-[8%] h-[28rem] w-[36rem] rounded-full"
        style={{
          background:
            "radial-gradient(ellipse, rgba(255, 253, 250, 0.68) 0%, rgba(184, 165, 148, 0.32) 48%, transparent 72%)",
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
