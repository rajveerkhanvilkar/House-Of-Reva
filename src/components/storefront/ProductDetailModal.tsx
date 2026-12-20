"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Mail, MessageCircle, Phone, Share2, X } from "lucide-react";
import type { Product } from "@/types/product";
import { formatEditorialDate, formatInr } from "@/lib/format";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { GPayModalButton } from "@/components/ui/GPayModalButton";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  boutiqueEmail: string;
  boutiqueWhatsapp: string;
  boutiqueContactName: string;
  paymentNumber?: string;
  paymentUpiId?: string;
  paymentLabel?: string;
}

export function ProductDetailModal({
  product,
  onClose,
  boutiqueEmail,
  boutiqueWhatsapp,
  boutiqueContactName,
  paymentNumber = "8805084949",
  paymentUpiId = "",
  paymentLabel = "Pay with GPay",
}: ProductDetailModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!product) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [product, onClose]);

  if (!product) return null;

  const formattedPrice = formatInr(product.price);
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/products/${product.id}`
      : `/products/${product.id}`;

  const whatsappDigits = boutiqueWhatsapp.replace(/[^0-9]/g, "");
  const enquiryText = encodeURIComponent(
    `Namaste ${boutiqueContactName} (HOUSE OF REVA), I would love to enquire about "${product.name}" (${formattedPrice}). Reference: ${shareUrl}`,
  );
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${enquiryText}`
    : `mailto:${boutiqueEmail}?subject=${encodeURIComponent(`Atelier Enquiry: ${product.name}`)}&body=${enquiryText}`;

  const mailtoUrl = `mailto:${boutiqueEmail}?subject=${encodeURIComponent(
    `HOUSE OF REVA Atelier Enquiry — ${product.name}`,
  )}&body=${enquiryText}`;

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-[#3A0706]/35 backdrop-blur-lg"
      onClick={onClose}
    >
      <div
        data-testid="product-detail-modal"
        className="liquid-glass-menu liquid-glass-refract relative w-full max-w-[348px] sm:max-w-[500px] md:max-w-3xl lg:max-w-4xl max-h-[92dvh] overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] lg:rounded-[2.25rem] p-3.5 sm:p-5 md:p-6 lg:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-5 md:gap-6 lg:gap-8 items-center">
          {/* Mobile Header Bar (keeps photo strictly aligned below on mobile) */}
          <div className="flex md:hidden items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center rounded-full border border-[#491012]/20 bg-[#FAF5F0]/75 px-2.5 py-0.5 text-[9.5px] font-medium uppercase tracking-[0.16em] text-[#491012]">
                {product.category}
              </span>
              {product.created_at && (
                <span className="text-[10.5px] text-[#7A3B3A] truncate">
                  Added {formatEditorialDate(product.created_at)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close product details"
              className="liquid-glass-subtle liquid-jelly shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
            >
              <X className="relative z-10 h-3.5 w-3.5" />
            </button>
          </div>

          {/* Centered, Borderless, Self-Fitting Photograph (No Side Bars & No Overflow) */}
          <div className="md:col-span-6 flex items-center justify-center w-full min-w-0">
            <div className="relative flex items-center justify-center max-w-full overflow-hidden rounded-xl sm:rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={product.image_url}
                alt={product.name}
                loading="eager"
                decoding="sync"
                style={{
                  objectFit: "contain",
                  objectPosition: "center",
                }}
                className="block w-auto h-auto max-w-full max-h-[28dvh] sm:max-h-[34dvh] md:max-h-[min(64dvh,470px)] rounded-xl sm:rounded-2xl"
              />
            </div>
          </div>

          {/* Right / Bottom Details Column */}
          <div className="md:col-span-6 flex flex-col justify-between space-y-2.5 sm:space-y-3.5 md:space-y-4 min-w-0">
            <div>
              {/* Desktop Header Bar */}
              <div className="hidden md:flex items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center rounded-full border border-[#491012]/20 bg-[#FAF5F0]/75 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#491012]">
                    {product.category}
                  </span>
                  {product.created_at && (
                    <span className="text-xs text-[#7A3B3A]">
                      Added {formatEditorialDate(product.created_at)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close product details"
                  className="liquid-glass-subtle liquid-jelly shrink-0 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                >
                  <X className="relative z-10 h-4 w-4" />
                </button>
              </div>

              <h2 className="md:mt-2.5 font-serif text-lg sm:text-2xl lg:text-3xl font-semibold leading-snug text-[#3A0706] line-clamp-2">
                {product.name}
              </h2>

              <p className="mt-0.5 sm:mt-1.5 font-serif text-lg sm:text-2xl lg:text-3xl font-semibold tabular-nums text-[#491012]">
                {formattedPrice}
              </p>

              <div className="my-2 sm:my-3 md:my-3.5 h-px w-full bg-gradient-to-r from-[#491012]/20 via-[#491012]/10 to-transparent" />

              <p className="text-xs sm:text-sm lg:text-base leading-snug sm:leading-relaxed text-[#491012]/85 line-clamp-2 sm:line-clamp-3 md:line-clamp-4">
                {product.description || "Handcrafted creation from the HOUSE OF REVA atelier."}
              </p>
            </div>

            <div className="space-y-2 sm:space-y-2.5 md:space-y-3 pt-0.5">
              <GPayModalButton
                paymentNumber={paymentNumber}
                paymentUpiId={paymentUpiId}
                payeeName={boutiqueContactName}
                amount={product.price}
                note={`HOUSE OF REVA - ${product.name}`}
                label={`${paymentLabel} · ${formattedPrice}`}
                whatsappDigits={whatsappDigits}
                variant="primary"
                size="md"
                className="w-full !py-2 sm:!py-2.5 lg:!py-3 text-[10px] sm:text-xs lg:text-sm"
              />

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 lg:gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full min-w-0"
                >
                  <LiquidGlassButton
                    variant="glass"
                    size="sm"
                    className="w-full h-9 sm:h-10 lg:h-11 min-h-[36px] sm:min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                  >
                    <MessageCircle className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                    <span>WhatsApp</span>
                  </LiquidGlassButton>
                </a>

                <a href={`tel:+${whatsappDigits}`} className="block w-full min-w-0">
                  <LiquidGlassButton
                    variant="glass"
                    size="sm"
                    className="w-full h-9 sm:h-10 lg:h-11 min-h-[36px] sm:min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                  >
                    <Phone className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                    <span>Call</span>
                  </LiquidGlassButton>
                </a>

                <a href={mailtoUrl} className="block w-full min-w-0">
                  <LiquidGlassButton
                    variant="glass"
                    size="sm"
                    className="w-full h-9 sm:h-10 lg:h-11 min-h-[36px] sm:min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                  >
                    <Mail className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                    <span>Email</span>
                  </LiquidGlassButton>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[9.5px] sm:text-xs text-[#7A3B3A]">
                <Link
                  href={`/products/${product.id}`}
                  className="liquid-jelly inline-flex items-center gap-1 rounded-full px-2 py-1 sm:px-3 sm:py-1.5 font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#FAF5F0]/45"
                >
                  Open Full Page <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={handleShare}
                  className="liquid-jelly inline-flex items-center gap-1 rounded-full px-2 py-1 sm:px-3 sm:py-1.5 font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#FAF5F0]/45 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Copy Link
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
