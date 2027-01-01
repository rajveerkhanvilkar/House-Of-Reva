"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, ExternalLink, MessageCircle, Smartphone, Wallet, X } from "lucide-react";
import { buildGPayLinks } from "@/lib/payments";
import { formatInr, getDiscountPercent } from "@/lib/format";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";

const subscribeNoop = () => () => {};
const getIsAndroidClient = () =>
  typeof navigator !== "undefined" && /android/i.test(navigator.userAgent || "");
const getIsAndroidServer = () => false;

interface GPayModalButtonProps {
  paymentNumber: string;
  paymentUpiId?: string;
  payeeName: string;
  amount?: number;
  mrp?: number | null;
  discountPercent?: number | null;
  note?: string;
  productUrl?: string;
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
  mrp,
  discountPercent,
  note,
  productUrl,
  label = "Pay with GPay",
  whatsappDigits = "919422886494",
  variant = "glass",
  size = "lg",
  className = "",
}: GPayModalButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [includeAmount, setIncludeAmount] = useState(true);
  const isAndroid = useSyncExternalStore(
    subscribeNoop,
    getIsAndroidClient,
    getIsAndroidServer,
  );

  const links = useMemo(
    () =>
      buildGPayLinks({
        paymentNumber,
        upiId: paymentUpiId,
        payeeName,
        amount,
        note,
        includeAmount,
      }),
    [paymentNumber, paymentUpiId, payeeName, amount, note, includeAmount],
  );

  // Always open the Order Valuation sheet first so buyers review valuation, copy UPI ID, or tap GPay/PhonePe/Paytm
  const handlePayClick = () => {
    setOpen(true);
  };

  const copyPaymentTarget = async () => {
    try {
      await navigator.clipboard.writeText(links.primaryPayeeTarget);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored
    }
  };

  const hasAmount = typeof amount === "number" && Number.isFinite(amount) && amount > 0;
  const discountPct =
    typeof amount === "number" ? getDiscountPercent(amount, mrp, discountPercent) : null;

  const resolvedProductUrl =
    productUrl || (typeof window !== "undefined" ? window.location.href : "");

  const whatsappConfirmUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
        `Namaste ${payeeName}, I have sent a UPI payment${
          hasAmount ? ` of ${formatInr(amount)}` : ""
        }${links.formattedNote ? ` for ${links.formattedNote}` : ""} to ${links.primaryPayeeTarget} (${links.formattedNumber}).${
          resolvedProductUrl ? `\nDress Link: ${resolvedProductUrl}` : ""
        }\nPlease find confirmation attached.`,
      )}`
    : undefined;

  const gpayHref = isAndroid ? links.androidIntentUri : links.gpayIosUri;
  const phonePeHref = isAndroid ? links.phonePeAndroidIntentUri : links.phonePeIosUri;
  const paytmHref = isAndroid ? links.paytmAndroidIntentUri : links.paytmIosUri;
  const otherUpiHref = isAndroid ? links.androidUpiChooserUri : links.upiPayUri;

  return (
    <>
      <LiquidGlassButton
        type="button"
        variant={variant}
        size={size}
        onClick={handlePayClick}
        className={className}
        aria-label={`${label} via ${links.primaryPayeeTarget}`}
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
              className="liquid-glass-menu liquid-glass-focal-card relative w-full max-w-md max-h-[90dvh] rounded-[2.25rem] text-[#3A0706] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close payment window"
                  className="liquid-glass-subtle liquid-jelly float-right relative z-20 inline-flex h-9 w-9 items-center justify-center rounded-full text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] cursor-pointer"
                >
                  <X className="relative z-10 h-4 w-4" />
                </button>

                <div className="relative z-10 space-y-4">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.28em] text-[#7A3B3A]">
                      Direct UPI &amp; Google Pay
                    </p>
                    <h3 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#320505] [text-shadow:0_0_0.3px_currentColor]">
                      Order Valuation{hasAmount ? ` · ${formatInr(amount)}` : ""}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-[#7A3B3A]">
                      Pay directly to <strong className="text-[#3A0706]">{payeeName}</strong> (HOUSE
                      OF REVA)
                    </p>
                  </div>

                  {hasAmount && (
                    <div className="liquid-glass-subtle rounded-2xl p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#7A3B3A]">
                            Order Valuation
                          </span>
                          {discountPct && (
                            <p className="mt-0.5 text-[11px] font-bold text-[#491012]">
                              {typeof mrp === "number" && mrp > amount && (
                                <>
                                  MRP{" "}
                                  <span className="font-serif text-sm sm:text-base font-bold tabular-nums line-through text-[#7A3B3A]">
                                    {formatInr(mrp)}
                                  </span>{" "}
                                  &middot;{" "}
                                </>
                              )}
                              {discountPct}% OFF
                            </p>
                          )}
                        </div>
                        <span className="font-serif text-2xl font-bold tabular-nums text-[#491012]">
                          {formatInr(amount)}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#682A29] truncate">
                        Payment Note: <strong className="text-[#320505]">{links.formattedNote}</strong>
                      </p>
                    </div>
                  )}

                  <div className="rounded-2xl border border-[#491012]/45 bg-gradient-to-br from-[#5E1D1E]/90 via-[#491012]/94 to-[#320505]/96 p-4 space-y-2 text-[#FAF5F0] shadow-[inset_0_1px_0_rgba(255,250,244,0.22),0_12px_26px_-10px_rgba(50,5,5,0.42)]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.2em] text-[#E4D4C7]">
                          Verified UPI ID
                        </p>
                        <p className="font-serif text-lg sm:text-xl font-bold tracking-wide text-[#FAF5F0] truncate">
                          {links.primaryPayeeTarget}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={copyPaymentTarget}
                        className="liquid-glass-dark liquid-jelly shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#FAF5F0] cursor-pointer"
                      >
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                          {copied ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" /> Copy
                            </>
                          )}
                        </span>
                      </button>
                    </div>
                    <p className="text-[11px] text-[#E4D4C7]">
                      GPay / UPI Number:{" "}
                      <span className="font-bold text-[#FAF5F0]">{links.formattedNumber}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={gpayHref}
                      data-testid="gpay-direct-link"
                      className="liquid-glass-dark liquid-jelly inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#FAF5F0] whitespace-nowrap"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Smartphone className="h-3.5 w-3.5 shrink-0" /> Google Pay
                      </span>
                    </a>
                    <a
                      href={phonePeHref}
                      data-testid="phonepe-direct-link"
                      className="liquid-glass-subtle liquid-jelly inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#491012] whitespace-nowrap"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Smartphone className="h-3.5 w-3.5 shrink-0" /> PhonePe
                      </span>
                    </a>
                    <a
                      href={paytmHref}
                      data-testid="paytm-direct-link"
                      className="liquid-glass-subtle liquid-jelly inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#491012] whitespace-nowrap"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 shrink-0" /> Paytm
                      </span>
                    </a>
                    <a
                      href={otherUpiHref}
                      data-testid="upi-fallback-link"
                      className="liquid-glass-subtle liquid-jelly inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-2.5 sm:px-3 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.1em] sm:tracking-[0.12em] text-[#491012] whitespace-nowrap"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" /> Other UPI
                      </span>
                    </a>
                  </div>

                  {hasAmount && (
                    <div className="text-center">
                      <button
                        type="button"
                        onClick={() => setIncludeAmount((prev) => !prev)}
                        className="text-[11px] font-medium text-[#7A3B3A] underline underline-offset-4 hover:text-[#491012] cursor-pointer"
                      >
                        {includeAmount
                          ? "PhonePe/Paytm showing a bank glitch? Tap to open without locked amount"
                          : `Using open-amount mode · Tap to pre-fill ${formatInr(amount)}`}
                      </button>
                    </div>
                  )}

                  {whatsappConfirmUrl && (
                    <a
                      href={whatsappConfirmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-glass-subtle liquid-jelly flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0]"
                    >
                      <span className="relative z-10 inline-flex items-center gap-2">
                        <MessageCircle className="h-3.5 w-3.5" /> Send Screenshot on WhatsApp
                      </span>
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
