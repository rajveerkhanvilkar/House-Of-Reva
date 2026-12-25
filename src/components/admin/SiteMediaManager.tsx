"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  RotateCcw,
  Trash2,
  UploadCloud,
} from "lucide-react";
import {
  SITE_MEDIA_SLOTS,
  type SiteMediaSlotKey,
  type SiteMediaState,
  type StaticPhotoItem,
} from "@/lib/site-media-config";
import { validateImageFile } from "@/lib/validation";
import { optimizeImageForUpload } from "@/lib/client-image";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { LiquidGlassSelect } from "@/components/ui/LiquidGlassSelect";

interface SiteMediaManagerProps {
  initialSiteMedia: SiteMediaState;
  initialStaticPhotos: StaticPhotoItem[];
}

export function SiteMediaManager({
  initialSiteMedia,
  initialStaticPhotos,
}: SiteMediaManagerProps) {
  const [siteMedia, setSiteMedia] = useState<SiteMediaState>(initialSiteMedia);
  const [staticPhotos, setStaticPhotos] = useState<StaticPhotoItem[]>(initialStaticPhotos);

  const [activeSlotUpload, setActiveSlotUpload] = useState<SiteMediaSlotKey | null>(null);
  const [slotProgress, setSlotProgress] = useState<number | null>(null);
  const [vaultProgress, setVaultProgress] = useState<number | null>(null);
  const [vaultTitle, setVaultTitle] = useState("");
  const [isDraggingVault, setIsDraggingVault] = useState(false);

  const [assignTargets, setAssignTargets] = useState<Record<string, SiteMediaSlotKey>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const slotInputRef = useRef<HTMLInputElement>(null);
  const vaultInputRef = useRef<HTMLInputElement>(null);

  const uploadBinary = async (
    file: File,
    onProgress: (pct: number) => void,
  ): Promise<{ imageUrl: string; imagePath: string }> => {
    const err = validateImageFile(file);
    if (err) {
      throw new Error(err);
    }

    onProgress(8);
    const preparedFile = await optimizeImageForUpload(file);

    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", preparedFile);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/upload");
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          onProgress(Math.min(94, Math.round((ev.loaded / ev.total) * 94)));
        }
      };
      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            imageUrl?: string;
            imagePath?: string;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && parsed.imageUrl) {
            onProgress(100);
            resolve({ imageUrl: parsed.imageUrl, imagePath: parsed.imagePath ?? "" });
          } else {
            reject(new Error(parsed.error || "Upload failed."));
          }
        } catch {
          reject(new Error("Unexpected server upload response."));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload."));
      xhr.send(formData);
    });
  };

  const assignUrlToSlot = async (
    slot: SiteMediaSlotKey,
    imageUrl: string | null,
    imagePath?: string | null,
    successNote?: string,
  ) => {
    setError(null);
    setSuccess(null);
    setBusyKey(slot);
    try {
      const res = await fetch("/api/admin/site-media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slot, image_url: imageUrl, image_path: imagePath ?? null }),
      });
      const data = (await res.json()) as SiteMediaState & { error?: string };
      if (!res.ok || !data.slots) {
        setError(data.error || "Unable to update landing image.");
        return;
      }
      setSiteMedia({ slots: data.slots, customSlots: data.customSlots });
      setSuccess(successNote || "Landing page photo updated live.");
    } catch {
      setError("Network error while saving landing image.");
    } finally {
      setBusyKey(null);
    }
  };

  const handleSlotFileSelected = async (file: File, slot: SiteMediaSlotKey) => {
    setError(null);
    setSuccess(null);
    try {
      const uploaded = await uploadBinary(file, setSlotProgress);
      setSlotProgress(null);

      // Also save into Static Photos library automatically so admin never loses uploaded assets
      const vaultRes = await fetch("/api/admin/static-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title:
            SITE_MEDIA_SLOTS.find((s) => s.key === slot)?.label ||
            file.name.replace(/\.[^.]+$/, ""),
          image_url: uploaded.imageUrl,
          image_path: uploaded.imagePath,
        }),
      });
      if (vaultRes.ok) {
        const vaultJson = (await vaultRes.json()) as { photo?: StaticPhotoItem };
        if (vaultJson.photo) {
          setStaticPhotos((prev) => [vaultJson.photo!, ...prev]);
        }
      }

      await assignUrlToSlot(
        slot,
        uploaded.imageUrl,
        uploaded.imagePath,
        `Updated "${SITE_MEDIA_SLOTS.find((s) => s.key === slot)?.label}" on the live website.`,
      );
    } catch (err) {
      setSlotProgress(null);
      setError(err instanceof Error ? err.message : "Failed to upload landing photo.");
    } finally {
      setActiveSlotUpload(null);
    }
  };

  const handleVaultUpload = async (file: File) => {
    setError(null);
    setSuccess(null);
    try {
      const uploaded = await uploadBinary(file, setVaultProgress);
      setVaultProgress(null);

      const title = vaultTitle.trim() || file.name.replace(/\.[^.]+$/, "");
      const res = await fetch("/api/admin/static-photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          image_url: uploaded.imageUrl,
          image_path: uploaded.imagePath,
        }),
      });
      const data = (await res.json()) as { photo?: StaticPhotoItem; error?: string };
      if (!res.ok || !data.photo) {
        setError(data.error || "Unable to save static photo.");
        return;
      }

      setStaticPhotos((prev) => [data.photo!, ...prev]);
      setVaultTitle("");
      setSuccess(`Uploaded "${data.photo.title}" to the Static Photos Library.`);
    } catch (err) {
      setVaultProgress(null);
      setError(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const handleDeleteStaticPhoto = async (photo: StaticPhotoItem) => {
    setError(null);
    setSuccess(null);
    setBusyKey(photo.id);
    try {
      const res = await fetch(`/api/admin/static-photos?id=${encodeURIComponent(photo.id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        setError(d.error || "Unable to delete photo.");
        return;
      }
      setStaticPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      // Refresh slot state in case deleted photo was assigned
      const smRes = await fetch("/api/admin/site-media");
      if (smRes.ok) {
        const smData = (await smRes.json()) as SiteMediaState;
        setSiteMedia(smData);
      }
      setSuccess(`Deleted "${photo.title}".`);
    } catch {
      setError("Network error deleting photo.");
    } finally {
      setBusyKey(null);
    }
  };

  const copyPhotoUrl = async (photo: StaticPhotoItem) => {
    const absoluteUrl =
      typeof window !== "undefined" && photo.image_url.startsWith("/")
        ? `${window.location.origin}${photo.image_url}`
        : photo.image_url;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopiedId(photo.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#7A3B3A]">
          Full Visual Control
        </p>
        <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
          Landing Page &amp; Static Photos Manager
        </h2>
        <p className="mt-1 text-sm text-[#7A3B3A]">
          Upload or replace any image across the landing page (Hero, Collections, Maison, Crest) or
          upload general static photographs into your media vault.
        </p>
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

      <input
        ref={slotInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && activeSlotUpload) {
            void handleSlotFileSelected(file, activeSlotUpload);
          }
          e.target.value = "";
        }}
      />

      {/* SECTION A: LANDING PAGE VISUAL SLOTS */}
      <section className="space-y-4">
        <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#3A0706]">
          Landing Page Images
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {SITE_MEDIA_SLOTS.map((slot) => {
            const currentUrl = siteMedia.slots[slot.key];
            const isCustom = Boolean(siteMedia.customSlots[slot.key]?.url);
            const isUploadingThis = activeSlotUpload === slot.key && slotProgress !== null;
            const isBusy = busyKey === slot.key;

            return (
              <div
                key={slot.key}
                data-testid={`site-slot-${slot.key}`}
                className="liquid-glass-subtle rounded-[1.75rem] p-4 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <ProductImageFrame src={currentUrl} alt={slot.label}>
                    <span
                      className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] ${
                        isCustom
                          ? "bg-[#491012] text-[#FAF5F0]"
                          : "border border-[#491012]/20 bg-[#FAF5F0]/90 text-[#491012]"
                      }`}
                    >
                      {isCustom ? "Custom Photo" : "Default"}
                    </span>
                  </ProductImageFrame>

                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#7A3B3A]">
                      {slot.section}
                    </p>
                    <h4 className="mt-0.5 font-serif text-xl font-semibold text-[#3A0706]">
                      {slot.label}
                    </h4>
                    <p className="mt-1 text-xs text-[#491012]/75 leading-relaxed">
                      {slot.description}
                    </p>
                  </div>
                </div>

                {isUploadingThis && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-[#491012]">
                      <span>Uploading...</span>
                      <span>{slotProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#D0BEB0]/60">
                      <div
                        className="h-full rounded-full bg-[#491012] transition-all"
                        style={{ width: `${slotProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <LiquidGlassButton
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    disabled={isBusy || isUploadingThis}
                    onClick={() => {
                      setActiveSlotUpload(slot.key);
                      slotInputRef.current?.click();
                    }}
                  >
                    {isBusy || isUploadingThis ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Updating...
                      </>
                    ) : (
                      <>
                        <ImagePlus className="h-3.5 w-3.5" />
                        Upload New
                      </>
                    )}
                  </LiquidGlassButton>

                  {isCustom && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void assignUrlToSlot(
                          slot.key,
                          null,
                          null,
                          `Restored "${slot.label}" to default image.`,
                        )
                      }
                      className="liquid-glass-subtle liquid-jelly inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] cursor-pointer"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION B: STATIC PHOTOS LIBRARY */}
      <section className="space-y-5 pt-4 border-t border-[#491012]/12">
        <div>
          <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#3A0706]">
            Upload Any Static Photo
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-[#7A3B3A]">
            Upload any editorial banner, lookbook photo, or brand asset. Copy its URL or assign it
            to any landing section below.
          </p>
        </div>

        <input
          ref={vaultInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleVaultUpload(file);
            e.target.value = "";
          }}
        />

        <div className="liquid-glass-subtle rounded-[1.75rem] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 space-y-2">
              <label
                htmlFor="static-photo-title"
                className="block text-xs font-semibold uppercase tracking-[0.18em] text-[#491012]"
              >
                Photo Title / Label (Optional)
              </label>
              <input
                id="static-photo-title"
                type="text"
                value={vaultTitle}
                onChange={(e) => setVaultTitle(e.target.value)}
                placeholder="e.g. Diwali Campaign Banner"
                className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/85 px-4 py-3 text-sm text-[#3A0706] placeholder:text-[#9E8978] focus:border-[#491012] focus:outline-none"
              />
            </div>

            <div className="md:col-span-7">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingVault(true);
                }}
                onDragLeave={() => setIsDraggingVault(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingVault(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleVaultUpload(file);
                }}
                onClick={() => vaultInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    vaultInputRef.current?.click();
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-5 text-center cursor-pointer transition-all ${
                  isDraggingVault
                    ? "border-[#491012] bg-[#E4D4C7]/60"
                    : "border-[#491012]/25 bg-[#FAF5F0]/55 hover:border-[#491012]/50"
                }`}
              >
                {vaultProgress !== null ? (
                  <div className="space-y-2 max-w-xs mx-auto">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#491012]" />
                    <p className="text-xs font-medium text-[#3A0706]">
                      Uploading Static Photo ({vaultProgress}%)
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                    <UploadCloud className="h-6 w-6 text-[#491012]" />
                    <span className="text-sm font-medium text-[#3A0706]">
                      Drag &amp; drop any JPG, PNG, or WEBP photo here, or{" "}
                      <strong className="underline">browse files</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Uploaded Static Photos Gallery */}
        {staticPhotos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {staticPhotos.map((photo) => {
              const targetSlot = assignTargets[photo.id] ?? "hero_image";
              const isBusy = busyKey === photo.id || busyKey === targetSlot;
              return (
                <article
                  key={photo.id}
                  data-testid="static-photo-card"
                  className="liquid-glass-subtle rounded-[1.75rem] p-4 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <ProductImageFrame src={photo.image_url} alt={photo.title} />
                    <div>
                      <h4 className="font-serif text-lg font-semibold text-[#3A0706] truncate">
                        {photo.title}
                      </h4>
                      <p className="text-[11px] text-[#7A3B3A] truncate">{photo.image_url}</p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <LiquidGlassSelect
                        value={targetSlot}
                        onChange={(val) =>
                          setAssignTargets((prev) => ({
                            ...prev,
                            [photo.id]: val as SiteMediaSlotKey,
                          }))
                        }
                        options={SITE_MEDIA_SLOTS.map((s) => ({ value: s.key, label: s.label }))}
                        ariaLabel={`Assign ${photo.title} to landing slot`}
                        rounded="2xl"
                        className="flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void assignUrlToSlot(
                            targetSlot,
                            photo.image_url,
                            photo.image_path,
                            `Applied "${photo.title}" to ${SITE_MEDIA_SLOTS.find((s) => s.key === targetSlot)?.label}.`,
                          )
                        }
                        className="liquid-glass-dark liquid-jelly h-11 inline-flex items-center justify-center shrink-0 rounded-full px-4 text-[11px] font-medium uppercase tracking-[0.14em] text-[#FAF5F0] cursor-pointer"
                      >
                        <span className="relative z-10">Apply</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void copyPhotoUrl(photo)}
                        className="liquid-glass-subtle liquid-jelly flex-1 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] cursor-pointer"
                      >
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {copiedId === photo.id ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Copied URL
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy URL
                            </>
                          )}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDeleteStaticPhoto(photo)}
                        aria-label={`Delete static photo ${photo.title}`}
                        className="liquid-glass-subtle liquid-jelly inline-flex h-9 w-9 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                      >
                        <Trash2 className="relative z-10 h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
