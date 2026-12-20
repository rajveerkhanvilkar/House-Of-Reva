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
  rx: number;
  vrx: number;
  ry: number;
  vry: number;
  // Target state while pressed/dragged
  targetX: number;
  targetY: number;
  targetSx: number;
  targetSy: number;
  targetSkx: number;
  targetSky: number;
  targetRx: number;
  targetRy: number;
  // Lifecycle
  held: boolean;
  minImpulseUntil: number;
  originX: number;
  originY: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function applyBodyStyles(body: SpringBody) {
  const { el, x, y, sx, sy, skx, sky, rx, ry, originX, originY, held } = body;
  el.style.transition = "none";
  el.style.transformOrigin = `${originX.toFixed(1)}% ${originY.toFixed(1)}%`;
  el.style.transform =
    `perspective(540px) ` +
    `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) ` +
    `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) ` +
    `skew(${skx.toFixed(2)}deg, ${sky.toFixed(2)}deg) ` +
    `scale3d(${sx.toFixed(4)}, ${sy.toFixed(4)}, 1)`;
  el.style.filter = held ? "brightness(1.09)" : "";
}

function clearBodyStyles(el: HTMLElement) {
  el.style.transition = "";
  el.style.transformOrigin = "";
  el.style.transform = "";
  el.style.filter = "";
  el.style.removeProperty("--glass-glow");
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
    let startOriginX = 50;
    let startOriginY = 50;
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
        rx: 0,
        vrx: 0,
        ry: 0,
        vry: 0,
        targetX: 0,
        targetY: 0,
        targetSx: 1,
        targetSy: 1,
        targetSkx: 0,
        targetSky: 0,
        targetRx: 0,
        targetRy: 0,
        held: false,
        minImpulseUntil: 0,
        originX: 50,
        originY: 50,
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
          // Fast responsive viscoelastic tracking while finger/mouse pulls the droplet
          const follow = 1 - Math.exp(-34 * dt);
          b.x += (b.targetX - b.x) * follow;
          b.y += (b.targetY - b.y) * follow;
          b.sx += (b.targetSx - b.sx) * follow;
          b.sy += (b.targetSy - b.sy) * follow;
          b.skx += (b.targetSkx - b.skx) * follow;
          b.sky += (b.targetSky - b.sky) * follow;
          b.rx += (b.targetRx - b.rx) * follow;
          b.ry += (b.targetRy - b.ry) * follow;
          applyBodyStyles(b);
          return;
        }

        // Under-damped multi-bounce gelatinous / slime spring return (zeta ~ 0.36)
        const k = 290;
        const c = 12.5;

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
        [b.rx, b.vrx] = stepSpring(b.rx, b.vrx, 0);
        [b.ry, b.vry] = stepSpring(b.ry, b.vry, 0);

        const maxErr = Math.max(
          Math.abs(b.x),
          Math.abs(b.y),
          Math.abs(b.sx - 1) * 180,
          Math.abs(b.sy - 1) * 180,
          Math.abs(b.skx),
          Math.abs(b.sky),
          Math.abs(b.rx),
          Math.abs(b.ry),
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

    const updateSpecularLight = (el: HTMLElement, rect: DOMRect, clientX: number, clientY: number) => {
      const mx = clamp(((clientX - rect.left) / Math.max(1, rect.width)) * 100, 0, 100);
      const my = clamp(((clientY - rect.top) / Math.max(1, rect.height)) * 100, 0, 100);
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const angleDeg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
      el.style.setProperty("--mx", `${mx.toFixed(1)}%`);
      el.style.setProperty("--my", `${my.toFixed(1)}%`);
      el.style.setProperty("--glass-angle", `${angleDeg.toFixed(1)}deg`);
      el.style.setProperty("--glass-glow", "1");
    };

    const updateDragTarget = (body: SpringBody, clientX: number, clientY: number) => {
      const dx = clientX - startX;
      const dy = clientY - startY;
      const rect = body.el.getBoundingClientRect();

      // Smooth asymptotic rubber-band resistance (pulls effortlessly then gently tightens)
      const pullX = Math.sign(dx) * 20 * Math.tanh(Math.abs(dx) / 52);
      const pullY = Math.sign(dy) * 16 * Math.tanh(Math.abs(dy) / 46);

      const pullMag = Math.hypot(dx, dy);
      const tension = Math.tanh(pullMag / 58);

      // Weight horizontal vs vertical dominance so pulling up/down stretches vertically
      // and pulling left/right stretches horizontally, conserving 2D droplet volume
      const horizWeight = (Math.abs(dx) + 6) / (Math.abs(dx) + Math.abs(dy) + 12);
      const vertWeight = 1 - horizWeight;

      const basePressSx = 1.072;
      const basePressSy = 0.902;

      const stretchX =
        basePressSx * (1 - vertWeight * 0.23 * tension) + horizWeight * 0.16 * tension;
      const stretchY =
        basePressSy * (1 - horizWeight * 0.09 * tension) + vertWeight * 0.34 * tension;

      // Anchor transform-origin slightly opposite pull direction like slime clinging to glass
      body.originX = clamp(startOriginX - pullX * 1.4, 15, 85);
      body.originY = clamp(startOriginY - pullY * 1.5, 15, 85);

      body.targetX = pullX;
      body.targetY = pullY;
      body.targetSx = stretchX;
      body.targetSy = stretchY;
      body.targetSkx = clamp((dx * Math.sign(dy || 1)) * 0.075, -5.2, 5.2);
      body.targetSky = clamp(dy * 0.045, -3.4, 3.4);

      const nx = clamp((clientX - rect.left) / Math.max(1, rect.width) - 0.5, -0.5, 0.5);
      const ny = clamp((clientY - rect.top) / Math.max(1, rect.height) - 0.5, -0.5, 0.5);
      body.targetRy = nx * 9;
      body.targetRx = -ny * 8;

      updateSpecularLight(body.el, rect, clientX, clientY);
    };

    const releaseElement = (el: HTMLElement | null) => {
      if (!el) return;
      const body = bodies.get(el);
      if (!body) return;
      body.held = false;
      // Add subtle elastic snap-back impulse velocity so even zero-drag taps wobble cleanly
      const signX = body.targetSx >= 1 ? 1 : -1;
      const signY = body.targetSy >= 1 ? 1 : -1;
      body.vsx += signX * 0.45;
      body.vsy += signY * 0.45;
      el.style.filter = "";
      el.style.removeProperty("--glass-glow");
      ensureLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest(RUBBER_SELECTOR) as HTMLElement | null;
      if (!el || (el as HTMLButtonElement).disabled) return;

      if (activeEl && activeEl !== el) {
        releaseElement(activeEl);
      }

      const rect = el.getBoundingClientRect();
      startX = e.clientX;
      startY = e.clientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      const relX = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const relY = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      startOriginX = 25 + relX * 50;
      startOriginY = 25 + relY * 50;

      activeEl = el;
      const body = ensureBody(el);
      body.held = true;
      body.minImpulseUntil = performance.now() + 68;

      updateDragTarget(body, e.clientX, e.clientY);
      // Immediate tactile dip on first frame so tap feedback never feels delayed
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

      // On touch screens, if the user is scrolling vertically, release cleanly to avoid fighting scroll
      if (e.pointerType === "touch" && Math.abs(dy) > 46 && Math.abs(dy) > Math.abs(dx) * 1.45) {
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
