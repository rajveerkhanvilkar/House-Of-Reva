"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Mail, MessageCircle, Phone, Share2, X } from "lucide-react";
import type { Product } from "@/types/product";
import {
  formatEditorialDate,
  formatInr,
  getDiscountPercent,
  getProductImages,
} from "@/lib/format";
import { ProductImageCarousel } from "@/components/ui/ProductImageCarousel";
import { ProductGalleryLightbox } from "@/components/ui/ProductGalleryLightbox";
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
  useEffect(() => {
    if (!product) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <ProductDetailModalInner
      key={product.id}
      product={product}
      onClose={onClose}
      boutiqueEmail={boutiqueEmail}
      boutiqueWhatsapp={boutiqueWhatsapp}
      boutiqueContactName={boutiqueContactName}
      paymentNumber={paymentNumber}
      paymentUpiId={paymentUpiId}
      paymentLabel={paymentLabel}
    />
  );
}

function ProductDetailModalInner({
  product,
  onClose,
  boutiqueEmail,
  boutiqueWhatsapp,
  boutiqueContactName,
  paymentNumber = "8805084949",
  paymentUpiId = "",
  paymentLabel = "Pay with GPay",
}: Omit<ProductDetailModalProps, "product"> & { product: Product }) {
  const [copied, setCopied] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const formattedPrice = formatInr(product.price);
  const discountPct = getDiscountPercent(
    product.price,
    product.mrp,
    product.discount_percent,
  );
  const galleryImages = getProductImages(product);
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/products/${product.id}`
      : `/products/${product.id}`;

  const whatsappDigits = boutiqueWhatsapp.replace(/[^0-9]/g, "");
  const enquiryText = encodeURIComponent(
    `Namaste ${boutiqueContactName} (HOUSE OF REVA), I would love to enquire about "${product.name}" (${formattedPrice}).\nDress Link: ${shareUrl}`,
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
        className="liquid-glass-menu liquid-glass-focal-card relative w-full max-w-[336px] sm:max-w-[520px] md:max-w-3xl lg:max-w-4xl max-h-[86dvh] sm:max-h-[90dvh] rounded-[1.5rem] sm:rounded-[2rem] lg:rounded-[2.25rem] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-6 lg:p-8">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="liquid-glass-subtle liquid-jelly sticky top-0 float-right z-20 inline-flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
          >
            <X className="relative z-10 h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-3.5 sm:gap-6 lg:gap-8 items-start clear-both md:clear-none pt-0.5">
          <div className="md:col-span-6 w-full max-w-[168px] sm:max-w-[215px] md:max-w-none mx-auto">
            <ProductImageCarousel
              images={galleryImages}
              alt={product.name}
              priority
              showExpandButton
              onImageTap={(idx) => setLightboxIndex(idx)}
            />
          </div>

          <div className="md:col-span-6 flex flex-col justify-between space-y-3 sm:space-y-4 lg:space-y-5 pt-0.5 min-w-0">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="inline-flex items-center rounded-full border border-[#491012]/20 bg-[#FAF5F0]/75 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[9.5px] sm:text-[11px] font-medium uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#491012]">
                  {product.category}
                </span>
                {product.created_at && (
                  <span className="text-[10.5px] sm:text-xs text-[#7A3B3A]">
                    Added {formatEditorialDate(product.created_at)}
                  </span>
                )}
              </div>

              <h2 className="mt-1.5 sm:mt-3 font-serif text-xl sm:text-3xl lg:text-4xl font-bold leading-snug sm:leading-tight text-[#320505] [text-shadow:0_0_0.35px_currentColor]">
                {product.name}
              </h2>

              <div className="mt-1.5 sm:mt-2.5 flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                <p className="font-serif text-xl sm:text-3xl lg:text-4xl font-bold tabular-nums text-[#320505] [text-shadow:0_0_0.3px_currentColor]">
                  {formattedPrice}
                </p>
                {discountPct && (
                  <span className="rounded-full bg-[#491012] px-2.5 sm:px-3 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#FAF5F0] shadow-[0_2px_8px_rgba(73,16,18,0.2)]">
                    {discountPct}% OFF
                  </span>
                )}
                {typeof product.mrp === "number" && product.mrp > product.price && (
                  <span className="font-serif text-base sm:text-xl lg:text-2xl font-bold tabular-nums text-[#682A29] [text-shadow:0_0_0.2px_currentColor]">
                    MRP{" "}
                    <span className="text-lg sm:text-2xl lg:text-[1.7rem] line-through decoration-2">
                      {formatInr(product.mrp)}
                    </span>
                  </span>
                )}
              </div>

              <div className="my-2.5 sm:my-4 lg:my-5 h-px w-full bg-gradient-to-r from-[#491012]/20 via-[#491012]/10 to-transparent" />

              <p className="text-xs sm:text-sm lg:text-base font-semibold leading-snug sm:leading-relaxed text-[#3A0706]/90 whitespace-pre-line">
                {product.description || "Handcrafted creation from the HOUSE OF REVA atelier."}
              </p>
            </div>

            <div className="space-y-2 sm:space-y-3 pt-1">
              <GPayModalButton
                paymentNumber={paymentNumber}
                paymentUpiId={paymentUpiId}
                payeeName={boutiqueContactName}
                amount={product.price}
                mrp={product.mrp}
                discountPercent={discountPct}
                note={`HOUSE OF REVA - ${product.name}`}
                productUrl={shareUrl}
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

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[9.5px] sm:text-xs text-[#491012]">
                <Link
                  href={`/products/${product.id}`}
                  onClick={onClose}
                  className="liquid-glass-subtle liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0]"
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    Open Full Page <ExternalLink className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleShare}
                  className="liquid-glass-subtle liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium uppercase tracking-[0.1em] sm:tracking-[0.16em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                >
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {copied ? (
                      <>
                        <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> Copy Link
                      </>
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>
      <ProductGalleryLightbox
        open={lightboxIndex !== null}
        images={galleryImages}
        title={product.name}
        initialIndex={lightboxIndex ?? 0}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
