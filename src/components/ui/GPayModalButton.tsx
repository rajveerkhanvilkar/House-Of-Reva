"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, MessageCircle, Smartphone, Wallet, X } from "lucide-react";
import { buildGPayLinks } from "@/lib/payments";
import { formatInr } from "@/lib/format";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";

interface GPayModalButtonProps {
  paymentNumber: string;
  paymentUpiId?: string;
  payeeName: string;
  amount?: number;
  note?: string;
  label?: string;
  whatsappDigits?: string;
  variant?: "primary" | "glass" | "outline" | "dark-glass";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function GPayModalButton({
  paymentNumber,
  paymentUpiId,
  payeeName,
  amount,
  note,
  label = "Pay with GPay",
  whatsappDigits = "919422886494",
  variant = "glass",
  size = "lg",
  className = "",
}: GPayModalButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const links = useMemo(
    () =>
      buildGPayLinks({
        paymentNumber,
        upiId: paymentUpiId,
        payeeName,
        amount,
        note,
      }),
    [paymentNumber, paymentUpiId, payeeName, amount, note],
  );

  const detectPlatform = () => {
    if (typeof navigator === "undefined") return "desktop";
    const ua = navigator.userAgent || "";
    if (/android/i.test(ua)) return "android";
    if (/iphone|ipad|ipod/i.test(ua)) return "ios";
    return "desktop";
  };

  const handlePayClick = () => {
    const platform = detectPlatform();

    if (platform === "android") {
      // Launch Google Pay directly on Android while also offering fallback modal if still in browser
      window.location.href = links.androidIntentUri;
      window.setTimeout(() => {
        if (document.visibilityState === "visible") {
          setOpen(true);
        }
      }, 950);
      return;
    }

    if (platform === "ios") {
      window.location.href = links.gpayIosUri;
      window.setTimeout(() => {
        if (document.visibilityState === "visible") {
          setOpen(true);
        }
      }, 950);
      return;
    }

    setOpen(true);
  };

  const copyPaymentTarget = async () => {
    try {
      await navigator.clipboard.writeText(links.primaryPayeeTarget);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const whatsappConfirmUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Namaste ${payeeName}, I have sent a GPay payment${
          amount ? ` of ${formatInr(amount)}` : ""
        }${note ? ` for ${note}` : ""} to ${links.formattedNumber}. Please find confirmation attached.`,
      )}`
    : undefined;

  return (
    <>
      <LiquidGlassButton
        type="button"
        variant={variant}
        size={size}
        onClick={handlePayClick}
        className={className}
        aria-label={`${label} via ${links.formattedNumber}`}
      >
        <Wallet className="h-4 w-4" />
        <span>{label}</span>
      </LiquidGlassButton>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Google Pay Direct Payment"
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#3A0706]/40 backdrop-blur-lg"
            onClick={() => setOpen(false)}
          >
            <div
              className="liquid-glass-menu liquid-glass-refract relative w-full max-w-md rounded-[2.25rem] p-6 sm:p-8 text-[#3A0706]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close payment window"
                className="liquid-glass-subtle liquid-jelly float-right relative z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
              >
                <X className="relative z-10 h-4 w-4" />
              </button>

              <div className="relative z-10 space-y-5">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#7A3B3A]">
                    Direct UPI &amp; Google Pay
                  </p>
                  <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
                    {label}
                  </h3>
                  <p className="mt-1 text-xs text-[#7A3B3A]">
                    Pay directly to <strong className="text-[#3A0706]">{payeeName}</strong> (HOUSE
                    OF REVA)
                  </p>
                </div>

                {typeof amount === "number" && amount > 0 && (
                  <div className="liquid-glass-subtle rounded-2xl p-4 flex items-center justify-between">
                    <span className="text-xs font-medium uppercase tracking-[0.18em] text-[#7A3B3A]">
                      Order Valuation
                    </span>
                    <span className="font-serif text-2xl font-semibold tabular-nums text-[#491012]">
                      {formatInr(amount)}
                    </span>
                  </div>
                )}

                <div className="liquid-glass-subtle rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A3B3A]">
                        {links.hasExplicitUpiId ? "Verified UPI ID" : "GPay Phone Number"}
                      </p>
                      <p className="font-serif text-xl font-semibold tracking-wide text-[#3A0706]">
                        {links.primaryPayeeTarget}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={copyPaymentTarget}
                      className="liquid-glass-dark liquid-jelly inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.15em] text-[#FAF5F0] cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  {links.hasExplicitUpiId && (
                    <p className="text-[11px] text-[#7A3B3A]">
                      GPay Number: <span className="font-medium">{links.formattedNumber}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={links.gpayIosUri}
                    data-testid="gpay-direct-link"
                    className="liquid-glass-dark liquid-jelly inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium uppercase tracking-[0.15em] text-[#FAF5F0]"
                  >
                    <Smartphone className="h-4 w-4" /> Open Google Pay
                  </a>
                  <a
                    href={links.upiPayUri}
                    data-testid="upi-fallback-link"
                    className="liquid-glass-subtle liquid-jelly inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-xs font-medium uppercase tracking-[0.15em] text-[#491012]"
                  >
                    <ExternalLink className="h-4 w-4" /> Any UPI App
                  </a>
                </div>

                {whatsappConfirmUrl && (
                  <a
                    href={whatsappConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="liquid-jelly flex w-full items-center justify-center gap-2 rounded-full border border-[#491012]/20 bg-[#FAF5F0]/75 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] hover:bg-[#E4D4C7]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Send Screenshot on WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
