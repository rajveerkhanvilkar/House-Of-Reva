"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Images,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Type,
  X,
} from "lucide-react";
import type { Product } from "@/types/product";
import type { SiteMediaState, StaticPhotoItem } from "@/lib/site-media-config";
import type { SiteCopyState } from "@/lib/site-copy-config";
import { formatInr, getDiscountPercent, getProductImages } from "@/lib/format";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { ProductForm } from "@/components/admin/ProductForm";
import { ProductManager } from "@/components/admin/ProductManager";
import { SiteMediaManager } from "@/components/admin/SiteMediaManager";
import { SiteCopyManager } from "@/components/admin/SiteCopyManager";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { useMenuBackdropCutouts } from "@/lib/use-menu-cutouts";

type AdminTab = "overview" | "add" | "manage" | "media" | "copy" | "password";

interface AdminDashboardClientProps {
  initialProducts: Product[];
  initialSiteMedia: SiteMediaState;
  initialStaticPhotos: StaticPhotoItem[];
  initialSiteCopy: SiteCopyState;
  adminEmail: string;
}

export function AdminDashboardClient({
  initialProducts,
  initialSiteMedia,
  initialStaticPhotos,
  initialSiteCopy,
  adminEmail,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>(initialProducts);

  useEffect(() => {
    router.prefetch("/admin/login");
  }, [router]);
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const adminMenuShellRef = useRef<HTMLDivElement | null>(null);
  const adminMenuBackdropRef = useRef<HTMLDivElement | null>(null);

  useMenuBackdropCutouts(
    mobileMenuOpen,
    adminMenuShellRef,
    adminMenuBackdropRef,
    `${activeTab}:${Boolean(editingProduct)}`,
  );

  const stats = useMemo(() => {
    const total = products.length;
    const published = products.filter((p) => p.is_published).length;
    const drafts = total - published;
    return { total, published, drafts };
  }, [products]);

  const handleSaved = (saved: Product, wasEdit: boolean) => {
    setProducts((prev) => {
      if (wasEdit) {
        return prev.map((p) => (p.id === saved.id ? saved : p));
      }
      return [saved, ...prev];
    });
    if (wasEdit) {
      setEditingProduct(null);
      setActiveTab("manage");
    }
  };

  const handleUpdated = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleted = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // Proceed cleanly even if transient abort occurred
    }
    router.replace("/admin/login");
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "add", label: editingProduct ? "Edit Dress" : "Add New Dress", icon: PlusCircle },
    { id: "manage", label: "Manage Products", icon: Package },
    { id: "media", label: "Site & Landing Photos", icon: Images },
    { id: "copy", label: "Website Text", icon: Type },
    { id: "password", label: "Change Password", icon: KeyRound },
  ];

  const selectTab = (tab: AdminTab) => {
    if (tab !== "add") setEditingProduct(null);
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:fixed lg:inset-y-0 p-4 z-30">
        <div className="liquid-glass flex flex-1 flex-col justify-between rounded-[2rem] p-5">
          <div className="relative z-10 space-y-6">
            <div className="flex items-center gap-3 px-2 pt-1">
              <BrandLogo
                variant="transparent"
                size="sm"
                src={initialSiteMedia.slots.brand_logo}
                className="h-11 w-11 shrink-0"
              />
              <div className="min-w-0">
                <p className="font-serif text-lg font-semibold tracking-[0.14em] text-[#3A0706] truncate">
                  HOUSE OF REVA
                </p>
                <p className="text-[10px] uppercase tracking-[0.26em] text-[#7A3B3A]">
                  Admin Atelier
                </p>
              </div>
            </div>

            <nav aria-label="Admin Navigation" className="space-y-1.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`liquid-jelly w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-xs font-medium uppercase tracking-[0.16em] cursor-pointer ${
                      active
                        ? "liquid-glass-dark text-[#FAF5F0] shadow-sm"
                        : "liquid-glass-subtle text-[#491012]"
                    }`}
                  >
                    <Icon className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="relative z-10 space-y-2.5 border-t border-[#491012]/12 pt-4">
            <p className="px-2 text-[11px] text-[#7A3B3A] truncate" title={adminEmail}>
              {adminEmail}
            </p>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-glass-subtle liquid-jelly w-full flex items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#491012]"
            >
              <span className="relative z-10">Public Boutique</span>
              <ExternalLink className="relative z-10 h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="liquid-glass-subtle liquid-jelly w-full flex items-center gap-2.5 rounded-2xl px-4 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
            >
              <LogOut className="relative z-10 h-4 w-4" />
              <span className="relative z-10">{loggingOut ? "Signing Out..." : "Logout"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar & Drawer */}
      <header className="lg:hidden sticky top-0 z-30 p-3">
        <div className="liquid-glass-nav flex items-center justify-between rounded-full px-4 py-2.5">
          <div className="relative z-10 flex items-center gap-2.5 min-w-0">
            <BrandLogo
              variant="transparent"
              size="sm"
              src={initialSiteMedia.slots.brand_logo}
              className="h-9 w-9 shrink-0"
            />
            <span className="font-serif text-base font-semibold tracking-[0.15em] text-[#3A0706] truncate">
              REVA ADMIN
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((p) => !p)}
            aria-label="Toggle admin menu"
            className="liquid-glass-subtle liquid-jelly relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#491012] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div
            ref={adminMenuShellRef}
            className="liquid-glass-nav-menu-shell relative pointer-events-auto mt-2.5 rounded-[2rem] p-4 overflow-clip"
          >
            <div
              ref={adminMenuBackdropRef}
              aria-hidden="true"
              className="liquid-glass-nav-menu pointer-events-none rounded-[inherit]"
            />
            <div className="relative z-10 flex flex-col gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className="liquid-glass-nav-menu-btn liquid-glass-nav-pill liquid-jelly w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#320505] [text-shadow:0_1px_10px_rgba(255,244,206,0.90)] cursor-pointer"
                  >
                    <Icon className="relative z-10 h-4 w-4 shrink-0" />
                    <span className="relative z-10">{item.label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="relative z-10 ml-auto h-2 w-2 rounded-full bg-[#491012]"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="liquid-glass-nav-menu-btn liquid-glass-nav-pill liquid-jelly w-full flex items-center gap-3 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[#320505] [text-shadow:0_1px_10px_rgba(255,244,206,0.90)] cursor-pointer"
              >
                <LogOut className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10">{loggingOut ? "Signing Out..." : "Logout"}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 lg:pl-72 p-4 sm:p-6 lg:p-10">
        <div className="mx-auto max-w-6xl">
          {activeTab === "overview" && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#7A3B3A]">
                    Atelier Summary
                  </p>
                  <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-semibold text-[#3A0706]">
                    HOUSE OF REVA Dashboard
                  </h1>
                </div>

                <div className="flex flex-wrap gap-3">
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    onClick={() => setActiveTab("copy")}
                  >
                    <Type className="h-4 w-4" />
                    Website Text
                  </LiquidGlassButton>
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    onClick={() => setActiveTab("media")}
                  >
                    <Images className="h-4 w-4" />
                    Site &amp; Landing Photos
                  </LiquidGlassButton>
                  <LiquidGlassButton
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setEditingProduct(null);
                      setActiveTab("add");
                    }}
                  >
                    <PlusCircle className="h-4 w-4" />
                    Add New Dress
                  </LiquidGlassButton>
                </div>
              </div>

              {/* Overview Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
                <div className="liquid-glass rounded-[1.75rem] p-6">
                  <div className="relative z-10 flex items-center justify-between text-[#7A3B3A]">
                    <span className="text-xs font-medium uppercase tracking-[0.2em]">
                      Total Products
                    </span>
                    <Package className="h-4 w-4" />
                  </div>
                  <p className="relative z-10 mt-3 font-serif text-4xl font-semibold tabular-nums text-[#3A0706]">
                    {stats.total}
                  </p>
                </div>

                <div className="liquid-glass rounded-[1.75rem] p-6">
                  <div className="relative z-10 flex items-center justify-between text-[#7A3B3A]">
                    <span className="text-xs font-medium uppercase tracking-[0.2em]">
                      Published Live
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-[#491012]" />
                  </div>
                  <p className="relative z-10 mt-3 font-serif text-4xl font-semibold tabular-nums text-[#491012]">
                    {stats.published}
                  </p>
                </div>

                <div className="liquid-glass rounded-[1.75rem] p-6">
                  <div className="relative z-10 flex items-center justify-between text-[#7A3B3A]">
                    <span className="text-xs font-medium uppercase tracking-[0.2em]">
                      Drafts
                    </span>
                    <FileText className="h-4 w-4" />
                  </div>
                  <p className="relative z-10 mt-3 font-serif text-4xl font-semibold tabular-nums text-[#3A0706]">
                    {stats.drafts}
                  </p>
                </div>
              </div>

              {/* Recent Additions */}
              <div className="liquid-glass-subtle rounded-[2rem] p-5 sm:p-7 space-y-4">
                <div className="relative z-10 flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold text-[#3A0706]">
                    Recent Creations
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("manage")}
                    className="liquid-glass-subtle liquid-jelly rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.16em] text-[#491012] cursor-pointer"
                  >
                    <span className="relative z-10">Manage All</span>
                  </button>
                </div>

                {products.length === 0 ? (
                  <p className="relative z-10 text-sm text-[#7A3B3A]">
                    No dresses uploaded yet. Click &ldquo;Add New Dress&rdquo; to curate your first
                    piece, or manage landing page photography in &ldquo;Site &amp; Landing Photos&rdquo;.
                  </p>
                ) : (
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {products.slice(0, 4).map((p) => {
                      const gallery = getProductImages(p);
                      const discountPct = getDiscountPercent(
                        p.price,
                        p.mrp,
                        p.discount_percent,
                      );
                      return (
                        <div
                          key={p.id}
                          className="rounded-2xl border border-[#491012]/12 bg-[#FAF5F0]/70 p-3 space-y-2.5"
                        >
                          <ProductImageFrame src={gallery[0]?.url || p.image_url} alt={p.name}>
                            {gallery.length > 1 && (
                              <span className="absolute top-2 right-2 rounded-full border border-[#491012]/25 bg-[#FAF5F0]/90 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#491012]">
                                {gallery.length} Photos
                              </span>
                            )}
                          </ProductImageFrame>
                          <div>
                            <p className="text-[10px] uppercase tracking-[0.18em] text-[#7A3B3A]">
                              {p.is_published ? "Published" : "Draft"} &middot; {p.category}
                            </p>
                            <p className="font-serif text-lg font-bold text-[#3A0706] truncate">
                              {p.name}
                            </p>
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <p className="font-serif text-base font-bold tabular-nums text-[#491012]">
                                {formatInr(p.price)}
                              </p>
                              {discountPct && (
                                <span className="rounded-full bg-[#491012] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#FAF5F0]">
                                  {discountPct}% OFF
                                </span>
                              )}
                              {typeof p.mrp === "number" && p.mrp > p.price && (
                                <span className="font-serif text-[11px] font-bold tabular-nums text-[#7A3B3A] line-through">
                                  MRP {formatInr(p.mrp)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === "add" && (
            <ProductForm
              key={editingProduct?.id ?? "new-dress"}
              editingProduct={editingProduct}
              onSaved={handleSaved}
              onCancelEdit={() => {
                setEditingProduct(null);
                setActiveTab("manage");
              }}
            />
          )}

          {activeTab === "manage" && (
            <ProductManager
              products={products}
              onEdit={(product) => {
                setEditingProduct(product);
                setActiveTab("add");
              }}
              onUpdated={handleUpdated}
              onDeleted={handleDeleted}
            />
          )}

          {activeTab === "media" && (
            <SiteMediaManager
              initialSiteMedia={initialSiteMedia}
              initialStaticPhotos={initialStaticPhotos}
            />
          )}

          {activeTab === "copy" && <SiteCopyManager initialSiteCopy={initialSiteCopy} />}

          {activeTab === "password" && <ChangePasswordForm adminEmail={adminEmail} />}
        </div>
      </main>
    </div>
  );
}
