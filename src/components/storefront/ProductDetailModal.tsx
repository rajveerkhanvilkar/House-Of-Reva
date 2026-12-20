"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Mail, MessageCircle, Phone, Share2, X } from "lucide-react";
import type { Product } from "@/types/product";
import { formatEditorialDate, formatInr } from "@/lib/format";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#3A0706]/35 backdrop-blur-lg"
      onClick={onClose}
    >
      <div
        className="liquid-glass-menu liquid-glass-refract relative w-full max-w-4xl max-h-[92dvh] overflow-y-auto rounded-[2.25rem] p-4 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="liquid-glass-subtle liquid-jelly sticky top-0 float-right z-20 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
        >
          <X className="relative z-10 h-4 w-4" />
        </button>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-start clear-both md:clear-none pt-1">
          <div className="md:col-span-6">
            <ProductImageFrame src={product.image_url} alt={product.name} priority />
          </div>

          <div className="md:col-span-6 flex flex-col justify-between space-y-5 pt-1">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[#491012]/20 bg-[#FAF5F0]/75 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#491012]">
                  {product.category}
                </span>
                {product.created_at && (
                  <span className="text-xs text-[#7A3B3A]">
                    Added {formatEditorialDate(product.created_at)}
                  </span>
                )}
              </div>

              <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold leading-tight text-[#3A0706]">
                {product.name}
              </h2>

              <p className="mt-3 font-serif text-2xl sm:text-3xl font-semibold tabular-nums text-[#491012]">
                {formattedPrice}
              </p>

              <div className="my-5 h-px w-full bg-gradient-to-r from-[#491012]/20 via-[#491012]/10 to-transparent" />

              <p className="text-sm sm:text-base leading-relaxed text-[#491012]/85 whitespace-pre-line">
                {product.description || "Handcrafted creation from the HOUSE OF REVA atelier."}
              </p>
            </div>

            <div className="space-y-3 pt-2">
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
                className="w-full"
              />

              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full"
                >
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    className="w-full h-11 min-h-[44px] !px-2 sm:!px-3 text-[11px] sm:text-xs tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap"
                  >
                    <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    WhatsApp
                  </LiquidGlassButton>
                </a>

                <a href={`tel:+${whatsappDigits}`} className="block w-full">
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    className="w-full h-11 min-h-[44px] !px-2 sm:!px-3 text-[11px] sm:text-xs tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap"
                  >
                    <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    Call
                  </LiquidGlassButton>
                </a>

                <a href={mailtoUrl} className="block w-full">
                  <LiquidGlassButton
                    variant="glass"
                    size="md"
                    className="w-full h-11 min-h-[44px] !px-2 sm:!px-3 text-[11px] sm:text-xs tracking-[0.1em] sm:tracking-[0.14em] whitespace-nowrap"
                  >
                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                    Email
                  </LiquidGlassButton>
                </a>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#7A3B3A]">
                <Link
                  href={`/products/${product.id}`}
                  className="liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium uppercase tracking-[0.16em] text-[#491012] hover:bg-[#FAF5F0]/45"
                >
                  Open Full Page <ExternalLink className="h-3.5 w-3.5" />
                </Link>

                <button
                  type="button"
                  onClick={handleShare}
                  className="liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium uppercase tracking-[0.16em] text-[#491012] hover:bg-[#FAF5F0]/45 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Link Copied
                    </>
                  ) : (
                    <>
                      <Share2 className="h-3.5 w-3.5" /> Copy Link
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
