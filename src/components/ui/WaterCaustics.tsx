"use client";

import React from "react";

export function WaterCaustics({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden z-0 ${className}`}
    >
      {/* Mobile / In-App WebView lightweight GPU-safe radial warmth */}
      <div
        className="md:hidden absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 12% 10%, rgba(255, 253, 250, 0.72) 0%, transparent 55%), radial-gradient(circle at 86% 78%, rgba(73, 16, 18, 0.10) 0%, transparent 56%)",
        }}
      />

      {/* Organic Water-Caustic Light Ribbons & Oxblood/Champagne Reflections (Desktop GPU only so mobile WebViews never freeze) */}
      <div
        className="hidden md:block animate-caustic-slow absolute -top-24 left-[4%] h-[34rem] w-[38rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 253, 250, 0.96) 0%, rgba(228, 212, 199, 0.62) 48%, transparent 75%)",
        }}
      />
      <div
        className="hidden md:block animate-caustic-counter absolute -top-16 right-[4%] h-[32rem] w-[34rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(73, 16, 18, 0.20) 0%, rgba(184, 165, 148, 0.42) 50%, transparent 76%)",
        }}
      />
      <div
        className="hidden md:block animate-caustic-slow absolute top-[44%] -left-24 h-[30rem] w-[34rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(73, 16, 18, 0.18) 0%, rgba(228, 212, 199, 0.44) 50%, transparent 75%)",
        }}
      />
      <div
        className="hidden md:block animate-caustic-counter absolute top-[46%] -right-24 h-[30rem] w-[34rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(255, 252, 248, 0.88) 0%, rgba(73, 16, 18, 0.14) 52%, transparent 76%)",
        }}
      />
      <div
        className="hidden md:block animate-caustic-counter absolute bottom-[4%] right-[8%] h-[28rem] w-[36rem] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse, rgba(255, 253, 250, 0.88) 0%, rgba(184, 165, 148, 0.42) 52%, transparent 76%)",
        }}
      />

      {/* Seamless Radial Water-Caustic Silk Reflection (Desktop only to keep mobile 60fps smooth) */}
      <div
        className="hidden md:block animate-caustic-slow absolute top-[14%] left-[12%] h-[28rem] w-[76%] rounded-full opacity-25 blur-3xl"
        style={{
          filter: "url(#reva-water-caustic)",
          background:
            "radial-gradient(ellipse at center, rgba(255,253,250,0.85) 0%, rgba(228,212,199,0.45) 45%, transparent 72%)",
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
