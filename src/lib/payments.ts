export interface GPayLinkOptions {
  paymentNumber: string;
  upiId?: string;
  payeeName: string;
  amount?: number;
  note?: string;
}

export interface GPayLinks {
  upiPayUri: string;
  gpayIosUri: string;
  androidIntentUri: string;
  primaryPayeeTarget: string;
  formattedNumber: string;
  hasExplicitUpiId: boolean;
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits || "8805084949";
}

export function buildGPayLinks({
  paymentNumber,
  upiId,
  payeeName,
  amount,
  note,
}: GPayLinkOptions): GPayLinks {
  const formattedNumber = normalizeIndianMobile(paymentNumber || "8805084949");
  const cleanUpi = (upiId ?? "").trim();
  const hasExplicitUpiId = cleanUpi.includes("@");
  const primaryPayeeTarget = hasExplicitUpiId ? cleanUpi : formattedNumber;

  const params = new URLSearchParams({
    pa: primaryPayeeTarget,
    pn: (payeeName || "Tanushree Jadhav").trim(),
    cu: "INR",
    tn: (note || "HOUSE OF REVA Couture Order").trim().slice(0, 80),
  });

  if (typeof amount === "number" && Number.isFinite(amount) && amount > 0) {
    params.set("am", amount.toFixed(2));
  }

  const queryString = params.toString();

  return {
    upiPayUri: `upi://pay?${queryString}`,
    gpayIosUri: `tez://upi/pay?${queryString}`,
    androidIntentUri: `intent://pay?${queryString}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
    primaryPayeeTarget,
    formattedNumber,
    hasExplicitUpiId,
  };
}
