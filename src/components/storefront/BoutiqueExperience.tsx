"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  LayoutGrid,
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
import {
  formatInr,
  getDiscountPercent,
  getProductImages,
  normalizeProductImages,
  parseOptionalDiscount,
  parseOptionalMrp,
} from "@/lib/format";
import { useIntro } from "@/components/intro/IntroContext";
import { CinematicIntro } from "@/components/intro/CinematicIntro";
import { Navbar } from "@/components/storefront/Navbar";
import { ProductDetailModal } from "@/components/storefront/ProductDetailModal";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { GPayModalButton } from "@/components/ui/GPayModalButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";
import { ProductImageCarousel } from "@/components/ui/ProductImageCarousel";
import { ProductGalleryLightbox } from "@/components/ui/ProductGalleryLightbox";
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

const CATEGORY_OPTIONS = [
  { value: "All", label: "All Categories" },
  ...PRODUCT_CATEGORIES.map((category) => ({ value: category, label: category })),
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
  const [lightboxState, setLightboxState] = useState<{
    product: Product;
    index: number;
  } | null>(null);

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
                  const imageUrl = String(row.image_url ?? "");
                  const imagePath =
                    typeof row.image_path === "string" ? row.image_path : null;
                  const price = Number(row.price ?? 0);
                  const mrp = parseOptionalMrp(row.mrp);
                  return {
                    id: docSnap.id,
                    name: String(row.name ?? ""),
                    price,
                    mrp,
                    discount_percent: getDiscountPercent(
                      price,
                      mrp,
                      parseOptionalDiscount(row.discount_percent),
                    ),
                    description: String(row.description ?? ""),
                    image_url: imageUrl,
                    image_path: imagePath,
                    images: normalizeProductImages(row.images, imageUrl, imagePath),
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
        <section className="relative mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 pt-16 sm:pt-24 lg:pt-36 pb-8 sm:pb-14 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left space-y-3 sm:space-y-4 lg:space-y-6">
              <div className="liquid-glass liquid-jelly inline-flex max-w-full items-center gap-1.5 sm:gap-2.5 rounded-full px-2.5 sm:px-3.5 lg:px-4 py-1 sm:py-1.5">
                <span className="relative z-10 h-1.5 w-1.5 lg:h-2 lg:w-2 shrink-0 rounded-full bg-[#491012]" />
                <span className="relative z-10 text-[8.5px] sm:text-[10px] lg:text-[11px] font-medium uppercase tracking-[0.11em] sm:tracking-[0.2em] lg:tracking-[0.24em] text-[#491012] leading-snug">
                  {copy.hero_badge}
                </span>
              </div>

              <h1
                data-testid="hero-headline"
                className="font-serif text-[1.65rem] sm:text-4xl lg:text-[4.25rem] font-semibold leading-[1.08] tracking-[-0.015em] text-[#3A0706]"
              >
                <span className="block">{copy.hero_headline_line1}</span>
                <span className="block">{copy.hero_headline_line2}</span>
              </h1>

              <p className="max-w-md lg:max-w-xl text-xs sm:text-sm lg:text-base leading-relaxed text-[#491012]/85">
                {copy.hero_description}
              </p>

              <div className="w-full max-w-sm sm:max-w-none sm:w-auto grid grid-cols-2 sm:flex sm:flex-row justify-center lg:justify-start items-stretch sm:items-center gap-2 sm:gap-3 lg:gap-4 pt-0.5">
                <LiquidGlassButton
                  variant="primary"
                  size="md"
                  className="w-full sm:w-auto !px-3 sm:!px-6 lg:!px-8 !py-2 sm:!py-2.5 lg:!py-3.5 text-[10px] sm:text-xs lg:text-sm tracking-[0.1em] sm:tracking-[0.16em]"
                  onClick={() => scrollToCatalogue()}
                >
                  {copy.hero_primary_cta}
                  <ArrowRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                </LiquidGlassButton>

                <LiquidGlassButton
                  variant="glass"
                  size="md"
                  className="w-full sm:w-auto !px-3 sm:!px-6 lg:!px-8 !py-2 sm:!py-2.5 lg:!py-3.5 text-[10px] sm:text-xs lg:text-sm tracking-[0.1em] sm:tracking-[0.16em]"
                  onClick={() => {
                    document.getElementById("maison")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  {copy.hero_secondary_cta}
                </LiquidGlassButton>
              </div>

              {/* Authentic Silk Crest Accent Card */}
              <div className="liquid-glass liquid-jelly w-full max-w-sm lg:max-w-md inline-flex items-center gap-2.5 sm:gap-3.5 rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 lg:p-4 text-left">
                <BrandLogo
                  variant="silk"
                  size="md"
                  src={media.hero_crest}
                  className="relative z-10 h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 shrink-0 border border-[#FAF5F0]/70"
                />
                <div className="relative z-10 min-w-0">
                  <p className="font-serif text-xs sm:text-sm lg:text-base font-semibold tracking-wide text-[#3A0706]">
                    {copy.hero_crest_title}
                  </p>
                  <p className="text-[10.5px] sm:text-xs text-[#682A29] leading-snug">
                    {copy.hero_crest_subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Hero Fashion Photography inside Optical Convex Glass Frame */}
            <div className="lg:col-span-6 w-full max-w-[235px] sm:max-w-[310px] lg:max-w-none mx-auto">
              <div className="liquid-glass liquid-glass-refract relative rounded-[1.45rem] sm:rounded-[2rem] lg:rounded-[2.5rem] p-2 sm:p-3 lg:p-4 overflow-hidden">
                <div className="relative z-10 aspect-[3/4] w-full overflow-hidden rounded-[1.1rem] sm:rounded-[1.5rem] lg:rounded-[1.85rem] bg-[#D0BEB0]">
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
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-4 sm:left-4 sm:right-4 lg:bottom-6 lg:left-6 lg:right-6">
                    <div className="liquid-glass liquid-jelly rounded-2xl sm:rounded-3xl px-2.5 py-2 sm:px-4 sm:py-2.5 lg:px-5 lg:py-3.5 flex items-center justify-between gap-2 sm:gap-3">
                      <div className="relative z-10 min-w-0">
                        <p className="text-[8px] sm:text-[9.5px] lg:text-[10px] font-medium uppercase tracking-[0.2em] lg:tracking-[0.26em] text-[#FAF5F0] drop-shadow-sm">
                          {copy.hero_muse_eyebrow}
                        </p>
                        <p className="font-serif text-xs sm:text-sm lg:text-lg font-semibold text-[#FAF5F0] drop-shadow-sm truncate">
                          {copy.hero_muse_title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToCatalogue("Sarees")}
                        className="liquid-glass-dark liquid-jelly relative z-10 shrink-0 inline-flex h-7 w-7 sm:h-9 sm:w-9 lg:h-10 lg:w-10 items-center justify-center rounded-full text-[#FAF5F0] cursor-pointer"
                        aria-label="Explore Sarees Collection"
                      >
                        <ArrowRight className="relative z-10 h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <WaterHorizonDivider />

        {/* 2. NEW ARRIVALS — 4-Column Compact Cards on Mobile & Tablet */}
        <section
          id="new-arrivals"
          className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-20"
        >
          <div className="flex flex-row items-end justify-between gap-2 mb-4 sm:mb-7 lg:mb-10">
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.2em] lg:tracking-[0.28em] text-[#682A29]">
                {copy.arrivals_eyebrow}
              </p>
              <h2 className="mt-1 font-serif text-xl sm:text-3xl lg:text-4xl font-semibold text-[#3A0706]">
                {copy.arrivals_title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => scrollToCatalogue("All")}
              className="liquid-glass-subtle liquid-jelly shrink-0 inline-flex items-center gap-1 sm:gap-2 rounded-full px-2.5 sm:px-4 py-1.5 sm:py-2 text-[8.5px] sm:text-xs font-medium uppercase tracking-[0.12em] sm:tracking-[0.2em] text-[#491012] cursor-pointer whitespace-nowrap"
            >
              <span className="relative z-10 inline-flex items-center gap-1 sm:gap-2">
                <span className="sm:hidden">Catalogue</span>
                <span className="hidden sm:inline">{copy.arrivals_cta}</span>
                <ArrowRight className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              </span>
            </button>
          </div>

          {newArrivals.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-6">
              {newArrivals.map((product) => {
                const gallery = getProductImages(product);
                const discountPct = getDiscountPercent(
                  product.price,
                  product.mrp,
                  product.discount_percent,
                );
                return (
                  <article
                    key={product.id}
                    onClick={() => setActiveProduct(product)}
                    className="liquid-glass liquid-glass-refract group min-w-0 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] p-2 sm:p-2.5 lg:p-3.5 flex flex-col cursor-pointer"
                  >
                    <ProductImageCarousel
                      images={gallery}
                      alt={product.name}
                      showExpandButton
                      onImageTap={(index) => setLightboxState({ product, index })}
                    >
                      <span className="liquid-glass-dark absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 rounded-full px-2 sm:px-2.5 py-0.5 text-[7.5px] sm:text-[8.5px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.14em] text-[#FAF5F0]">
                        <span className="relative z-10">New</span>
                      </span>
                    </ProductImageCarousel>

                    <div className="relative z-10 mt-2 sm:mt-3 lg:mt-4 flex-1 flex flex-col justify-between px-0.5 sm:px-1 min-w-0">
                      <div className="min-w-0">
                        <p className="text-[8px] sm:text-[9px] lg:text-[10px] uppercase tracking-[0.16em] lg:tracking-[0.22em] text-[#682A29] truncate">
                          {product.category}
                        </p>
                        <h3 className="mt-0.5 font-serif text-xs sm:text-sm md:text-base lg:text-xl font-bold text-[#320505] [text-shadow:0_0_0.3px_currentColor] line-clamp-1 leading-tight">
                          {product.name}
                        </h3>
                        <div className="mt-0.5 flex flex-wrap items-baseline gap-1 sm:gap-1.5 min-w-0">
                          <p className="font-serif text-sm sm:text-base md:text-lg lg:text-xl font-bold tabular-nums text-[#320505] [text-shadow:0_0_0.3px_currentColor] truncate">
                            {formatInr(product.price)}
                          </p>
                          {discountPct && (
                            <span className="rounded-full bg-[#491012] px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#FAF5F0]">
                              {discountPct}% OFF
                            </span>
                          )}
                          {typeof product.mrp === "number" && product.mrp > product.price && (
                            <span className="font-serif text-[9.5px] sm:text-[11px] lg:text-xs font-bold tabular-nums text-[#682A29] [text-shadow:0_0_0.2px_currentColor] line-through">
                              {formatInr(product.mrp)}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveProduct(product);
                        }}
                        className="liquid-glass-subtle liquid-jelly mt-2 sm:mt-3 lg:mt-4 inline-flex w-full items-center justify-center gap-1 rounded-full py-1.5 sm:py-2 lg:py-2.5 px-2 text-[9px] sm:text-[10.5px] lg:text-xs font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer whitespace-nowrap"
                      >
                        <span className="relative z-10">View Details</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="liquid-glass liquid-glass-refract rounded-2xl sm:rounded-3xl lg:rounded-[2.25rem] p-5 sm:p-8 lg:p-12 text-center">
              <BrandLogo
                variant="transparent"
                size="sm"
                src={media.brand_logo}
                className="relative z-10 mx-auto h-9 w-9 sm:h-12 sm:w-12 opacity-85"
              />
              <h3 className="relative z-10 mt-2.5 sm:mt-3 font-serif text-lg sm:text-2xl lg:text-3xl font-semibold text-[#3A0706]">
                {copy.arrivals_empty_title}
              </h3>
              <p className="relative z-10 mx-auto mt-1.5 sm:mt-2 max-w-lg text-xs sm:text-sm text-[#491012]/85 leading-relaxed">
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
          className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-20"
        >
          <div className="text-center max-w-2xl mx-auto mb-4 sm:mb-8 lg:mb-12">
            <p className="text-[9px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.2em] lg:tracking-[0.28em] text-[#682A29]">
              {copy.collections_eyebrow}
            </p>
            <h2 className="mt-1 sm:mt-2 font-serif text-xl sm:text-3xl lg:text-5xl font-semibold text-[#3A0706]">
              {copy.collections_title}
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-4 lg:gap-7">
            {featuredCollections.map((col) => (
              <button
                key={col.title}
                type="button"
                onClick={() => scrollToCatalogue(col.category)}
                className="liquid-glass liquid-glass-refract group min-w-0 relative overflow-hidden rounded-xl sm:rounded-2xl lg:rounded-[2.25rem] p-1 sm:p-2 lg:p-3 text-left cursor-pointer transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="relative z-10 aspect-[3/4] w-full overflow-hidden rounded-lg sm:rounded-xl lg:rounded-[1.65rem] bg-[#D0BEB0]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={col.image}
                    alt={col.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A0706]/82 via-[#3A0706]/15 to-transparent"
                  />
                  <div className="absolute inset-x-1.5 bottom-1.5 sm:inset-x-3.5 sm:bottom-3.5 lg:inset-x-5 lg:bottom-5 text-[#FAF5F0]">
                    <p className="hidden sm:block text-[8px] lg:text-[10px] font-medium uppercase tracking-[0.2em] lg:tracking-[0.26em] text-[#E4D4C7]">
                      {copy.collection_card_eyebrow}
                    </p>
                    <h3 className="font-serif text-[10.5px] sm:text-base md:text-lg lg:text-2xl font-semibold leading-tight">
                      {col.title}
                    </h3>
                    <p className="hidden md:line-clamp-2 mt-1 text-[11px] lg:text-xs text-[#FAF5F0]/85">
                      {col.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <WaterHorizonDivider />

        {/* 4. FEATURED PRODUCTS & INTERACTIVE CATALOGUE — 4-Column Compact Grid on Mobile & Tablet */}
        <section
          id="catalogue"
          className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 py-6 sm:py-10 lg:py-20"
        >
          <div className="flex flex-row items-end justify-between gap-2 mb-4 sm:mb-6 lg:mb-8">
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.2em] lg:tracking-[0.28em] text-[#682A29]">
                {copy.catalogue_eyebrow}
              </p>
              <h2 className="mt-1 font-serif text-xl sm:text-3xl lg:text-5xl font-semibold text-[#3A0706]">
                {copy.catalogue_title}
              </h2>
            </div>
            <p className="shrink-0 text-[10px] sm:text-xs lg:text-sm text-[#682A29]">
              <span className="font-semibold text-[#3A0706]">{filteredProducts.length}</span>{" "}
              {filteredProducts.length === 1 ? "dress" : "dresses"}
            </p>
          </div>

          {/* Search, Category Filter List & Optical Liquid Glass Sort Dropdown */}
          <div className="liquid-glass relative z-30 rounded-2xl sm:rounded-3xl lg:rounded-[2rem] p-2.5 sm:p-4 lg:p-5 mb-4 sm:mb-6 lg:mb-8 overflow-visible">
            <div className="relative z-30 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_13rem_14rem] gap-2 sm:gap-3 items-center">
              <div className="relative w-full h-11">
                <Search className="pointer-events-none absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#682A29] z-10" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.catalogue_search_placeholder}
                  aria-label="Search published dresses"
                  className="liquid-glass-subtle w-full h-11 min-h-[44px] rounded-full pl-10 sm:pl-11 pr-9 sm:pr-10 text-xs sm:text-sm text-[#3A0706] placeholder:text-[#682A29]/75 focus:outline-none focus:ring-2 focus:ring-[#491012]/30"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#682A29] hover:text-[#491012] cursor-pointer z-10"
                  >
                    <X className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </button>
                )}
              </div>

              <div className="relative z-40 w-full">
                <LiquidGlassSelect
                  value={selectedCategory}
                  onChange={setSelectedCategory}
                  options={CATEGORY_OPTIONS}
                  ariaLabel="Filter dresses by category"
                  icon={<LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  className="w-full"
                />
              </div>

              <div className="relative z-30 w-full">
                <LiquidGlassSelect
                  value={sortOrder}
                  onChange={(val) => setSortOrder(val as PriceSortOrder)}
                  options={SORT_OPTIONS}
                  ariaLabel="Sort products by price or arrival"
                  icon={<SlidersHorizontal className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                  className="w-full"
                />
              </div>
            </div>
          </div>

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 lg:gap-7">
              {filteredProducts.map((product) => {
                const gallery = getProductImages(product);
                const discountPct = getDiscountPercent(
                  product.price,
                  product.mrp,
                  product.discount_percent,
                );
                return (
                  <article
                    key={product.id}
                    data-testid="product-card"
                    onClick={() => setActiveProduct(product)}
                    className="liquid-glass liquid-glass-refract group min-w-0 rounded-2xl sm:rounded-3xl lg:rounded-[2.25rem] p-2 sm:p-3 lg:p-4 flex flex-col cursor-pointer"
                  >
                    <ProductImageCarousel
                      images={gallery}
                      alt={product.name}
                      showExpandButton
                      onImageTap={(index) => setLightboxState({ product, index })}
                    >
                      <span className="liquid-glass-dark absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 rounded-full px-2 sm:px-2.5 py-0.5 text-[7px] sm:text-[8.5px] font-medium uppercase tracking-[0.08em] sm:tracking-[0.14em] text-[#FAF5F0] max-w-[85%] truncate">
                        <span className="relative z-10">{product.category}</span>
                      </span>
                    </ProductImageCarousel>

                    <div className="relative z-10 mt-2 sm:mt-3 lg:mt-4 flex-1 flex flex-col justify-between px-0.5 sm:px-1 min-w-0">
                      <div className="min-w-0">
                        <h3 className="font-serif text-xs sm:text-sm md:text-base lg:text-2xl font-bold leading-tight lg:leading-snug text-[#320505] [text-shadow:0_0_0.35px_currentColor] line-clamp-1 lg:line-clamp-2">
                          {product.name}
                        </h3>

                        <div className="mt-0.5 lg:mt-2 flex flex-wrap items-baseline gap-1 sm:gap-1.5 lg:gap-2 min-w-0">
                          <p className="font-serif text-sm sm:text-base md:text-lg lg:text-2xl font-bold tabular-nums text-[#320505] [text-shadow:0_0_0.3px_currentColor] truncate">
                            {formatInr(product.price)}
                          </p>
                          {discountPct && (
                            <span className="rounded-full bg-[#491012] px-1.5 sm:px-2 py-0.5 text-[8.5px] sm:text-[9.5px] lg:text-[10px] font-bold uppercase tracking-[0.08em] text-[#FAF5F0]">
                              {discountPct}% OFF
                            </span>
                          )}
                          {typeof product.mrp === "number" && product.mrp > product.price && (
                            <span className="font-serif text-[9.5px] sm:text-[11px] lg:text-sm font-bold tabular-nums text-[#682A29] [text-shadow:0_0_0.2px_currentColor] line-through">
                              {formatInr(product.mrp)}
                            </span>
                          )}
                        </div>

                        <p className="hidden lg:block mt-2 text-sm font-semibold text-[#3A0706]/90 line-clamp-2 leading-relaxed">
                          {product.description || "Handcrafted creation from HOUSE OF REVA."}
                        </p>
                      </div>

                      <div className="mt-2 sm:mt-3 lg:mt-5 flex items-center gap-1.5 sm:gap-2 lg:gap-2.5">
                        <LiquidGlassButton
                          variant="primary"
                          size="sm"
                          className="flex-1 !px-2 sm:!px-3 !py-1.5 sm:!py-1.5 lg:!py-2 text-[9px] sm:text-[10.5px] lg:text-xs tracking-[0.08em] sm:tracking-[0.14em] whitespace-nowrap"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveProduct(product);
                          }}
                        >
                          View Details
                        </LiquidGlassButton>
                        <Link
                          href={`/products/${product.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="liquid-glass-subtle liquid-jelly hidden lg:inline-flex h-9 items-center justify-center rounded-full px-4 text-[11px] font-medium uppercase tracking-[0.16em] text-[#491012]"
                        >
                          <span className="relative z-10">Page</span>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="liquid-glass liquid-glass-refract rounded-2xl sm:rounded-3xl lg:rounded-[2.25rem] p-6 sm:p-10 lg:p-14 text-center">
              <p className="relative z-10 font-serif text-lg sm:text-2xl lg:text-3xl font-semibold text-[#3A0706]">
                {liveProducts.length === 0
                  ? copy.catalogue_empty_title
                  : "No Dresses Match This Filter"}
              </p>
              <p className="relative z-10 mx-auto mt-1.5 sm:mt-2 max-w-md text-xs sm:text-sm text-[#682A29]">
                {liveProducts.length === 0
                  ? copy.catalogue_empty_subtitle
                  : "Try clearing your search query or switching to All Categories."}
              </p>
              {liveProducts.length > 0 && (
                <div className="relative z-10 mt-4 sm:mt-5">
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
          className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 py-6 sm:py-12 lg:py-24"
        >
          <div className="liquid-glass liquid-glass-refract rounded-2xl sm:rounded-3xl lg:rounded-[2.5rem] p-3.5 sm:p-7 lg:p-12 overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-12 items-center">
              <div className="lg:col-span-6 w-full max-w-[260px] sm:max-w-sm lg:max-w-none mx-auto">
                <div className="liquid-glass-subtle rounded-xl sm:rounded-2xl lg:rounded-[2rem] p-1.5 sm:p-2 lg:p-2.5 overflow-hidden">
                  <div className="relative z-10 aspect-[4/3] w-full overflow-hidden rounded-lg sm:rounded-xl lg:rounded-[1.5rem] bg-[#D0BEB0]">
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

              <div className="lg:col-span-6 space-y-3 sm:space-y-4 lg:space-y-5">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <BrandLogo
                    variant="transparent"
                    size="sm"
                    src={media.brand_logo}
                    className="h-8 w-8 sm:h-10 sm:w-10"
                  />
                  <p className="text-[9.5px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.22em] lg:tracking-[0.28em] text-[#682A29]">
                    {copy.maison_eyebrow}
                  </p>
                </div>

                <h2 className="font-serif text-xl sm:text-3xl lg:text-5xl font-semibold leading-tight text-[#3A0706]">
                  <span className="block">{copy.maison_headline_line1}</span>
                  <span className="block">{copy.maison_headline_line2}</span>
                </h2>

                <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-[#491012]/85">
                  {copy.maison_body}
                </p>

                <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:gap-4 pt-1">
                  <div className="liquid-glass-subtle rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 lg:p-4">
                    <p className="relative z-10 font-serif text-base sm:text-xl lg:text-2xl font-semibold text-[#3A0706]">
                      {copy.maison_pillar_1_title}
                    </p>
                    <p className="relative z-10 mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-[#682A29] leading-snug">
                      {copy.maison_pillar_1_subtitle}
                    </p>
                  </div>
                  <div className="liquid-glass-subtle rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 lg:p-4">
                    <p className="relative z-10 font-serif text-base sm:text-xl lg:text-2xl font-semibold text-[#3A0706]">
                      {copy.maison_pillar_2_title}
                    </p>
                    <p className="relative z-10 mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-[#682A29] leading-snug">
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
          className="mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 pb-10 sm:pb-14 lg:pb-20"
        >
          <div className="liquid-glass-dark rounded-2xl sm:rounded-3xl lg:rounded-[2.5rem] p-4 sm:p-8 lg:p-16 text-[#FAF5F0] relative overflow-hidden">
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 lg:gap-8 items-center">
              <div className="lg:col-span-7 space-y-2.5 sm:space-y-4">
                <p className="text-[9.5px] sm:text-[10.5px] lg:text-[11px] font-medium uppercase tracking-[0.22em] lg:tracking-[0.3em] text-[#E4D4C7]">
                  {copy.contact_eyebrow}
                </p>
                <h2 className="font-serif text-xl sm:text-3xl lg:text-5xl font-semibold leading-tight">
                  {copy.contact_headline}
                </h2>
                <p className="max-w-xl text-xs sm:text-sm lg:text-base text-[#E4D4C7]/90 leading-relaxed">
                  {copy.contact_description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 pt-1 text-[11px] sm:text-xs lg:text-sm text-[#FAF5F0]">
                  <div className="liquid-glass-on-dark liquid-jelly flex items-center gap-2 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5">
                    <UserCheck className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 truncate">
                      Contact:{" "}
                      <strong className="text-[#FAF5F0] font-semibold">
                        {activeContactName}
                      </strong>
                    </span>
                  </div>
                  <div className="liquid-glass-on-dark liquid-jelly flex items-center gap-2 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5">
                    <MapPin className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 truncate">{activeCity}</span>
                  </div>
                  <a
                    href={`tel:+${whatsappDigits}`}
                    className="liquid-glass-on-dark liquid-jelly flex items-center gap-2 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 hover:brightness-115 transition-[filter]"
                  >
                    <Phone className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 text-[#FAF5F0] font-medium">{activePhoneDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${activeEmail}`}
                    className="liquid-glass-on-dark liquid-jelly flex items-center gap-2 rounded-xl sm:rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5 hover:brightness-115 transition-[filter] truncate"
                  >
                    <Mail className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-[#FAF5F0]" />
                    <span className="relative z-10 truncate text-[#FAF5F0]">{activeEmail}</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 sm:gap-3 lg:w-full lg:max-w-[24rem] lg:ml-auto">
                <a
                  href={conciergeWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <LiquidGlassButton
                    variant="dark-glass"
                    size="md"
                    className="w-full !py-2.5 sm:!py-3 text-[11px] sm:text-xs lg:text-sm whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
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
                  variant="dark-glass"
                  size="md"
                  className="w-full !py-2.5 sm:!py-3 text-[11px] sm:text-xs lg:text-sm whitespace-nowrap"
                />
                <a href={`tel:+${whatsappDigits}`} className="w-full">
                  <button
                    type="button"
                    className="liquid-glass-on-dark liquid-jelly w-full inline-flex items-center justify-center gap-2 rounded-full px-4 sm:px-6 py-2.5 sm:py-3 text-[11px] sm:text-xs lg:text-sm font-medium uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#FAF5F0] hover:brightness-115 cursor-pointer whitespace-nowrap"
                  >
                    <Phone className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    <span className="relative z-10 truncate">Call {activePhoneDisplay}</span>
                  </button>
                </a>
              </div>
            </div>
          </div>
        </section>
      </motion.main>

      {/* 7. PREMIUM OPTICAL GLASS FOOTER (NO PUBLIC ADMIN BUTTON) */}
      <footer className="liquid-glass relative z-10 rounded-t-2xl sm:rounded-t-3xl lg:rounded-t-[2.5rem] mx-auto overflow-hidden">
        <div className="relative z-10 mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 py-6 sm:py-9 lg:py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 text-center md:text-left">
            <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3.5">
              <BrandLogo variant="transparent" size="md" src={media.brand_logo} className="h-10 w-10 sm:h-12 sm:w-12" />
              <div>
                <p className="font-serif text-base sm:text-lg font-semibold tracking-[0.2em] text-[#3A0706]">
                  {copy.footer_copyright_brand}
                </p>
                <p className="text-[11px] sm:text-xs text-[#682A29]">
                  {activeContactName} &middot; {activePhoneDisplay} &middot; {activeCity}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 text-[10.5px] sm:text-xs uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#491012]/85">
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
                className="liquid-glass-subtle liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3 py-1 sm:px-4 sm:py-1.5 text-[10px] sm:text-[11px] font-medium text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
              >
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <RotateCcw className="h-3 w-3" /> {copy.footer_replay_cta}
                </span>
              </button>
            </div>
          </div>

          <div className="mt-5 sm:mt-8 border-t border-[#491012]/12 pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-xs text-[#682A29]">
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

      <ProductGalleryLightbox
        open={Boolean(lightboxState)}
        images={lightboxState ? getProductImages(lightboxState.product) : []}
        title={lightboxState?.product.name ?? ""}
        initialIndex={lightboxState?.index ?? 0}
        onClose={() => setLightboxState(null)}
      />
    </div>
  );
}
