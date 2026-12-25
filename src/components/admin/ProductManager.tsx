"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import type { Product } from "@/types/product";
import { PRODUCT_CATEGORIES } from "@/lib/theme";
import { formatEditorialDate, formatInr, getDiscountPercent, getProductImages } from "@/lib/format";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";

interface ProductManagerProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onUpdated: (product: Product) => void;
  onDeleted: (id: string) => void;
}

export function ProductManager({
  products,
  onEdit,
  onUpdated,
  onDeleted,
}: ProductManagerProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((item) => {
      if (statusFilter === "published" && !item.is_published) return false;
      if (statusFilter === "draft" && item.is_published) return false;
      if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [products, query, statusFilter, categoryFilter]);

  const togglePublish = async (product: Product) => {
    setError(null);
    setBusyId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: !product.is_published }),
      });
      const data = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !data.product) {
        setError(data.error || "Unable to change publication state.");
        return;
      }
      onUpdated(data.product);
    } catch {
      setError("Network error updating product status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setError(null);
    setBusyId(confirmDelete.id);
    try {
      const res = await fetch(`/api/admin/products/${confirmDelete.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to delete product.");
        return;
      }
      onDeleted(confirmDelete.id);
      setConfirmDelete(null);
    } catch {
      setError("Network error deleting product.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A3B3A]">
            Inventory Vault
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
            Manage Products ({filtered.length})
          </h2>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/40 bg-[#491012]/10 p-4 text-sm text-[#3A0706]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{error}</p>
        </div>
      )}

      {/* Search & Filters */}
      <div className="liquid-glass-subtle relative z-20 rounded-[1.5rem] p-4 space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_13rem_auto] gap-3 items-center">
          <div className="relative w-full h-11">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A3B3A]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products by name, category, or notes..."
              className="w-full h-11 min-h-[44px] rounded-full border border-[#491012]/15 bg-[#FAF5F0]/85 pl-10 pr-4 text-sm text-[#3A0706] placeholder:text-[#9E8978] focus:border-[#491012] focus:outline-none"
            />
          </div>

          <LiquidGlassSelect
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: "All", label: "All Categories" },
              ...PRODUCT_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
            ariaLabel="Filter by category"
            className="w-full"
          />

          <div className="liquid-glass-subtle inline-flex h-11 w-full lg:w-auto items-center justify-between rounded-full p-1 gap-1">
            {(["all", "published", "draft"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`liquid-jelly flex-1 lg:flex-initial h-full rounded-full px-3.5 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer ${
                  statusFilter === status
                    ? "liquid-glass-dark text-[#FAF5F0]"
                    : "text-[#491012] hover:bg-[#FAF5F0]/45"
                }`}
              >
                <span className="relative z-10">{status}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="liquid-glass-subtle rounded-[1.75rem] p-10 text-center">
          <p className="font-serif text-2xl font-semibold text-[#3A0706]">
            {products.length === 0 ? "No Products Added Yet" : "No Matching Products"}
          </p>
          <p className="mt-2 text-sm text-[#7A3B3A]">
            {products.length === 0
              ? "Add your first couture dress using the Add New Dress panel."
              : "Try clearing your search or switching status filters."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((product) => {
            const busy = busyId === product.id;
            return (
              <article
                key={product.id}
                className="liquid-glass-subtle rounded-[1.75rem] p-4 flex flex-col justify-between"
              >
                <div className="relative z-10">
                  {(() => {
                    const gallery = getProductImages(product);
                    const discountPct = getDiscountPercent(
                      product.price,
                      product.mrp,
                      product.discount_percent,
                    );
                    return (
                      <>
                        <ProductImageFrame src={gallery[0]?.url || product.image_url} alt={product.name}>
                          <span
                            className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                              product.is_published
                                ? "bg-[#491012] text-[#FAF5F0]"
                                : "border border-[#491012]/30 bg-[#FAF5F0]/90 text-[#491012]"
                            }`}
                          >
                            {product.is_published ? "Published" : "Draft"}
                          </span>
                          {gallery.length > 1 && (
                            <span className="absolute top-3 right-3 rounded-full border border-[#491012]/25 bg-[#FAF5F0]/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#491012]">
                              {gallery.length} Photos
                            </span>
                          )}
                        </ProductImageFrame>

                        <div className="mt-4 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.18em] text-[#7A3B3A]">
                            <span>{product.category}</span>
                            <span>{formatEditorialDate(product.updated_at)}</span>
                          </div>
                          <h3 className="font-serif text-xl font-bold text-[#3A0706] line-clamp-1">
                            {product.name}
                          </h3>
                          <div className="flex flex-wrap items-baseline gap-2">
                            <p className="font-serif text-xl font-bold tabular-nums text-[#491012]">
                              {formatInr(product.price)}
                            </p>
                            {discountPct && (
                              <span className="rounded-full bg-[#491012] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#FAF5F0]">
                                {discountPct}% OFF
                              </span>
                            )}
                            {typeof product.mrp === "number" && product.mrp > product.price && (
                              <span className="font-serif text-xs font-bold tabular-nums text-[#7A3B3A] line-through">
                                MRP {formatInr(product.mrp)}
                              </span>
                            )}
                            {!discountPct && !(typeof product.mrp === "number" && product.mrp > product.price) && (
                              <span className="text-[10px] font-medium text-[#7A3B3A]">
                                Tap Edit to add MRP / Discount %
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-medium text-[#491012]/80 line-clamp-2">
                            {product.description || "No description provided."}
                          </p>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-[#491012]/10 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(product)}
                    disabled={busy}
                    className="liquid-glass-subtle liquid-jelly flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5E0812] hover:bg-[#5E0812] hover:text-[#FAF5F0] cursor-pointer"
                  >
                    <span className="relative z-10 inline-flex items-center gap-1.5">
                      <Edit3 className="h-3.5 w-3.5" /> Edit
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePublish(product)}
                    disabled={busy}
                    className="liquid-glass-dark liquid-jelly flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF5F0] cursor-pointer disabled:opacity-50"
                  >
                    {busy ? (
                      <Loader2 className="relative z-10 h-3.5 w-3.5 animate-spin" />
                    ) : product.is_published ? (
                      <>
                        <EyeOff className="relative z-10 h-3.5 w-3.5" />{" "}
                        <span className="relative z-10">Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Eye className="relative z-10 h-3.5 w-3.5" />{" "}
                        <span className="relative z-10">Publish</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(product)}
                    disabled={busy}
                    aria-label={`Delete ${product.name}`}
                    className="liquid-glass-subtle liquid-jelly inline-flex h-9 w-9 items-center justify-center rounded-full text-[#5E0812] hover:bg-[#5E0812] hover:text-[#FAF5F0] cursor-pointer"
                  >
                    <Trash2 className="relative z-10 h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Confirm Deletion Modal */}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Product Deletion"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#3A0706]/45 backdrop-blur-md"
          onClick={() => !busyId && setConfirmDelete(null)}
        >
          <div
            className="liquid-glass liquid-glass-focal-card max-w-md w-full rounded-[2rem] p-6 sm:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative z-10">
              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A3B3A]">
                Confirm Removal
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-[#3A0706]">
                Delete &ldquo;{confirmDelete.name}&rdquo;?
              </h3>
              <p className="mt-2 text-sm text-[#491012]/80">
                This permanently removes the product listing and its uploaded photograph from Firebase
                Storage.
              </p>
            </div>

            <div className="relative z-10 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={busyId === confirmDelete.id}
                className="liquid-glass-subtle liquid-jelly flex-1 rounded-full px-4 py-2.5 text-xs font-medium uppercase tracking-[0.16em] text-[#491012] cursor-pointer"
              >
                <span className="relative z-10">Cancel</span>
              </button>
              <LiquidGlassButton
                type="button"
                variant="primary"
                size="sm"
                className="flex-1"
                disabled={busyId === confirmDelete.id}
                onClick={handleConfirmDelete}
              >
                {busyId === confirmDelete.id ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Deleting...
                  </>
                ) : (
                  "Delete Permanently"
                )}
              </LiquidGlassButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
