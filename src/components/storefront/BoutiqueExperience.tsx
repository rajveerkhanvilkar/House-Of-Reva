"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserCheck,
  X,
} from "lucide-react";
import type { PriceSortOrder, Product } from "@/types/product";
import {
  LANDING_MEDIA_DOC,
  PRODUCTS_COLLECTION,
  SITE_CONFIG_COLLECTION,
  SITE_COPY_DOC,
} from "@/lib/firebase/config";
import { PRODUCT_CATEGORIES } from "@/lib/theme";
import {
  SITE_MEDIA_SLOTS,
  getDefaultSiteMedia,
  type SiteMediaMap,
  type SiteMediaSlotKey,
} from "@/lib/site-media-config";
import {
  SITE_COPY_FIELDS,
  getDefaultSiteCopy,
  type SiteCopyMap,
} from "@/lib/site-copy-config";
import { formatInr } from "@/lib/format";
import { useIntro } from "@/components/intro/IntroContext";
import { CinematicIntro } from "@/components/intro/CinematicIntro";
import { Navbar } from "@/components/storefront/Navbar";
import { ProductDetailModal } from "@/components/storefront/ProductDetailModal";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { GPayModalButton } from "@/components/ui/GPayModalButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { WaterCaustics, WaterHorizonDivider } from "@/components/ui/WaterCaustics";

interface BoutiqueExperienceProps {
  initialProducts: Product[];
  isBackendConfigured: boolean;
  useFirebaseRealtime?: boolean;
  boutiqueEmail: string;
  boutiqueWhatsapp: string;
  boutiquePhoneDisplay: string;
  boutiqueContactName: string;
  boutiqueCity: string;
  siteMedia?: SiteMediaMap;
  siteCopy?: SiteCopyMap;
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export function BoutiqueExperience({
  initialProducts,
  isBackendConfigured,
  useFirebaseRealtime = false,
  boutiqueEmail,
  boutiqueWhatsapp,
  boutiquePhoneDisplay,
  boutiqueContactName,
  boutiqueCity,
  siteMedia,
  siteCopy,
}: BoutiqueExperienceProps) {
  const [realtimeProducts, setRealtimeProducts] = useState<Product[] | null>(null);
  const [realtimeSiteMedia, setRealtimeSiteMedia] = useState<SiteMediaMap | null>(null);
  const [realtimeSiteCopy, setRealtimeSiteCopy] = useState<SiteCopyMap | null>(null);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  const liveProducts = useMemo(
    () => realtimeProducts ?? initialProducts,
    [realtimeProducts, initialProducts],
  );
  const media = useMemo(
    () => realtimeSiteMedia ?? siteMedia ?? getDefaultSiteMedia(),
    [realtimeSiteMedia, siteMedia],
  );
  const copy = useMemo(() => {
    if (realtimeSiteCopy) return realtimeSiteCopy;
    if (siteCopy) return siteCopy;
    return getDefaultSiteCopy({
      contact_email: boutiqueEmail,
      contact_whatsapp: boutiqueWhatsapp,
      contact_phone_display: boutiquePhoneDisplay,
      contact_name: boutiqueContactName,
      contact_city: boutiqueCity,
    });
  }, [
    realtimeSiteCopy,
    siteCopy,
    boutiqueEmail,
    boutiqueWhatsapp,
    boutiquePhoneDisplay,
    boutiqueContactName,
    boutiqueCity,
  ]);

  // Real-time Firestore listener loaded dynamically after first paint so mobile bundle loads faster
  useEffect(() => {
    let active = true;
    let cleanupRemote: (() => void) | null = null;

    if (useFirebaseRealtime) {
      void (async () => {
        try {
          const [{ collection, doc, onSnapshot, query, where }, { getFirebaseClientDb }] =
            await Promise.all([import("firebase/firestore"), import("@/lib/firebase/client")]);

          if (!active) return;
          const db = getFirebaseClientDb();
          if (!db) return;

          const productsQuery = query(
            collection(db, PRODUCTS_COLLECTION),
            where("is_published", "==", true),
          );

          const unsubProducts = onSnapshot(
            productsQuery,
            (snap) => {
              const items: Product[] = snap.docs
                .map((docSnap) => {
                  const row = docSnap.data() as Record<string, unknown>;
                  return {
                    id: docSnap.id,
                    name: String(row.name ?? ""),
                    price: Number(row.price ?? 0),
                    description: String(row.description ?? ""),
                    image_url: String(row.image_url ?? ""),
                    image_path: typeof row.image_path === "string" ? row.image_path : null,
                    category: String(row.category ?? "Sarees"),
                    is_published: Boolean(row.is_published),
                    created_at: String(row.created_at ?? new Date().toISOString()),
                    updated_at: String(row.updated_at ?? new Date().toISOString()),
                  };
                })
                .sort(
                  (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
                );

              setRealtimeProducts(items);
              setActiveProduct((prev) =>
                prev ? items.find((item) => item.id === prev.id) ?? null : null,
              );
            },
            () => {
              // Retain SSR products cleanly if client rules disallow snapshot
            },
          );

          const unsubMedia = onSnapshot(
            doc(db, SITE_CONFIG_COLLECTION, LANDING_MEDIA_DOC),
            (docSnap) => {
              const defaults = getDefaultSiteMedia();
              if (!docSnap.exists()) {
                setRealtimeSiteMedia(defaults);
                return;
              }
              const customSlots =
                (docSnap.data()?.customSlots as
                  | Partial<Record<SiteMediaSlotKey, { url?: string }>>
                  | undefined) ?? {};
              const merged: SiteMediaMap = { ...defaults };
              for (const meta of SITE_MEDIA_SLOTS) {
                const customUrl = customSlots[meta.key]?.url;
                if (typeof customUrl === "string" && customUrl.length > 0) {
                  merged[meta.key] = customUrl;
                }
              }
              setRealtimeSiteMedia(merged);
            },
            () => {
              // Retain SSR media cleanly
            },
          );

          const unsubCopy = onSnapshot(
            doc(db, SITE_CONFIG_COLLECTION, SITE_COPY_DOC),
            (docSnap) => {
              const base = siteCopy ?? getDefaultSiteCopy();
              if (!docSnap.exists()) {
                setRealtimeSiteCopy(base);
                return;
              }
              const rawValues =
                (docSnap.data()?.values as Record<string, unknown> | undefined) ?? {};
              const merged: SiteCopyMap = { ...base };
              for (const field of SITE_COPY_FIELDS) {
                const val = rawValues[field.key];
                if (typeof val === "string" && val.trim().length > 0) {
                  merged[field.key] = val.trim();
                }
              }
              setRealtimeSiteCopy(merged);
            },
            () => {
              // Retain SSR copy cleanly
            },
          );

          cleanupRemote = () => {
            unsubProducts();
            unsubMedia();
            unsubCopy();
          };
        } catch {
          // Ignore lazy Firebase SDK failure and retain cached SSR content
        }
      })();

      return () => {
        active = false;
        cleanupRemote?.();
      };
    }

    // Focus/visibility refresh when Firebase client keys aren't set yet
    const refreshLocal = async () => {
      try {
        const [prodRes, mediaRes, copyRes] = await Promise.all([
          fetch("/api/products", { cache: "no-store" }),
          fetch("/api/site-media", { cache: "no-store" }),
          fetch("/api/site-copy", { cache: "no-store" }),
        ]);
        if (prodRes.ok) {
          const pData = (await prodRes.json()) as { products?: Product[] };
          if (Array.isArray(pData.products)) {
            setRealtimeProducts(pData.products);
            setActiveProduct((prev) =>
              prev ? pData.products!.find((item) => item.id === prev.id) ?? null : null,
            );
          }
        }
        if (mediaRes.ok) {
          const mData = (await mediaRes.json()) as { slots?: SiteMediaMap };
          if (mData.slots) {
            setRealtimeSiteMedia(mData.slots);
          }
        }
        if (copyRes.ok) {
          const cData = (await copyRes.json()) as { values?: SiteCopyMap };
          if (cData.values) {
            setRealtimeSiteCopy(cData.values);
          }
        }
      } catch {
        // Ignore offline errors
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshLocal();
      }
    };
    window.addEventListener("focus", refreshLocal);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", refreshLocal);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [useFirebaseRealtime, siteCopy]);

  const featuredCollections = useMemo(
    () => [
      {
        title: copy.collection_1_title,
        subtitle: copy.collection_1_subtitle,
        category: "Sarees",
        image: media.collection_silk,
      },
      {
        title: copy.collection_2_title,
        subtitle: copy.collection_2_subtitle,
        category: "Bridal Couture",
        image: media.collection_bridal,
      },
      {
        title: copy.collection_3_title,
        subtitle: copy.collection_3_subtitle,
        category: "Anarkalis",
        image: media.collection_anarkali,
      },
    ],
    [media, copy],
  );
  const { hasRevealedHomepage, replayIntro } = useIntro();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [sortOrder, setSortOrder] = useState<PriceSortOrder>("newest");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const newArrivals = useMemo(() => liveProducts.slice(0, 4), [liveProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = liveProducts;

    if (selectedCategory !== "All") {
      list = list.filter(
        (item) => item.category.toLowerCase() === selectedCategory.toLowerCase(),
      );
    }

    if (q) {
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      );
    }

    if (sortOrder === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortOrder === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [liveProducts, searchQuery, selectedCategory, sortOrder]);

  const scrollToCatalogue = (category?: string) => {
    if (category) {
      setSelectedCategory(category);
    }
    const el = document.getElementById("catalogue");
    el?.scrollIntoView({ behavior: "smooth" });
  };

  const focusCatalogueSearch = () => {
    scrollToCatalogue();
    window.setTimeout(() => searchInputRef.current?.focus(), 450);
  };

  const activeEmail = copy.contact_email || boutiqueEmail;
  const activeWhatsapp = copy.contact_whatsapp || boutiqueWhatsapp;
  const activePhoneDisplay = copy.contact_phone_display || boutiquePhoneDisplay;
  const activeContactName = copy.contact_name || boutiqueContactName;
  const activeCity = copy.contact_city || boutiqueCity;

  const whatsappDigits = activeWhatsapp.replace(/[^0-9]/g, "");
  const conciergeWhatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Namaste ${activeContactName} (${copy.brand_name}, ${activeCity}), I would like to book a private couture consultation.`,
      )}`
    : `mailto:${activeEmail}`;

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <CinematicIntro tagline={copy.intro_tagline} logoSrc={media.brand_logo} />
      <WaterCaustics />

      <Navbar
        onSearchClick={focusCatalogueSearch}
        logoSrc={media.brand_logo}
        brandName={copy.brand_name}
        brandSubtitle={copy.brand_subtitle}
        exploreLabel={copy.nav_explore_label}
      />

      <motion.main
        initial={false}
        animate={hasRevealedHomepage ? { opacity: 1, y: 0 } : { opacity: 0.96, y: 8 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10"
      >
        {/* 1. EDITORIAL FASHION HERO SECTION */}
        <section className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-34 lg:pt-36 pb-14 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left space-y-5 sm:space-y-6">
              <div className="liquid-glass liquid-jelly inline-flex max-w-full items-center gap-2 sm:gap-2.5 rounded-full px-3.5 sm:px-4 py-1.5">
                <span className="relative z-10 h-1.5 w-1.5 sm:h-2 sm:w-2 shrink-0 rounded-full bg-[#491012]" />
                <span className="relative z-10 text-[9.5px] sm:text-[11px] font-medium uppercase tracking-[0.14em] sm:tracking-[0.24em] text-[#491012] leading-snug">
                  {copy.hero_badge}
                </span>
              </div>

              <h1
                data-testid="hero-headline"
                className="font-serif text-[2.25rem] sm:text-6xl lg:text-[4.25rem] font-semibold leading-[1.08] tracking-[-0.015em] text-[#3A0706]"
              >
                <span className="block">{copy.hero_headline_line1}</span>
                <span className="block">{copy.hero_headline_line2}</span>
              </h1>

              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-[#491012]/85">
                {copy.hero_description}
              </p>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row justify-center lg:justify-start items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
                <LiquidGlassButton
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => scrollToCatalogue()}
                >
                  {copy.hero_primary_cta}
                  <ArrowRight className="h-4 w-4" />
                </LiquidGlassButton>

                <LiquidGlassButton
                  variant="glass"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => {
                    document.getElementById("maison")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {copy.hero_secondary_cta}
                </LiquidGlassButton>
              </div>

              {/* Authentic Silk Crest Accent Card */}
              <div className="liquid-glass liquid-jelly w-full max-w-md inline-flex items-center gap-3.5 sm:gap-4 rounded-3xl p-3.5 sm:p-4 text-left">
                <BrandLogo
                  variant="silk"
                  size="md"
                  src={media.hero_crest}
                  className="relative z-10 h-12 w-12 sm:h-14 sm:w-14 shrink-0 border border-[#FAF5F0]/70"
                />
                <div className="relative z-10 min-w-0">
                  <p className="font-serif text-sm sm:text-base font-semibold tracking-wide text-[#3A0706]">
                    {copy.hero_crest_title}
                  </p>
                  <p className="text-xs text-[#682A29] leading-snug">
                    {copy.hero_crest_subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Fashion Photography inside Optical Convex Glass Frame */}
            <div className="lg:col-span-6">
              <div className="liquid-glass liquid-glass-refract relative rounded-[2.5rem] p-3.5 sm:p-4 overflow-hidden">
                <div className="relative z-10 aspect-[3/4] w-full overflow-hidden rounded-[1.85rem] bg-[#D0BEB0]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={media.hero_image}
                    alt="HOUSE OF REVA Oxblood Silk Couture Saree Editorial"
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    className="h-full w-full object-cover object-top"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A0706]/55 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6">
                    <div className="liquid-glass liquid-jelly rounded-3xl px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3">
                      <div className="relative z-10 min-w-0">
                        <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#FAF5F0] drop-shadow-sm">
                          {copy.hero_muse_eyebrow}
                        </p>
                        <p className="font-serif text-base sm:text-lg font-semibold text-[#FAF5F0] drop-shadow-sm truncate">
                          {copy.hero_muse_title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToCatalogue("Sarees")}
                        className="liquid-glass-dark liquid-jelly relative z-10 shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#FAF5F0] cursor-pointer"
                        aria-label="Explore Sarees Collection"
                      >
                        <ArrowRight className="relative z-10 h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <WaterHorizonDivider />

        {/* 2. NEW ARRIVALS */}
        <section
          id="new-arrivals"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#682A29]">
                {copy.arrivals_eyebrow}
              </p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-4xl font-semibold text-[#3A0706]">
                {copy.arrivals_title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => scrollToCatalogue("All")}
              className="liquid-glass-subtle liquid-jelly self-start sm:self-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.2em] text-[#491012] cursor-pointer"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                {copy.arrivals_cta} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>

          {newArrivals.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {newArrivals.map((product) => (
                <article
                  key={product.id}
                  className="liquid-glass liquid-glass-refract group rounded-[2rem] p-3.5 flex flex-col"
                >
                  <ProductImageFrame src={product.image_url} alt={product.name}>
                    <span className="liquid-glass-dark absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 text-[8px] sm:text-[8.5px] font-medium uppercase tracking-[0.14em] text-[#FAF5F0]">
                      New
                    </span>
                  </ProductImageFrame>

                  <div className="relative z-10 mt-4 flex-1 flex flex-col justify-between px-1">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-[#682A29]">
                        {product.category}
                      </p>
                      <h3 className="mt-1 font-serif text-xl font-semibold text-[#3A0706] line-clamp-1">
                        {product.name}
                      </h3>
                      <p className="mt-1 font-serif text-lg font-semibold tabular-nums text-[#491012]">
                        {formatInr(product.price)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveProduct(product)}
                      className="liquid-glass-subtle liquid-jelly mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                    >
                      <span className="relative z-10">View Details</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="liquid-glass liquid-glass-refract rounded-[2.25rem] p-8 sm:p-12 text-center">
              <BrandLogo
                variant="transparent"
                size="sm"
                src={media.brand_logo}
                className="relative z-10 mx-auto h-12 w-12 opacity-85"
              />
              <h3 className="relative z-10 mt-3 font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
                {copy.arrivals_empty_title}
              </h3>
              <p className="relative z-10 mx-auto mt-2 max-w-lg text-sm text-[#491012]/85 leading-relaxed">
                {isBackendConfigured
                  ? copy.arrivals_empty_subtitle
                  : "Connect your House of Reva Firebase keys in .env.local to publish dresses straight from Firebase."}
              </p>
            </div>
          )}
        </section>

        {/* 3. FEATURED COLLECTIONS */}
        <section
          id="collections"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
        >
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#682A29]">
              {copy.collections_eyebrow}
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-5xl font-semibold text-[#3A0706]">
              {copy.collections_title}
            </h2>
          </div>

          <div className="mx-auto max-w-md md:max-w-none grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 lg:gap-7">
            {featuredCollections.map((col) => (
              <button
                key={col.title}
                type="button"
                onClick={() => scrollToCatalogue(col.category)}
                className="liquid-glass liquid-glass-refract group relative overflow-hidden rounded-[2.25rem] p-3 text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="relative z-10 aspect-[3/4] w-full overflow-hidden rounded-[1.65rem] bg-[#D0BEB0]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={col.image}
                    alt={col.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A0706]/80 via-[#3A0706]/15 to-transparent"
                  />
                  <div className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5 text-[#FAF5F0]">
                    <p className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#E4D4C7]">
                      {copy.collection_card_eyebrow}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-semibold">{col.title}</h3>
                    <p className="mt-1 text-xs text-[#FAF5F0]/85 line-clamp-2">{col.subtitle}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <WaterHorizonDivider />

        {/* 4. FEATURED PRODUCTS & INTERACTIVE CATALOGUE */}
        <section
          id="catalogue"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#682A29]">
                {copy.catalogue_eyebrow}
              </p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-5xl font-semibold text-[#3A0706]">
                {copy.catalogue_title}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[#682A29]">
              Showing{" "}
              <span className="font-semibold text-[#3A0706]">{filteredProducts.length}</span>{" "}
              published {filteredProducts.length === 1 ? "creation" : "creations"}
            </p>
          </div>

          {/* Search, Category Filter & Optical Liquid Glass Sort Dropdown */}
          <div className="liquid-glass rounded-[2rem] p-4 sm:p-5 mb-8 space-y-4 overflow-visible z-20">
            <div className="relative z-30 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_15.5rem] gap-3 items-center">
              <div className="relative w-full h-11">
                <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#682A29] z-10" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.catalogue_search_placeholder}
                  aria-label="Search published dresses"
                  className="liquid-glass-subtle w-full h-11 min-h-[44px] rounded-full pl-11 pr-10 text-sm text-[#3A0706] placeholder:text-[#682A29]/75 focus:outline-none focus:ring-2 focus:ring-[#491012]/30"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#682A29] hover:text-[#491012] cursor-pointer z-10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <LiquidGlassSelect
                value={sortOrder}
                onChange={(val) => setSortOrder(val as PriceSortOrder)}
                options={SORT_OPTIONS}
                ariaLabel="Sort products by price or arrival"
                icon={<SlidersHorizontal className="h-4 w-4" />}
                className="w-full"
              />
            </div>

            <div className="relative z-10 flex flex-wrap gap-2">
              {["All", ...PRODUCT_CATEGORIES].map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`liquid-jelly rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.15em] cursor-pointer ${
                      active
                        ? "liquid-glass-dark text-[#FAF5F0]"
                        : "liquid-glass-subtle text-[#491012] hover:bg-[#FAF5F0]/55"
                    }`}
                  >
                    <span className="relative z-10">{category}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  data-testid="product-card"
                  className="liquid-glass liquid-glass-refract group rounded-[2.25rem] p-4 flex flex-col"
                >
                  <ProductImageFrame src={product.image_url} alt={product.name}>
                    <span className="liquid-glass-subtle absolute top-2 left-2 z-10 rounded-full px-2 py-0.5 text-[8px] sm:text-[8.5px] font-medium uppercase tracking-[0.14em] text-[#491012]">
                      {product.category}
                    </span>
                  </ProductImageFrame>

                  <div className="relative z-10 mt-5 flex-1 flex flex-col justify-between px-1">
                    <div>
                      <h3 className="font-serif text-2xl font-semibold leading-snug text-[#3A0706]">
                        {product.name}
                      </h3>

                      <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-[#491012]">
                        {formatInr(product.price)}
                      </p>

                      <p className="mt-2 text-sm text-[#491012]/80 line-clamp-2 leading-relaxed">
                        {product.description || "Handcrafted creation from HOUSE OF REVA."}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-2.5">
                      <LiquidGlassButton
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        onClick={() => setActiveProduct(product)}
                      >
                        View Details
                      </LiquidGlassButton>
                      <Link
                        href={`/products/${product.id}`}
                        className="liquid-glass-subtle liquid-jelly inline-flex h-9 items-center justify-center rounded-full px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#491012]"
                      >
                        <span className="relative z-10">Page</span>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="liquid-glass liquid-glass-refract rounded-[2.25rem] p-10 sm:p-14 text-center">
              <p className="relative z-10 font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
                {liveProducts.length === 0
                  ? copy.catalogue_empty_title
                  : "No Dresses Match This Filter"}
              </p>
              <p className="relative z-10 mx-auto mt-2 max-w-md text-sm text-[#682A29]">
                {liveProducts.length === 0
                  ? copy.catalogue_empty_subtitle
                  : "Try clearing your search query or switching to All Categories."}
              </p>
              {liveProducts.length > 0 && (
                <div className="relative z-10 mt-5">
                  <LiquidGlassButton
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory("All");
                      setSortOrder("newest");
                    }}
                  >
                    Reset Filters
                  </LiquidGlassButton>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 5. BRAND INTRODUCTION — THE MAISON */}
        <section
          id="maison"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-24"
        >
          <div className="liquid-glass liquid-glass-refract rounded-[2.5rem] p-5 sm:p-10 lg:p-12 overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6">
                <div className="liquid-glass-subtle rounded-[2rem] p-2.5 overflow-hidden">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[1.5rem] bg-[#D0BEB0]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={media.maison_image}
                      alt="HOUSE OF REVA Atelier Craftsmanship"
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <div className="flex items-center gap-3">
                  <BrandLogo
                    variant="transparent"
                    size="sm"
                    src={media.brand_logo}
                    className="h-10 w-10"
                  />
                  <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#682A29]">
                    {copy.maison_eyebrow}
                  </p>
                </div>

                <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight text-[#3A0706]">
                  <span className="block">{copy.maison_headline_line1}</span>
                  <span className="block">{copy.maison_headline_line2}</span>
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-[#491012]/85">
                  {copy.maison_body}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-2">
                  <div className="liquid-glass-subtle rounded-2xl p-4">
                    <p className="relative z-10 font-serif text-2xl font-semibold text-[#3A0706]">
                      {copy.maison_pillar_1_title}
                    </p>
                    <p className="relative z-10 mt-1 text-xs text-[#682A29]">
                      {copy.maison_pillar_1_subtitle}
                    </p>
                  </div>
                  <div className="liquid-glass-subtle rounded-2xl p-4">
                    <p className="relative z-10 font-serif text-2xl font-semibold text-[#3A0706]">
                      {copy.maison_pillar_2_title}
                    </p>
                    <p className="relative z-10 mt-1 text-xs text-[#682A29]">
                      {copy.maison_pillar_2_subtitle}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. CONTACT & PRIVATE ATELIER CONSULTATION */}
        <section
          id="contact"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-20"
        >
          <div className="liquid-glass-dark rounded-[2.5rem] p-7 sm:p-12 lg:p-16 text-[#FAF5F0] relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-[11px] font-medium uppercase tracking-[0.3em] text-[#E4D4C7]">
                  {copy.contact_eyebrow}
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight">
                  {copy.contact_headline}
                </h2>
                <p className="max-w-xl text-sm sm:text-base text-[#E4D4C7]/90 leading-relaxed">
                  {copy.contact_description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs sm:text-sm text-[#FAF5F0]/90">
                  <div className="liquid-glass-subtle flex items-center gap-2.5 rounded-2xl px-4 py-2.5">
                    <UserCheck className="relative z-10 h-4 w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10">
                      Contact:{" "}
                      <strong className="text-[#FAF5F0] font-semibold">
                        {activeContactName}
                      </strong>
                    </span>
                  </div>
                  <div className="liquid-glass-subtle flex items-center gap-2.5 rounded-2xl px-4 py-2.5">
                    <MapPin className="relative z-10 h-4 w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10">{activeCity}</span>
                  </div>
                  <a
                    href={`tel:+${whatsappDigits}`}
                    className="liquid-glass-subtle liquid-jelly flex items-center gap-2.5 rounded-2xl px-4 py-2.5 hover:brightness-110 transition-[filter]"
                  >
                    <Phone className="relative z-10 h-4 w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 text-[#FAF5F0] font-medium">{activePhoneDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${activeEmail}`}
                    className="liquid-glass-subtle liquid-jelly flex items-center gap-2.5 rounded-2xl px-4 py-2.5 hover:brightness-110 transition-[filter] truncate"
                  >
                    <Mail className="relative z-10 h-4 w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 truncate text-[#FAF5F0]">{activeEmail}</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 lg:w-full lg:max-w-[24rem] lg:ml-auto">
                <a
                  href={conciergeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    className="liquid-glass-pearl w-full whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    WhatsApp {activeContactName.split(" ")[0]}
                  </LiquidGlassButton>
                </a>
                <GPayModalButton
                  paymentNumber={copy.payment_number}
                  paymentUpiId={copy.payment_upi_id}
                  payeeName={activeContactName}
                  note={`${copy.brand_name} Bespoke Payment`}
                  label={`${copy.payment_button_label} · ${copy.payment_number}`}
                  whatsappDigits={whatsappDigits}
                  variant="glass"
                  size="md"
                  className="liquid-glass-pearl w-full whitespace-nowrap"
                />
                <a href={`tel:+${whatsappDigits}`} className="w-full">
                  <button
                    type="button"
                    className="liquid-glass-subtle liquid-jelly w-full inline-flex items-center justify-center gap-2 rounded-full px-5 sm:px-6 py-3 text-xs sm:text-sm font-medium uppercase tracking-[0.14em] text-[#FAF5F0] hover:brightness-115 cursor-pointer whitespace-nowrap"
                  >
                    <Phone className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10 truncate">Call {activePhoneDisplay}</span>
                  </button>
                </a>
              </div>
            </div>
          </div>
        </section>
      </motion.main>

      {/* 7. PREMIUM OPTICAL GLASS FOOTER (NO PUBLIC ADMIN BUTTON) */}
      <footer className="liquid-glass relative z-10 rounded-t-[2.5rem] mx-auto overflow-hidden">
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-3.5">
              <BrandLogo variant="transparent" size="md" src={media.brand_logo} />
              <div>
                <p className="font-serif text-lg font-semibold tracking-[0.2em] text-[#3A0706]">
                  {copy.footer_copyright_brand}
                </p>
                <p className="text-xs text-[#682A29]">
                  {activeContactName} &middot; {activePhoneDisplay} &middot; {activeCity}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 text-xs uppercase tracking-[0.16em] text-[#491012]/85">
              <a href="#new-arrivals" className="hover:text-[#3A0706]">
                New Arrivals
              </a>
              <a href="#collections" className="hover:text-[#3A0706]">
                Collections
              </a>
              <a href="#catalogue" className="hover:text-[#3A0706]">
                Catalogue
              </a>
              <a href="#contact" className="hover:text-[#3A0706]">
                Contact
              </a>
              <button
                type="button"
                onClick={replayIntro}
                className="liquid-glass-subtle liquid-jelly inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[11px] font-medium text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
              >
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <RotateCcw className="h-3 w-3" /> {copy.footer_replay_cta}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-8 border-t border-[#491012]/12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#682A29]">
            <p>&copy; {new Date().getFullYear()} {copy.footer_copyright_brand}. All rights reserved.</p>
            <p>{activeCity}</p>
          </div>
        </div>
      </footer>

      <ProductDetailModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        boutiqueEmail={activeEmail}
        boutiqueWhatsapp={activeWhatsapp}
        boutiqueContactName={activeContactName}
        paymentNumber={copy.payment_number}
        paymentUpiId={copy.payment_upi_id}
        paymentLabel={copy.payment_button_label}
      />
    </div>
  );
}
