"use client";

import { useCallback, useLayoutEffect, type RefObject } from "react";

/**
 * Synchronously punches rounded-pill cutout holes out of a `.liquid-glass-nav-menu`
 * backdrop layer directly behind every visible `.liquid-glass-nav-menu-btn` so the
 * outer menu box retains its 5px frosted blur while the areas directly behind buttons
 * show their own subtle 1.3px magnifying lens immediately on the very first painted frame.
 */
export function useMenuBackdropCutouts(
  isOpen: boolean,
  shellRef: RefObject<HTMLDivElement | null>,
  backdropRef: RefObject<HTMLDivElement | null>,
  recomputeKey?: string | number | boolean,
) {
  const updateCutouts = useCallback(() => {
    const shell = shellRef.current;
    const backdrop = backdropRef.current;
    if (!shell || !backdrop) return;

    const width = shell.clientWidth;
    const height = shell.clientHeight;
    if (width <= 0 || height <= 0) return;

    const buttons = Array.from(
      shell.querySelectorAll<HTMLElement>(".liquid-glass-nav-menu-btn"),
    );
    const cutouts: string[] = [];

    for (const btn of buttons) {
      const w = btn.offsetWidth;
      const h = btn.offsetHeight;
      if (w <= 0 || h <= 0) continue;

      let x = 0;
      let y = 0;
      let cur: HTMLElement | null = btn;
      while (cur && cur !== shell && shell.contains(cur)) {
        x += cur.offsetLeft;
        y += cur.offsetTop;
        cur = cur.offsetParent as HTMLElement | null;
      }

      const radius = Number.parseFloat(getComputedStyle(btn).borderTopLeftRadius) || 16;
      const rx = Math.min(radius, w / 2, h / 2);
      const x1 = x.toFixed(1);
      const y1 = y.toFixed(1);
      const x2 = (x + w).toFixed(1);
      const y2 = (y + h).toFixed(1);
      const xr1 = (x + rx).toFixed(1);
      const xr2 = (x + w - rx).toFixed(1);
      const yr1 = (y + rx).toFixed(1);
      const yr2 = (y + h - rx).toFixed(1);
      const r = rx.toFixed(1);

      cutouts.push(
        `M ${xr1} ${y1} H ${xr2} A ${r} ${r} 0 0 1 ${x2} ${yr1} V ${yr2} A ${r} ${r} 0 0 1 ${xr2} ${y2} H ${xr1} A ${r} ${r} 0 0 1 ${x1} ${yr2} V ${yr1} A ${r} ${r} 0 0 1 ${xr1} ${y1} Z`,
      );
    }

    if (cutouts.length === 0) {
      backdrop.style.removeProperty("clip-path");
      backdrop.style.removeProperty("-webkit-clip-path");
      backdrop.style.removeProperty("-webkit-mask-image");
      backdrop.style.removeProperty("mask-image");
      return;
    }

    const pathD = `M 0 0 H ${width} V ${height} H 0 Z ${cutouts.join(" ")}`;
    const supportsClipPath =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("clip-path", 'path(evenodd, "M 0 0 H 10 V 10 H 0 Z")');

    if (supportsClipPath) {
      const clipValue = `path(evenodd, "${pathD}")`;
      backdrop.style.setProperty("clip-path", clipValue);
      backdrop.style.setProperty("-webkit-clip-path", clipValue);
      backdrop.style.removeProperty("-webkit-mask-image");
      backdrop.style.removeProperty("mask-image");
      return;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path fill="white" fill-rule="evenodd" d="${pathD}"/></svg>`;
    const maskUrl = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

    backdrop.style.setProperty("-webkit-mask-image", maskUrl);
    backdrop.style.setProperty("mask-image", maskUrl);
    backdrop.style.setProperty("-webkit-mask-size", "100% 100%");
    backdrop.style.setProperty("mask-size", "100% 100%");
    backdrop.style.setProperty("-webkit-mask-repeat", "no-repeat");
    backdrop.style.setProperty("mask-repeat", "no-repeat");
  }, [shellRef, backdropRef]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    updateCutouts();
    const shell = shellRef.current;
    if (!shell) return;

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateCutouts) : null;
    ro?.observe(shell);
    window.addEventListener("resize", updateCutouts, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateCutouts);
    };
  }, [isOpen, recomputeKey, shellRef, updateCutouts]);
}
