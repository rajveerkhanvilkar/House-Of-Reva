"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { Product, ProductImageItem } from "@/types/product";
import { PRODUCT_CATEGORIES } from "@/lib/theme";
import { formatInr, getDiscountPercent, getProductImages } from "@/lib/format";
import { validateImageFile, validateProductInput } from "@/lib/validation";
import { optimizeImageForUpload } from "@/lib/client-image";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";

const MAX_DRESS_IMAGES = 4;

interface ProductFormProps {
  editingProduct?: Product | null;
  onSaved: (saved: Product, wasEdit: boolean) => void;
  onCancelEdit?: () => void;
}

export function ProductForm({
  editingProduct,
  onSaved,
  onCancelEdit,
}: ProductFormProps) {
  const isEdit = Boolean(editingProduct);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceSlotRef = useRef<number | null>(null);

  const initialImages = editingProduct ? getProductImages(editingProduct) : [];

  const [name, setName] = useState(editingProduct?.name ?? "");
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : "",
  );
  const [mrp, setMrp] = useState(
    editingProduct?.mrp ? String(editingProduct.mrp) : "",
  );
  const [discountPct, setDiscountPct] = useState(() => {
    if (!editingProduct) return "";
    const disc = getDiscountPercent(
      editingProduct.price,
      editingProduct.mrp,
      editingProduct.discount_percent,
    );
    return disc ? String(disc) : "";
  });
  const [description, setDescription] = useState(editingProduct?.description ?? "");
  const [category, setCategory] = useState(
    editingProduct?.category ?? PRODUCT_CATEGORIES[0],
  );
  const [isPublished, setIsPublished] = useState(
    editingProduct?.is_published ?? true,
  );
  const [images, setImages] = useState<ProductImageItem[]>(initialImages);
  const [activeSlot, setActiveSlot] = useState(0);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const numericPricePreview = Number(price.replace(/,/g, ""));
  const formattedPricePreview =
    Number.isFinite(numericPricePreview) && numericPricePreview > 0
      ? formatInr(numericPricePreview)
      : null;

  const numericMrpPreview = Number(mrp.replace(/,/g, ""));
  const formattedMrpPreview =
    Number.isFinite(numericMrpPreview) && numericMrpPreview > 0
      ? formatInr(numericMrpPreview)
      : null;

  const handlePriceChange = (rawVal: string) => {
    setPrice(rawVal);
    const p = Number(rawVal.replace(/,/g, ""));
    const m = Number(mrp.replace(/,/g, ""));
    if (Number.isFinite(p) && p > 0 && Number.isFinite(m) && m > p) {
      setDiscountPct(String(Math.round(((m - p) / m) * 100)));
    } else if (Number.isFinite(m) && Number.isFinite(p) && p >= m) {
      setDiscountPct("");
    }
  };

  const handleMrpChange = (rawVal: string) => {
    setMrp(rawVal);
    const m = Number(rawVal.replace(/,/g, ""));
    const d = Number(discountPct.replace(/%|,/g, ""));
    const p = Number(price.replace(/,/g, ""));
    if (Number.isFinite(m) && m > 0) {
      if (Number.isFinite(d) && d > 0 && d < 100) {
        setPrice(String(Math.max(1, Math.round(m * (1 - d / 100)))));
      } else if (Number.isFinite(p) && p > 0 && m > p) {
        setDiscountPct(String(Math.round(((m - p) / m) * 100)));
      }
    }
  };

  const handleDiscountChange = (rawVal: string) => {
    const cleaned = rawVal.replace(/%/g, "");
    setDiscountPct(cleaned);
    const d = Number(cleaned.replace(/,/g, ""));
    const m = Number(mrp.replace(/,/g, ""));
    const p = Number(price.replace(/,/g, ""));
    if (Number.isFinite(d) && d > 0 && d < 100) {
      if (Number.isFinite(m) && m > 0) {
        setPrice(String(Math.max(1, Math.round(m * (1 - d / 100)))));
      } else if (Number.isFinite(p) && p > 0) {
        // Compute original MRP automatically if admin typed Selling Price + Discount %
        setMrp(String(Math.round(p / (1 - d / 100))));
      }
    } else if (cleaned.trim() === "" && Number.isFinite(m) && m > 0 && Number.isFinite(p) && p > 0) {
      // keep existing price untouched when discount text cleared
    }
  };

  const uploadSingleFile = (file: File): Promise<ProductImageItem> => {
    return new Promise(async (resolve, reject) => {
      const fileError = validateImageFile(file);
      if (fileError) {
        reject(new Error(fileError));
        return;
      }

      const preparedFile = await optimizeImageForUpload(file);
      const formData = new FormData();
      formData.append("file", preparedFile);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/upload");

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const pct = Math.min(95, Math.round((event.loaded / event.total) * 95));
          setUploadProgress(pct);
        }
      };

      xhr.onload = () => {
        try {
          const data = JSON.parse(xhr.responseText) as {
            imageUrl?: string;
            imagePath?: string;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && data.imageUrl) {
            resolve({
              url: data.imageUrl,
              path: data.imagePath ?? null,
            });
          } else {
            reject(new Error(data.error || "Photograph upload failed."));
          }
        } catch {
          reject(new Error("Unexpected response from upload server."));
        }
      };

      xhr.onerror = () => {
        reject(new Error("Network error while uploading photograph."));
      };

      xhr.send(formData);
    });
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    const picked = Array.from(fileList);
    if (picked.length === 0) return;

    setError(null);
    setSuccess(null);

    const replaceIdx = replaceSlotRef.current;
    replaceSlotRef.current = null;

    if (replaceIdx !== null && picked.length === 1) {
      setUploadProgress(8);
      try {
        const uploaded = await uploadSingleFile(picked[0]);
        setUploadProgress(100);
        setImages((prev) => {
          const next = [...prev];
          if (replaceIdx < next.length) {
            next[replaceIdx] = uploaded;
          } else {
            next.push(uploaded);
          }
          return next.slice(0, MAX_DRESS_IMAGES);
        });
        setActiveSlot(Math.min(replaceIdx, MAX_DRESS_IMAGES - 1));
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      } finally {
        window.setTimeout(() => setUploadProgress(null), 400);
      }
      return;
    }

    const availableSlots = MAX_DRESS_IMAGES - images.length;
    if (availableSlots <= 0) {
      setError(`Maximum ${MAX_DRESS_IMAGES} photographs allowed per dress. Remove or replace a slot.`);
      return;
    }

    const filesToUpload = picked.slice(0, availableSlots);
    setUploadProgress(5);
    const uploadedBatch: ProductImageItem[] = [];

    try {
      for (let i = 0; i < filesToUpload.length; i += 1) {
        const uploaded = await uploadSingleFile(filesToUpload[i]);
        uploadedBatch.push(uploaded);
      }
      setUploadProgress(100);
      const startSlot = images.length;
      setImages((prev) => [...prev, ...uploadedBatch].slice(0, MAX_DRESS_IMAGES));
      setActiveSlot(startSlot);
      if (picked.length > availableSlots) {
        setError(`Added first ${availableSlots} photo(s); max ${MAX_DRESS_IMAGES} photos per dress.`);
      }
    } catch (err) {
      if (uploadedBatch.length > 0) {
        setImages((prev) => [...prev, ...uploadedBatch].slice(0, MAX_DRESS_IMAGES));
      }
      setError(err instanceof Error ? err.message : "Photograph upload failed.");
    } finally {
      window.setTimeout(() => setUploadProgress(null), 400);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      void handleFilesSelected(e.dataTransfer.files);
    }
  };

  const moveImageSequence = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setActiveSlot(target);
  };

  const removeImageAt = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      setActiveSlot((curr) => Math.max(0, Math.min(curr, next.length - 1)));
      return next;
    });
  };

  const openPickerForSlot = (slotIdx: number | null) => {
    replaceSlotRef.current = slotIdx;
    fileInputRef.current?.click();
  };

  const safeActiveIdx = images.length > 0 ? Math.min(activeSlot, images.length - 1) : 0;
  const activeImage = images[safeActiveIdx];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cover = images[0];
    const validation = validateProductInput({
      name,
      price,
      mrp: mrp.trim() === "" ? null : mrp,
      discount_percent: discountPct.trim() === "" ? null : discountPct,
      description,
      category,
      image_url: cover?.url ?? "",
      image_path: cover?.path ?? null,
      images,
      is_published: isPublished,
    });

    if (!validation.ok) {
      setError(validation.error);
      return;
    }

    setSaving(true);
    try {
      const endpoint = isEdit
        ? `/api/admin/products/${editingProduct!.id}`
        : "/api/admin/products";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });

      const payload = (await res.json()) as { product?: Product; error?: string };
      if (!res.ok || !payload.product) {
        setError(payload.error || "Failed to save dress.");
        return;
      }

      setSuccess(
        isEdit
          ? `"${payload.product.name}" updated successfully.`
          : `"${payload.product.name}" saved to the atelier catalogue.`,
      );

      if (!isEdit) {
        setName("");
        setPrice("");
        setMrp("");
        setDiscountPct("");
        setDescription("");
        setImages([]);
        setActiveSlot(0);
        setIsPublished(true);
      }

      onSaved(payload.product, isEdit);
    } catch {
      setError("Network error while saving dress.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A3B3A]">
            {isEdit ? "Edit Creation" : "New Dress Entry"}
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#320505]">
            {isEdit ? `Editing "${editingProduct?.name}"` : "Add New Dress"}
          </h2>
        </div>

        {isEdit && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="liquid-glass-subtle liquid-jelly rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
          >
            <span className="relative z-10">Cancel Edit</span>
          </button>
        )}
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

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/25 bg-[#FAF5F0]/90 p-4 text-sm text-[#3A0706]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{success}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* LEFT COLUMN: COMPACT 4:5 PHOTO SHOWCASE + 1..4 SEQUENTIAL UPLOAD SLOTS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-[#491012]">
              Dress Photographs ({images.length}/{MAX_DRESS_IMAGES} Sequence)
            </label>
            <span className="text-[11px] text-[#7A3B3A]">Up to 4 photos &middot; JPG, PNG, WEBP</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
              }
              e.target.value = "";
            }}
          />

          {activeImage ? (
            <div className="liquid-glass-subtle rounded-[1.75rem] p-3.5 sm:p-4 space-y-3.5">
              <ProductImageFrame src={activeImage.url} alt={name || `Dress photo ${safeActiveIdx + 1}`} priority>
                <span className="liquid-glass-dark absolute top-3 left-3 z-20 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#FAF5F0]">
                  <span className="relative z-10">
                    {safeActiveIdx === 0 ? "1 · Cover Photo" : `Photo ${safeActiveIdx + 1} of ${images.length}`}
                  </span>
                </span>
              </ProductImageFrame>

              {uploadProgress !== null && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#491012]">
                    <span>Uploading photograph...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#D0BEB0]/60">
                    <div
                      className="h-full rounded-full bg-[#491012] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Active Photo Quick Actions */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openPickerForSlot(safeActiveIdx)}
                  className="liquid-glass-subtle liquid-jelly flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] cursor-pointer"
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" /> Replace Image
                  </span>
                </button>
                {images.length < MAX_DRESS_IMAGES && (
                  <button
                    type="button"
                    onClick={() => openPickerForSlot(null)}
                    className="liquid-glass-dark liquid-jelly flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#FAF5F0] cursor-pointer"
                  >
                    <Plus className="relative z-10 h-3.5 w-3.5" />{" "}
                    <span className="relative z-10">Add Photo ({images.length}/4)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeImageAt(safeActiveIdx)}
                  aria-label="Remove selected photograph"
                  className="liquid-glass-subtle liquid-jelly inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </span>
                </button>
              </div>

              {/* 4 Sequential Dress Photo Slots */}
              <div className="pt-1">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#7A3B3A] mb-2">
                  Photo Sequence (Tap to preview · Use arrows to reorder)
                </p>
                <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                  {Array.from({ length: MAX_DRESS_IMAGES }).map((_, idx) => {
                    const slotImg = images[idx];
                    const selected = idx === safeActiveIdx && Boolean(slotImg);
                    return (
                      <div key={idx} className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (slotImg) {
                              setActiveSlot(idx);
                            } else {
                              openPickerForSlot(idx);
                            }
                          }}
                          className={`relative aspect-[4/5] w-full overflow-hidden rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                            selected
                              ? "border-[#491012] ring-2 ring-[#491012]/35 bg-[#E4D4C7]"
                              : slotImg
                                ? "border-[#491012]/20 bg-[#FAF5F0]/80 hover:border-[#491012]/50"
                                : "border-dashed border-[#491012]/30 bg-[#FAF5F0]/55 hover:bg-[#E4D4C7]/60"
                          }`}
                        >
                          {slotImg ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={slotImg.url}
                                alt={`Sequence ${idx + 1}`}
                                className="h-full w-full object-contain object-center"
                              />
                              <span className="absolute top-1 left-1 rounded-full bg-[#491012]/90 px-1.5 py-0.5 text-[9px] font-bold text-[#FAF5F0]">
                                {idx + 1}
                              </span>
                            </>
                          ) : (
                            <div className="flex flex-col items-center gap-1 text-[#7A3B3A]">
                              <Plus className="h-4 w-4" />
                              <span className="text-[9px] font-semibold uppercase tracking-[0.12em]">
                                #{idx + 1}
                              </span>
                            </div>
                          )}
                        </button>

                        {slotImg && (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveImageSequence(idx, -1)}
                              aria-label={`Move photo ${idx + 1} left`}
                              className="liquid-glass-subtle liquid-jelly inline-flex h-6 w-6 items-center justify-center rounded-full text-[#491012] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowLeft className="relative z-10 h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx >= images.length - 1}
                              onClick={() => moveImageSequence(idx, 1)}
                              aria-label={`Move photo ${idx + 1} right`}
                              className="liquid-glass-subtle liquid-jelly inline-flex h-6 w-6 items-center justify-center rounded-full text-[#491012] disabled:opacity-30 cursor-pointer"
                            >
                              <ArrowRight className="relative z-10 h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => openPickerForSlot(null)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openPickerForSlot(null);
                }
              }}
              className={`reva-product-frame rounded-[1.75rem] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all ${
                isDragging
                  ? "ring-2 ring-[#491012] bg-[#E4D4C7]"
                  : "hover:border-[#491012]/40"
              }`}
            >
              {uploadProgress !== null ? (
                <div className="w-full max-w-xs space-y-3">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#491012]" />
                  <p className="text-sm font-medium text-[#3A0706]">
                    Uploading to Atelier Vault ({uploadProgress}%)
                  </p>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#FAF5F0]/80">
                    <div
                      className="h-full rounded-full bg-[#491012] transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 max-w-xs">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF5F0]/90 text-[#491012] shadow-sm">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="font-serif text-xl font-bold text-[#3A0706]">
                    Drop Up To 4 Dress Photos Here
                  </p>
                  <p className="text-xs text-[#7A3B3A] leading-relaxed">
                    Select 1–4 photos in sequence. Portrait &amp; landscape shots fit uncropped inside
                    a large gallery frame.
                  </p>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#491012] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF5F0]">
                    <ImagePlus className="h-3.5 w-3.5" /> Browse Files
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: BOLD NAME, SYNCED PRICE / DISCOUNT % / SMALLER MRP, DESCRIPTION, CATEGORY */}
        <div className="lg:col-span-7 liquid-glass-subtle rounded-[1.75rem] p-5 sm:p-7 space-y-5">
          {/* DRESS NAME */}
          <div>
            <label
              htmlFor="dress-name"
              className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#491012] mb-2"
            >
              Dress Name
            </label>
            <input
              id="dress-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Maharani Oxblood Banarasi Silk Saree"
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 py-3.5 font-serif text-xl sm:text-2xl font-bold text-[#320505] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
            />
          </div>

          {/* PROMINENT FINAL PRICE + DISCOUNT % + SMALLER MRP */}
          <div className="space-y-3.5 rounded-2xl border border-[#491012]/12 bg-[#FAF5F0]/45 p-4">
            {/* Row 1: Prominent Final Selling Price + Discount % */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-7">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="dress-price"
                    className="text-xs font-bold uppercase tracking-[0.16em] text-[#320505]"
                  >
                    Price Tag (Final ₹)
                  </label>
                  {formattedPricePreview && (
                    <span className="text-xs font-bold tabular-nums text-[#320505]">
                      {formattedPricePreview}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-serif text-2xl font-bold text-[#491012]">
                    ₹
                  </span>
                  <input
                    id="dress-price"
                    type="number"
                    inputMode="decimal"
                    min="1"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => handlePriceChange(e.target.value)}
                    placeholder="1370"
                    className="w-full rounded-2xl border border-[#491012]/25 bg-[#FAF5F0]/95 pl-9 pr-3 py-3 font-serif text-2xl font-bold tabular-nums text-[#320505] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="dress-discount"
                    className="text-xs font-bold uppercase tracking-[0.16em] text-[#491012]"
                  >
                    Discount %
                  </label>
                  {discountPct && Number(discountPct) > 0 && (
                    <span className="rounded-full bg-[#491012] px-2 py-0.5 text-[10px] font-bold text-[#FAF5F0]">
                      {discountPct}% OFF
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="dress-discount"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    max="99"
                    step="1"
                    value={discountPct}
                    onChange={(e) => handleDiscountChange(e.target.value)}
                    placeholder="30"
                    className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/95 pl-3.5 pr-9 py-3 font-serif text-xl font-bold tabular-nums text-[#491012] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#491012]">
                    %
                  </span>
                </div>
              </div>
            </div>

            {/* Row 2: Smaller MRP (OG Price) Input */}
            <div className="pt-1 border-t border-[#491012]/10">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="dress-mrp"
                  className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A3B3A]"
                >
                  MRP · Original Price (Optional)
                </label>
                {formattedMrpPreview && (
                  <span className="text-[11px] font-bold tabular-nums text-[#7A3B3A] line-through">
                    {formattedMrpPreview}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-serif text-base font-bold text-[#7A3B3A]">
                  ₹
                </span>
                <input
                  id="dress-mrp"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="1"
                  value={mrp}
                  onChange={(e) => handleMrpChange(e.target.value)}
                  placeholder="1955"
                  className="w-full rounded-xl border border-[#491012]/18 bg-[#FAF5F0]/85 pl-8 pr-3.5 py-2 font-serif text-lg font-bold tabular-nums text-[#5E1D1E] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[10.5px] text-[#7A3B3A]">
                Shown smaller &amp; crossed out beside prominent Price and Discount %.
              </p>
            </div>
          </div>

          {/* CATEGORY */}
          <div className="relative z-20">
            <label
              id="dress-category-label"
              className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#491012] mb-2"
            >
              Category
            </label>
            <LiquidGlassSelect
              value={category}
              onChange={setCategory}
              options={PRODUCT_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
              ariaLabel="Dress Category"
              rounded="2xl"
              className="w-full"
            />
          </div>

          {/* DESCRIPTION */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="dress-description"
                className="text-xs font-semibold uppercase tracking-[0.2em] text-[#491012]"
              >
                Description
              </label>
              <span className="text-[11px] text-[#7A3B3A]">{description.length} / 3000</span>
            </div>
            <textarea
              id="dress-description"
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the fabric weave, zari craftsmanship, silhouette, drape, and bespoke tailoring details..."
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 py-3.5 text-sm font-medium leading-relaxed text-[#3A0706] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
            />
          </div>

          {/* PUBLICATION STATUS */}
          <div>
            <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-[#491012] mb-2">
              Visibility Status
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsPublished(false)}
                className={`liquid-jelly rounded-2xl px-4 py-3 text-left cursor-pointer ${
                  !isPublished
                    ? "liquid-glass-dark text-[#FAF5F0]"
                    : "liquid-glass-subtle text-[#491012]"
                }`}
              >
                <p className="relative z-10 text-xs font-semibold uppercase tracking-[0.16em]">Draft</p>
                <p
                  className={`relative z-10 text-[11px] mt-0.5 ${
                    !isPublished ? "text-[#E4D4C7]" : "text-[#7A3B3A]"
                  }`}
                >
                  Saved privately in atelier
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIsPublished(true)}
                className={`liquid-jelly rounded-2xl px-4 py-3 text-left cursor-pointer ${
                  isPublished
                    ? "liquid-glass-dark text-[#FAF5F0]"
                    : "liquid-glass-subtle text-[#491012]"
                }`}
              >
                <p className="relative z-10 text-xs font-semibold uppercase tracking-[0.16em]">Published</p>
                <p
                  className={`relative z-10 text-[11px] mt-0.5 ${
                    isPublished ? "text-[#E4D4C7]" : "text-[#7A3B3A]"
                  }`}
                >
                  Visible on public boutique
                </p>
              </button>
            </div>
          </div>

          {/* SAVE PRODUCT */}
          <div className="pt-2">
            <LiquidGlassButton
              type="submit"
              variant="primary"
              size="lg"
              disabled={saving || uploadProgress !== null}
              className="w-full"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEdit ? "Updating Creation..." : "Saving Creation..."}
                </>
              ) : isEdit ? (
                "Update Dress"
              ) : (
                "Save Product"
              )}
            </LiquidGlassButton>
          </div>
        </div>
      </div>
    </form>
  );
}
