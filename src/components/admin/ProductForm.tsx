"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { Product } from "@/types/product";
import { PRODUCT_CATEGORIES } from "@/lib/theme";
import { formatInr, getDiscountPercent } from "@/lib/format";
import { validateImageFile, validateProductInput } from "@/lib/validation";
import { optimizeImageForUpload } from "@/lib/client-image";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";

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

  const [name, setName] = useState(editingProduct?.name ?? "");
  const [price, setPrice] = useState(
    editingProduct ? String(editingProduct.price) : "",
  );
  const [mrp, setMrp] = useState(
    editingProduct?.mrp ? String(editingProduct.mrp) : "",
  );
  const [description, setDescription] = useState(editingProduct?.description ?? "");
  const [category, setCategory] = useState(
    editingProduct?.category ?? PRODUCT_CATEGORIES[0],
  );
  const [isPublished, setIsPublished] = useState(
    editingProduct?.is_published ?? true,
  );
  const [imageUrl, setImageUrl] = useState(editingProduct?.image_url ?? "");
  const [imagePath, setImagePath] = useState<string | null>(
    editingProduct?.image_path ?? null,
  );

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
  const discountPctPreview = getDiscountPercent(numericPricePreview, numericMrpPreview);

  const uploadFileWithProgress = async (file: File) => {
    setError(null);
    setSuccess(null);

    const fileError = validateImageFile(file);
    if (fileError) {
      setError(fileError);
      return;
    }

    setUploadProgress(5);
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
          setUploadProgress(100);
          setImageUrl(data.imageUrl);
          setImagePath(data.imagePath ?? null);
          window.setTimeout(() => setUploadProgress(null), 500);
        } else {
          setUploadProgress(null);
          setError(data.error || "Photograph upload failed.");
        }
      } catch {
        setUploadProgress(null);
        setError("Unexpected response from upload server.");
      }
    };

    xhr.onerror = () => {
      setUploadProgress(null);
      setError("Network error while uploading photograph.");
    };

    xhr.send(formData);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFileWithProgress(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const validation = validateProductInput({
      name,
      price,
      mrp: mrp.trim() === "" ? null : mrp,
      description,
      category,
      image_url: imageUrl,
      image_path: imagePath,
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
        setDescription("");
        setImageUrl("");
        setImagePath(null);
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
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
            {isEdit ? `Editing "${editingProduct?.name}"` : "Add New Dress"}
          </h2>
        </div>

        {isEdit && onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="rounded-full border border-[#491012]/25 px-4 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#491012] hover:bg-[#491012]/10 cursor-pointer"
          >
            Cancel Edit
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
        {/* LEFT COLUMN: PRODUCT PHOTOGRAPH UPLOAD & 4:5 UNCROPPED PREVIEW */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-[#491012]">
              Product Photo
            </label>
            <span className="text-[11px] text-[#7A3B3A]">JPG, PNG, WEBP &middot; Max 10 MB</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadFileWithProgress(file);
              e.target.value = "";
            }}
          />

          {imageUrl ? (
            <div className="liquid-glass-subtle rounded-[1.75rem] p-3.5 space-y-3">
              <ProductImageFrame src={imageUrl} alt={name || "Dress preview"} priority />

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

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="liquid-jelly flex-1 inline-flex items-center justify-center gap-2 rounded-full border border-[#491012]/20 bg-[#FAF5F0]/80 px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-[#491012] hover:bg-[#E4D4C7] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Replace Image
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl("");
                    setImagePath(null);
                  }}
                  className="liquid-jelly inline-flex items-center justify-center gap-2 rounded-full border border-[#491012]/25 px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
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
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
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
                  <p className="font-serif text-xl font-semibold text-[#3A0706]">
                    Drop Dress Photograph Here
                  </p>
                  <p className="text-xs text-[#7A3B3A] leading-relaxed">
                    Portrait or landscape photos fit cleanly inside a 4:5 uncropped frame without
                    stretching.
                  </p>
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#491012] px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-[#FAF5F0]">
                    <ImagePlus className="h-3.5 w-3.5" /> Browse Files
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: PROMINENT NAME, ₹ PRICE, DESCRIPTION, CATEGORY & STATUS */}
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
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 py-3.5 font-serif text-xl sm:text-2xl font-semibold text-[#3A0706] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
            />
          </div>

          {/* SELLING PRICE (AFTER DISCOUNT) + ORIGINAL MRP (OG PRICE) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="dress-price"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-[#491012]"
                >
                  Price Tag (After Discount · ₹)
                </label>
                {formattedPricePreview && (
                  <span className="text-xs font-bold tabular-nums text-[#491012]">
                    {formattedPricePreview}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-serif text-2xl font-bold text-[#491012]">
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
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="42500"
                  className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 pl-10 pr-4 py-3.5 font-serif text-2xl font-bold tabular-nums text-[#3A0706] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#7A3B3A]">
                Customer payable price after discount.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <label
                  htmlFor="dress-mrp"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-[#491012]"
                >
                  MRP · Original Price (Optional)
                </label>
                {formattedMrpPreview && (
                  <span className="text-xs font-bold tabular-nums text-[#7A3B3A] line-through">
                    {formattedMrpPreview}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-serif text-2xl font-bold text-[#7A3B3A]">
                  ₹
                </span>
                <input
                  id="dress-mrp"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="1"
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  placeholder="48500"
                  className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 pl-10 pr-4 py-3.5 font-serif text-2xl font-bold tabular-nums text-[#3A0706] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[11px] text-[#7A3B3A]">
                {discountPctPreview
                  ? `Showing OG MRP with ${discountPctPreview}% off.`
                  : "OG price before discount (shown crossed out)."}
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
              className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/90 px-4 py-3.5 text-sm leading-relaxed text-[#3A0706] placeholder:text-[#9E8978]/80 focus:border-[#491012] focus:outline-none"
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
                className={`liquid-jelly rounded-2xl border px-4 py-3 text-left cursor-pointer ${
                  !isPublished
                    ? "border-[#491012] bg-[#491012] text-[#FAF5F0]"
                    : "border-[#491012]/15 bg-[#FAF5F0]/75 text-[#491012]"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Draft</p>
                <p
                  className={`text-[11px] mt-0.5 ${
                    !isPublished ? "text-[#E4D4C7]" : "text-[#7A3B3A]"
                  }`}
                >
                  Saved privately in atelier
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIsPublished(true)}
                className={`liquid-jelly rounded-2xl border px-4 py-3 text-left cursor-pointer ${
                  isPublished
                    ? "border-[#491012] bg-[#491012] text-[#FAF5F0]"
                    : "border-[#491012]/15 bg-[#FAF5F0]/75 text-[#491012]"
                }`}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em]">Published</p>
                <p
                  className={`text-[11px] mt-0.5 ${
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
