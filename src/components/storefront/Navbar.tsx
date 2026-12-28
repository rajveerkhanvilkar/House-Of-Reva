"use client";

import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Search, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface NavbarProps {
  onSearchClick?: () => void;
  logoSrc?: string;
  brandName?: string;
  brandSubtitle?: string;
  exploreLabel?: string;
}

const NAV_LINKS = [
  { label: "New Arrivals", href: "/#new-arrivals" },
  { label: "Collections", href: "/#collections" },
  { label: "Catalogue", href: "/#catalogue" },
  { label: "The Maison", href: "/#maison" },
  { label: "Atelier Contact", href: "/#contact" },
];

export function Navbar({
  onSearchClick,
  logoSrc,
  brandName = "HOUSE OF REVA",
  brandSubtitle = "Couture Atelier · Pune",
  exploreLabel = "Explore",
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuShellRef = useRef<HTMLDivElement | null>(null);
  const menuBackdropRef = useRef<HTMLDivElement | null>(null);

  const updateMenuCutouts = useCallback(() => {
    const shell = menuShellRef.current;
    const backdrop = menuBackdropRef.current;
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
      backdrop.style.removeProperty("-webkit-mask-image");
      backdrop.style.removeProperty("mask-image");
      return;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path fill="white" fill-rule="evenodd" d="M 0 0 H ${width} V ${height} H 0 Z ${cutouts.join(" ")}"/></svg>`;
    const maskUrl = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

    backdrop.style.setProperty("-webkit-mask-image", maskUrl);
    backdrop.style.setProperty("mask-image", maskUrl);
    backdrop.style.setProperty("-webkit-mask-size", "100% 100%");
    backdrop.style.setProperty("mask-size", "100% 100%");
    backdrop.style.setProperty("-webkit-mask-repeat", "no-repeat");
    backdrop.style.setProperty("mask-repeat", "no-repeat");
  }, []);

  useLayoutEffect(() => {
    if (!mobileOpen) return;

    updateMenuCutouts();
    const shell = menuShellRef.current;
    if (!shell) return;

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateMenuCutouts) : null;
    ro?.observe(shell);
    window.addEventListener("resize", updateMenuCutouts, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateMenuCutouts);
    };
  }, [mobileOpen, exploreLabel, updateMenuCutouts]);

  return (
    <header className="fixed top-2 sm:top-3.5 lg:top-5 inset-x-0 z-40 px-2.5 sm:px-5 lg:px-6 pointer-events-none">
      <nav
        aria-label="Primary Navigation"
        className="liquid-glass-nav pointer-events-auto mx-auto flex max-w-7xl items-center justify-between rounded-full px-3 py-1.5 sm:px-5 sm:py-2 lg:px-6 lg:py-2.5 overflow-clip"
      >
        <Link
          href="/"
          className="relative z-10 flex items-center gap-2 sm:gap-2.5 lg:gap-3 group min-w-0"
          aria-label="HOUSE OF REVA Home"
        >
          <BrandLogo
            variant="transparent"
            size="sm"
            src={logoSrc}
            className="h-7 w-7 sm:h-9 sm:w-9 lg:h-11 lg:w-11 shrink-0 transition-transform duration-500 group-hover:scale-105"
          />
          <div className="flex flex-col leading-none min-w-0">
            <span className="font-serif text-[13px] sm:text-base lg:text-lg font-bold tracking-[0.12em] sm:tracking-[0.16em] lg:tracking-[0.18em] text-[#3A0706] [text-shadow:0_1px_10px_rgba(255,244,210,0.85)] truncate">
              {brandName}
            </span>
            <span className="hidden sm:block text-[8px] lg:text-[9px] font-medium tracking-[0.28em] lg:tracking-[0.34em] uppercase text-[#5E1D1E] mt-0.5">
              {brandSubtitle}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <ul className="relative z-10 hidden lg:flex items-center gap-5 xl:gap-6">
          {NAV_LINKS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="liquid-jelly inline-block rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#3A0706] [text-shadow:0_1px_8px_rgba(255,244,210,0.75)] hover:bg-[#F5D882]/26 transition-colors duration-300"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Right Controls (No public admin link) */}
        <div className="relative z-10 flex items-center gap-1.5 sm:gap-2">
          {onSearchClick ? (
            <button
              type="button"
              onClick={onSearchClick}
              aria-label="Search Catalogue"
              className="liquid-glass-nav-pill liquid-jelly inline-flex h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
            >
              <Search className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          ) : (
            <Link
              href="/#catalogue"
              aria-label="Browse Catalogue"
              className="liquid-glass-nav-pill liquid-jelly inline-flex h-8 w-8 sm:h-9 sm:w-9 lg:h-10 lg:w-10 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0]"
            >
              <Search className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Link>
          )}

          <Link
            href="/#catalogue"
            className="liquid-glass-dark liquid-jelly hidden sm:inline-flex items-center rounded-full px-4 py-1.5 lg:px-5 lg:py-2 text-[10px] lg:text-[11px] font-medium uppercase tracking-[0.18em] text-[#FAF5F0]"
          >
            <span className="relative z-10">{exploreLabel}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close Menu" : "Open Menu"}
            aria-expanded={mobileOpen}
            className="liquid-glass-nav-pill liquid-jelly inline-flex lg:hidden h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[#491012] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            ) : (
              <Menu className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
            )}
          </button>
        </div>
      </nav>

      {/* Mobile Optical Watery Glass Drawer — outer motion wrapper keeps scale/overflow off iOS WebKit backdrop layer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden"
          >
            <div
              ref={menuShellRef}
              className="liquid-glass-nav-menu-shell relative pointer-events-auto mx-auto mt-2.5 max-w-7xl rounded-[2rem] p-4 overflow-clip"
            >
              <div
                ref={menuBackdropRef}
                aria-hidden="true"
                className="liquid-glass-nav-menu pointer-events-none rounded-[inherit]"
              />
              <ul className="relative z-10 flex flex-col gap-2">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="liquid-glass-nav-menu-btn liquid-glass-nav-pill liquid-jelly block rounded-2xl px-4 py-3 text-center sm:text-left text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#320505] [text-shadow:0_1px_10px_rgba(255,244,206,0.90)]"
                    >
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  </li>
                ))}
                <li className="pt-1 sm:hidden">
                  <Link
                    href="/#catalogue"
                    onClick={() => setMobileOpen(false)}
                    className="liquid-glass-nav-menu-btn liquid-glass-nav-pill liquid-jelly flex w-full items-center justify-center rounded-2xl px-4 py-3 text-xs font-bold uppercase tracking-[0.2em] text-[#320505] [text-shadow:0_1px_10px_rgba(255,244,206,0.90)]"
                  >
                    <span className="relative z-10">{exploreLabel} Collection</span>
                  </Link>
                </li>
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
