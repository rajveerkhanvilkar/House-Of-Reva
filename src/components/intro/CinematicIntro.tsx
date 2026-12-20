"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useIntro } from "@/components/intro/IntroContext";

type IntroStage = "ambient" | "reveal" | "tagline" | "exiting";

const BLOCKED_KEYS = new Set([
  " ",
  "Spacebar",
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
]);

function useIntroScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) {
      document.documentElement.removeAttribute("data-intro-active");
      return;
    }

    document.documentElement.setAttribute("data-intro-active", "true");
    window.scrollTo(0, 0);

    const preventWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const preventTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const preventKeyScroll = (e: KeyboardEvent) => {
      if (BLOCKED_KEYS.has(e.key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const pinScrollTop = () => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    };

    window.addEventListener("wheel", preventWheel, { passive: false, capture: true });
    window.addEventListener("touchmove", preventTouchMove, { passive: false, capture: true });
    window.addEventListener("keydown", preventKeyScroll, { capture: true });
    window.addEventListener("scroll", pinScrollTop, { passive: true });

    return () => {
      window.removeEventListener("wheel", preventWheel, { capture: true });
      window.removeEventListener("touchmove", preventTouchMove, { capture: true });
      window.removeEventListener("keydown", preventKeyScroll, { capture: true });
      window.removeEventListener("scroll", pinScrollTop);
      document.documentElement.removeAttribute("data-intro-active");
    };
  }, [locked]);
}

function IntroSequence({
  onDone,
  tagline,
  logoSrc,
}: {
  onDone: () => void;
  tagline: string;
  logoSrc: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [stage, setStage] = useState<IntroStage>("ambient");

  if (prefersReducedMotion) {
    return (
      <motion.div
        data-testid="cinematic-intro"
        data-intro-stage={stage}
        aria-label="HOUSE OF REVA Brand Introduction"
        className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden touch-none overscroll-none select-none px-6"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, #FAF5F0 0%, #E4D4C7 55%, #D0BEB0 100%)",
        }}
        initial={{ opacity: 0 }}
        animate={stage === "exiting" ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        onAnimationComplete={() => {
          if (stage !== "exiting") {
            setStage("exiting");
          } else {
            onDone();
          }
        }}
      >
        <div className="liquid-glass liquid-glass-refract rounded-[2rem] p-8 sm:p-12 flex flex-col items-center max-w-md w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="HOUSE OF REVA"
            className="relative z-10 w-48 h-48 sm:w-60 sm:h-60 object-contain"
          />
          <p className="relative z-10 mt-4 font-serif text-xs sm:text-sm tracking-[0.34em] uppercase text-[#491012]/80 text-center">
            {tagline}
          </p>
        </div>
      </motion.div>
    );
  }

  const isRevealingOrBeyond = stage === "reveal" || stage === "tagline" || stage === "exiting";
  const isTaglineOrBeyond = stage === "tagline" || stage === "exiting";
  const isExiting = stage === "exiting";

  return (
    <motion.div
      data-testid="cinematic-intro"
      data-intro-stage={stage}
      role="dialog"
      aria-modal="true"
      aria-label="HOUSE OF REVA Brand Introduction"
      className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden touch-none overscroll-none select-none px-5"
      style={{
        background:
          "radial-gradient(1100px 800px at 50% 38%, #FAF5F0 0%, #E4D4C7 42%, #D0BEB0 78%, #B8A594 100%)",
      }}
      initial={{ opacity: 1, scale: 1 }}
      animate={
        isExiting
          ? { opacity: 0, scale: 1.035 }
          : { opacity: 1, scale: 1 }
      }
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      onAnimationComplete={() => {
        if (stage === "exiting") {
          onDone();
        }
      }}
    >
      {/* Subtle Silk & Water Caustic Light Environment */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        onAnimationComplete={() => {
          if (stage === "ambient") {
            setStage("reveal");
          }
        }}
      >
        <div
          className="animate-caustic-slow absolute -top-1/4 left-1/2 h-[85vmax] w-[85vmax] -translate-x-1/2 rounded-full opacity-45 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(250,245,240,0.92) 0%, rgba(228,212,199,0.45) 45%, transparent 72%)",
          }}
        />
        <div
          className="animate-caustic-counter absolute -bottom-1/3 left-1/3 h-[68vmax] w-[68vmax] rounded-full opacity-35 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(73,16,18,0.13) 0%, rgba(184,165,148,0.28) 46%, transparent 72%)",
          }}
        />
      </motion.div>

      {/* Concentric Liquid-Water Halo Rings */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-[320px] w-[320px] sm:h-[440px] sm:w-[440px] rounded-full border border-[#FAF5F0]/65"
        initial={{ scale: 0.72, opacity: 0 }}
        animate={
          isRevealingOrBeyond
            ? { scale: [0.78, 1.06, 1.14], opacity: [0, 0.58, 0.24] }
            : { scale: 0.72, opacity: 0 }
        }
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute h-[260px] w-[260px] sm:h-[360px] sm:w-[360px] rounded-full border border-[#491012]/12"
        initial={{ scale: 0.82, opacity: 0 }}
        animate={
          isRevealingOrBeyond
            ? { scale: 1.02, opacity: 0.55 }
            : { scale: 0.82, opacity: 0 }
        }
        transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
      />

      {/* Optical Water-Droplet Glass Lens Framing the Authentic HOUSE OF REVA Crest */}
      <motion.div
        className="liquid-glass liquid-glass-refract relative flex flex-col items-center justify-center rounded-[2.5rem] sm:rounded-[3rem] px-7 py-9 sm:px-14 sm:py-12 max-w-[90vw] sm:max-w-lg overflow-hidden"
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Convex Water-Droplet Inner Caustic Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-75"
          style={{
            background:
              "radial-gradient(circle at 30% 22%, rgba(255, 253, 250, 0.62) 0%, rgba(228, 212, 199, 0.16) 52%, rgba(73, 16, 18, 0.06) 100%)",
          }}
        />

        {/* Controlled Liquid-Glass Specular Sweep Across the Crest */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2"
          style={{
            background:
              "linear-gradient(108deg, transparent 20%, rgba(250,245,240,0.68) 48%, rgba(228,212,199,0.28) 54%, transparent 78%)",
          }}
          initial={{ x: "-40%", opacity: 0 }}
          animate={
            isRevealingOrBeyond
              ? { x: "340%", opacity: [0, 1, 0.85, 0] }
              : { x: "-40%", opacity: 0 }
          }
          transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
        />

        {/* Original HOUSE OF REVA Artwork Reveal (Clip-Mask + Scale Settle — Zero Distortion) */}
        <motion.div
          className="relative z-10 w-52 h-52 sm:w-72 sm:h-72 flex items-center justify-center"
          initial={{
            clipPath: "circle(0% at 50% 45%)",
            opacity: 0.15,
            scale: 1.055,
          }}
          animate={
            isRevealingOrBeyond
              ? {
                  clipPath: "circle(85% at 50% 50%)",
                  opacity: 1,
                  scale: 1,
                }
              : {
                  clipPath: "circle(0% at 50% 45%)",
                  opacity: 0.15,
                  scale: 1.055,
                }
          }
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            if (stage === "reveal") {
              setStage("tagline");
            }
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoSrc}
            alt="HOUSE OF REVA Official Crest"
            loading="eager"
            decoding="sync"
            fetchPriority="high"
            className="h-full w-full object-contain drop-shadow-[0_12px_28px_rgba(73,16,18,0.16)]"
          />
        </motion.div>

        {/* Subtle Tagline & Atelier Horizon Line */}
        <motion.div
          className="relative z-10 mt-4 flex flex-col items-center text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={
            isTaglineOrBeyond
              ? { opacity: 1, y: 0 }
              : { opacity: 0, y: 10 }
          }
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => {
            if (stage === "tagline") {
              setStage("exiting");
            }
          }}
        >
          <div className="mb-3 h-px w-16 bg-gradient-to-r from-transparent via-[#491012]/45 to-transparent" />
          <p className="font-serif text-[11px] sm:text-xs tracking-[0.36em] uppercase text-[#491012]">
            {tagline}
          </p>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export function CinematicIntro({
  tagline = "Handcrafted Couture · Silks of Heritage",
  logoSrc = "/brand/logo.png",
}: {
  tagline?: string;
  logoSrc?: string;
}) {
  const { isIntroActive, replayNonce, completeIntro } = useIntro();
  useIntroScrollLock(isIntroActive);

  return (
    <>
      {/* Pre-hydration SSR veil — visible ONLY while html[data-intro-active="true"] before JS mounts */}
      {!isIntroActive && (
        <div
          aria-hidden="true"
          className="reva-ssr-intro-guard fixed inset-0 z-[119] items-center justify-center px-5"
          style={{
            background:
              "radial-gradient(1100px 800px at 50% 38%, #FAF5F0 0%, #E4D4C7 42%, #D0BEB0 78%, #B8A594 100%)",
          }}
        >
          <div className="liquid-glass rounded-[2.25rem] px-10 py-12 flex items-center justify-center">
            <div className="w-52 h-52 sm:w-72 sm:h-72" />
          </div>
        </div>
      )}

      {isIntroActive && (
        <IntroSequence key={replayNonce} onDone={completeIntro} tagline={tagline} logoSrc={logoSrc} />
      )}
    </>
  );
}
