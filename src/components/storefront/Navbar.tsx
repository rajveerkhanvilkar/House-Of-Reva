"use client";

import React, { useEffect, useRef, useState } from "react";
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
  const navRef = useRef<HTMLElement>(null);

  // Scroll-driven specular reflection sweep for iOS / touch viewports without pointer hover
  useEffect(() => {
    const canHoverFine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (canHoverFine || reducedMotion) return;

    let rafId = 0;
    const updateNavGlint = () => {
      rafId = 0;
      const el = navRef.current;
      if (!el) return;
      const pct = 22 + ((window.scrollY * 0.14) % 56);
      el.style.setProperty("--mx", `${pct.toFixed(1)}%`);
      el.style.setProperty("--my", "22%");
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateNavGlint);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header className="fixed top-2 sm:top-3.5 lg:top-5 inset-x-0 z-40 px-2.5 sm:px-5 lg:px-6 pointer-events-none">
      <nav
        ref={navRef}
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
            <div className="liquid-glass-nav-menu pointer-events-auto mx-auto mt-2.5 max-w-7xl rounded-[2rem] p-4 overflow-clip">
              <ul className="relative z-10 flex flex-col gap-2">
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="liquid-glass-nav-pill liquid-jelly block rounded-2xl px-4 py-3 text-center sm:text-left text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#320505] [text-shadow:0_1px_10px_rgba(255,244,206,0.90)]"
                    >
                      <span className="relative z-10">{item.label}</span>
                    </Link>
                  </li>
                ))}
                <li className="pt-1 sm:hidden">
                  <Link
                    href="/#catalogue"
                    onClick={() => setMobileOpen(false)}
                    className="liquid-glass-dark liquid-jelly flex w-full items-center justify-center rounded-2xl px-4 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#FAF5F0]"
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
