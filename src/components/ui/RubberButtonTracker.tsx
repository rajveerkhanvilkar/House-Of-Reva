"use client";

import { useEffect } from "react";

const RUBBER_SELECTOR = ".liquid-jelly";

interface SpringBody {
  el: HTMLElement;
  // Current animated physical values
  x: number;
  vx: number;
  y: number;
  vy: number;
  sx: number;
  vsx: number;
  sy: number;
  vsy: number;
  skx: number;
  vskx: number;
  sky: number;
  vsky: number;
  // Target state while pressed/dragged
  targetX: number;
  targetY: number;
  targetSx: number;
  targetSy: number;
  targetSkx: number;
  targetSky: number;
  // Lifecycle
  held: boolean;
  minImpulseUntil: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function applyBodyStyles(body: SpringBody) {
  const { el, x, y, sx, sy, skx, sky } = body;
  el.style.transition = "none";
  el.style.transform =
    `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) ` +
    `skew(${skx.toFixed(2)}deg, ${sky.toFixed(2)}deg) ` +
    `scale3d(${sx.toFixed(4)}, ${sy.toFixed(4)}, 1)`;
}

function clearBodyStyles(el: HTMLElement) {
  el.style.transition = "";
  el.style.transform = "";
}

/**
 * Unified 60fps coupled spring-physics & directional slime/jelly stretch controller.
 * Works uniformly across mobile touchscreens, tablets, and laptop/desktop pointers
 * without blocking vertical scrolling or distorting product photography.
 */
export function RubberButtonTracker() {
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const bodies = new Map<HTMLElement, SpringBody>();
    let activeEl: HTMLElement | null = null;
    let startX = 0;
    let startY = 0;
    let lastClientX = 0;
    let lastClientY = 0;
    let rafId = 0;
    let lastTime = 0;

    const ensureBody = (el: HTMLElement): SpringBody => {
      const existing = bodies.get(el);
      if (existing) return existing;
      const created: SpringBody = {
        el,
        x: 0,
        vx: 0,
        y: 0,
        vy: 0,
        sx: 1,
        vsx: 0,
        sy: 1,
        vsy: 0,
        skx: 0,
        vskx: 0,
        sky: 0,
        vsky: 0,
        targetX: 0,
        targetY: 0,
        targetSx: 1,
        targetSy: 1,
        targetSkx: 0,
        targetSky: 0,
        held: false,
        minImpulseUntil: 0,
      };
      bodies.set(el, created);
      return created;
    };

    const tick = (now: number) => {
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.032, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      bodies.forEach((b, el) => {
        if (!el.isConnected) {
          bodies.delete(el);
          return;
        }

        if (b.held || now < b.minImpulseUntil) {
          const follow = 1 - Math.exp(-36 * dt);
          b.x += (b.targetX - b.x) * follow;
          b.y += (b.targetY - b.y) * follow;
          b.sx += (b.targetSx - b.sx) * follow;
          b.sy += (b.targetSy - b.sy) * follow;
          b.skx += (b.targetSkx - b.skx) * follow;
          b.sky += (b.targetSky - b.sky) * follow;
          applyBodyStyles(b);
          return;
        }

        // Smooth 60fps gelatinous elastic rebound without frame drops
        const k = 360;
        const c = 17.5;

        const stepSpring = (pos: number, vel: number, rest: number): [number, number] => {
          const acc = -k * (pos - rest) - c * vel;
          const nextVel = vel + acc * dt;
          const nextPos = pos + nextVel * dt;
          return [nextPos, nextVel];
        };

        [b.x, b.vx] = stepSpring(b.x, b.vx, 0);
        [b.y, b.vy] = stepSpring(b.y, b.vy, 0);
        [b.sx, b.vsx] = stepSpring(b.sx, b.vsx, 1);
        [b.sy, b.vsy] = stepSpring(b.sy, b.vsy, 1);
        [b.skx, b.vskx] = stepSpring(b.skx, b.vskx, 0);
        [b.sky, b.vsky] = stepSpring(b.sky, b.vsky, 0);

        const maxErr = Math.max(
          Math.abs(b.x),
          Math.abs(b.y),
          Math.abs(b.sx - 1) * 180,
          Math.abs(b.sy - 1) * 180,
          Math.abs(b.skx),
          Math.abs(b.sky),
          Math.abs(b.vx) * 0.04,
          Math.abs(b.vy) * 0.04,
          Math.abs(b.vsx) * 4,
          Math.abs(b.vsy) * 4,
        );

        if (maxErr < 0.08) {
          clearBodyStyles(el);
          bodies.delete(el);
        } else {
          applyBodyStyles(b);
        }
      });

      if (bodies.size > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
        lastTime = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const updateDragTarget = (body: SpringBody, clientX: number, clientY: number) => {
      const dx = clientX - startX;
      const dy = clientY - startY;

      // Smooth asymptotic rubber-band resistance with pure GPU 2D slime-jelly stretch
      const pullX = Math.sign(dx) * 20 * Math.tanh(Math.abs(dx) / 52);
      const pullY = Math.sign(dy) * 16 * Math.tanh(Math.abs(dy) / 46);

      const pullMag = Math.hypot(dx, dy);
      const tension = Math.tanh(pullMag / 58);

      const horizWeight = (Math.abs(dx) + 6) / (Math.abs(dx) + Math.abs(dy) + 12);
      const vertWeight = 1 - horizWeight;

      const basePressSx = 1.072;
      const basePressSy = 0.902;

      const stretchX =
        basePressSx * (1 - vertWeight * 0.23 * tension) + horizWeight * 0.16 * tension;
      const stretchY =
        basePressSy * (1 - horizWeight * 0.09 * tension) + vertWeight * 0.34 * tension;

      body.targetX = pullX;
      body.targetY = pullY;
      body.targetSx = stretchX;
      body.targetSy = stretchY;
      body.targetSkx = clamp(dx * Math.sign(dy || 1) * 0.075, -5.2, 5.2);
      body.targetSky = clamp(dy * 0.045, -3.4, 3.4);
    };

    const releaseElement = (el: HTMLElement | null) => {
      if (!el) return;
      const body = bodies.get(el);
      if (!body) return;
      body.held = false;
      const signX = body.targetSx >= 1 ? 1 : -1;
      const signY = body.targetSy >= 1 ? 1 : -1;
      body.vsx += signX * 0.35;
      body.vsy += signY * 0.35;
      ensureLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest(RUBBER_SELECTOR) as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled) return;
      // Skip passive containers so page scroll never catches on static info boxes
      const tag = el.tagName;
      if (tag !== "BUTTON" && tag !== "A" && el.getAttribute("role") !== "button") {
        return;
      }

      if (activeEl && activeEl !== el) {
        releaseElement(activeEl);
      }

      startX = e.clientX;
      startY = e.clientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      activeEl = el;
      const body = ensureBody(el);
      body.held = true;
      body.minImpulseUntil = performance.now() + 55;

      updateDragTarget(body, e.clientX, e.clientY);
      body.sx = body.sx * 0.45 + body.targetSx * 0.55;
      body.sy = body.sy * 0.45 + body.targetSy * 0.55;
      applyBodyStyles(body);
      ensureLoop();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!activeEl) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      const dx = lastClientX - startX;
      const dy = lastClientY - startY;

      // On touch screens, yield immediately to vertical scrolling
      if (e.pointerType === "touch" && Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) * 1.1) {
        releaseElement(activeEl);
        activeEl = null;
        return;
      }

      const body = bodies.get(activeEl);
      if (!body) return;
      updateDragTarget(body, lastClientX, lastClientY);
      ensureLoop();
    };

    const handleRelease = () => {
      if (!activeEl) return;
      releaseElement(activeEl);
      activeEl = null;
    };

    const handleDragStart = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest(RUBBER_SELECTOR)) {
        e.preventDefault();
      }
    };

    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handleRelease, { passive: true });
    window.addEventListener("pointercancel", handleRelease, { passive: true });
    window.addEventListener("blur", handleRelease, { passive: true });
    window.addEventListener("dragstart", handleDragStart);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      bodies.forEach((_, el) => clearBodyStyles(el));
      bodies.clear();
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handleRelease);
      window.removeEventListener("pointercancel", handleRelease);
      window.removeEventListener("blur", handleRelease);
      window.removeEventListener("dragstart", handleDragStart);
    };
  }, []);

  return null;
}
