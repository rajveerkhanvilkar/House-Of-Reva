export const DEFAULT_PAYMENT_NUMBER = "8805084949";
export const DEFAULT_PAYMENT_UPI_ID = "8805084949@ybl";

export interface GPayLinkOptions {
  paymentNumber: string;
  upiId?: string;
  payeeName: string;
  amount?: number;
  note?: string;
  includeAmount?: boolean;
}

export interface GPayLinks {
  upiPayUri: string;
  androidUpiChooserUri: string;
  gpayIosUri: string;
  gpayLegacyIosUri: string;
  androidIntentUri: string;
  phonePeIosUri: string;
  phonePeAndroidIntentUri: string;
  paytmIosUri: string;
  paytmAndroidIntentUri: string;
  primaryPayeeTarget: string;
  formattedNumber: string;
  formattedNote: string;
  hasExplicitUpiId: boolean;
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits || DEFAULT_PAYMENT_NUMBER;
}

/**
 * Strips punctuation/symbols that trigger strict NPCI / PhonePe / Paytm URI validation
 * errors on iOS and Android, keeping crisp human-readable text.
 */
export function sanitizeUpiText(raw: string | undefined, fallback: string, maxLen = 50): string {
  const cleaned = (raw ?? "")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen)
    .trim();
  return cleaned || fallback;
}

export function buildGPayLinks({
  paymentNumber,
  upiId,
  payeeName,
  amount,
  note,
  includeAmount = true,
}: GPayLinkOptions): GPayLinks {
  const formattedNumber = normalizeIndianMobile(paymentNumber || DEFAULT_PAYMENT_NUMBER);
  const cleanUpi = (upiId ?? "").trim().replace(/\s+/g, "");
  const resolvedUpi = cleanUpi.includes("@") ? cleanUpi : DEFAULT_PAYMENT_UPI_ID;
  const hasExplicitUpiId = resolvedUpi.includes("@");
  const primaryPayeeTarget = resolvedUpi;

  const cleanPayeeName = sanitizeUpiText(payeeName, "Tanushree Jadhav", 40);
  const formattedNote = sanitizeUpiText(note, "HOUSE OF REVA Couture Order", 50);

  // Strict RFC 3986 encoding (%20 for spaces, never '+') required by iOS PhonePe, Paytm, and GPay parsers
  const pairs: Array<[string, string]> = [
    ["pa", primaryPayeeTarget],
    ["pn", cleanPayeeName],
  ];

  if (includeAmount && typeof amount === "number" && Number.isFinite(amount) && amount > 0) {
    const formattedAmount = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    pairs.push(["am", formattedAmount]);
  }

  pairs.push(["cu", "INR"]);
  pairs.push(["tn", formattedNote]);

  const queryString = pairs
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join("&");

  return {
    upiPayUri: `upi://pay?${queryString}`,
    androidUpiChooserUri: `intent://pay?${queryString}#Intent;scheme=upi;end`,
    gpayIosUri: `gpay://upi/pay?${queryString}`,
    gpayLegacyIosUri: `tez://upi/pay?${queryString}`,
    androidIntentUri: `intent://pay?${queryString}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
    phonePeIosUri: `phonepe://pay?${queryString}`,
    phonePeAndroidIntentUri: `intent://pay?${queryString}#Intent;scheme=upi;package=com.phonepe.app;end`,
    paytmIosUri: `paytmmp://pay?${queryString}`,
    paytmAndroidIntentUri: `intent://pay?${queryString}#Intent;scheme=upi;package=net.one97.paytm;end`,
    primaryPayeeTarget,
    formattedNumber,
    formattedNote,
    hasExplicitUpiId,
  };
}
