import { describe, expect, it } from "vitest";
import {
  formatInr,
  getDiscountPercent,
  getProductImages,
  normalizeProductImages,
  parseOptionalDiscount,
  parseOptionalMrp,
} from "@/lib/format";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";
import {
  evaluatePasswordStrength,
  validateImageFile,
  validateProductInput,
} from "@/lib/validation";
import {
  createLocalSessionToken,
  hashPassword,
  verifyPasswordHash,
  verifyLocalSessionToken,
} from "@/lib/local-auth";
import { getDefaultSiteMedia, SITE_MEDIA_SLOTS } from "@/lib/site-media";
import { getDefaultSiteCopy, SITE_COPY_FIELDS, SITE_COPY_SECTIONS } from "@/lib/site-copy";
import { buildGPayLinks } from "@/lib/payments";
import {
  getFirebasePublicConfig,
  getFirebaseServerConfig,
  normalizeFirebasePrivateKey,
} from "@/lib/firebase/config";

describe("formatInr", () => {
  it("formats whole numbers using Indian currency grouping", () => {
    expect(formatInr(48500)).toBe("₹48,500");
    expect(formatInr(125000)).toBe("₹1,25,000");
  });

  it("preserves two decimals for fractional amounts", () => {
    expect(formatInr(1999.5)).toBe("₹1,999.50");
  });
});

describe("validateProductInput", () => {
  it("accepts valid dress details", () => {
    const res = validateProductInput({
      name: "Noor Oxblood Silk Saree",
      price: "54000",
      description: "Pure Kanjeevaram handwoven silk.",
      image_url:
        "https://firebasestorage.googleapis.com/v0/b/house-of-reva.firebasestorage.app/o/media%2F1.jpg?alt=media",
      category: "Sarees",
      is_published: true,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.data.price).toBe(54000);
      expect(res.data.is_published).toBe(true);
    }

    const kurtiRes = validateProductInput({
      name: "Chanderi Velvet Kurti Set",
      price: "12500",
      mrp: "16000",
      image_url: "/images/collection-anarkali.jpg",
      category: "Co-ord Sets",
      is_published: true,
    });
    expect(kurtiRes.ok).toBe(true);
    if (kurtiRes.ok) {
      expect(kurtiRes.data.price).toBe(12500);
      expect(kurtiRes.data.mrp).toBe(16000);
    }

    expect(parseOptionalMrp("18,500")).toBe(18500);
    expect(parseOptionalMrp("")).toBeNull();
    expect(getDiscountPercent(12000, 16000)).toBe(25);
    expect(getDiscountPercent(16000, 16000)).toBeNull();
  });

  it("rejects zero or negative prices, invalid MRP, and missing photos", () => {
    const badPrice = validateProductInput({
      name: "Test Dress",
      price: -100,
      image_url: "https://example.com/a.jpg",
      category: "Sarees",
    });
    expect(badPrice.ok).toBe(false);

    const lowerMrp = validateProductInput({
      name: "Test Dress",
      price: 15000,
      mrp: 12000,
      image_url: "https://example.com/a.jpg",
      category: "Sarees",
    });
    expect(lowerMrp.ok).toBe(false);

    const missingImg = validateProductInput({
      name: "Test Dress",
      price: 15000,
      image_url: "",
      category: "Sarees",
    });
    expect(missingImg.ok).toBe(false);
  });
});

describe("validateImageFile", () => {
  it("accepts supported luxury image formats under 10MB", () => {
    expect(validateImageFile({ type: "image/jpeg", size: 512000, name: "saree.jpg" })).toBeNull();
    expect(validateImageFile({ type: "image/png", size: 1024000, name: "dress.png" })).toBeNull();
    expect(validateImageFile({ type: "image/webp", size: 2048000, name: "bridal.webp" })).toBeNull();
  });

  it("rejects invalid mime types and oversized images", () => {
    expect(validateImageFile({ type: "image/svg+xml", size: 2048, name: "bad.svg" })).not.toBeNull();
    expect(validateImageFile({ type: "image/jpeg", size: 11 * 1024 * 1024, name: "big.jpg" })).not.toBeNull();
  });
});

describe("evaluatePasswordStrength", () => {
  it("identifies weak vs strong vault passwords", () => {
    expect(evaluatePasswordStrength("abc").score).toBeLessThan(2);
    const strong = evaluatePasswordStrength("RevaCouture#2026!");
    expect(strong.score).toBeGreaterThanOrEqual(3);
    expect(strong.checks.length).toBe(true);
    expect(strong.checks.symbol).toBe(true);
  });
});

describe("checkRateLimit", () => {
  it("allows requests within quota and blocks once exceeded", () => {
    const key = `test-key-${Date.now()}`;
    resetRateLimit(key);
    expect(checkRateLimit(key, { windowMs: 60000, maxRequests: 2 }).allowed).toBe(true);
    expect(checkRateLimit(key, { windowMs: 60000, maxRequests: 2 }).allowed).toBe(true);
    const third = checkRateLimit(key, { windowMs: 60000, maxRequests: 2, blockDurationMs: 30000 });
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
    resetRateLimit(key);
  });
});

describe("local-auth scrypt & HMAC session", () => {
  it("hashes and verifies passwords safely without plaintext storage", () => {
    const hash = hashPassword("SecretCouture#99");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPasswordHash("SecretCouture#99", hash)).toBe(true);
    expect(verifyPasswordHash("wrongpass", hash)).toBe(false);
  });

  it("signs and verifies HMAC session tokens", () => {
    process.env.ADMIN_SESSION_SECRET = "unit-test-secret-minimum-32-characters-long";
    const token = createLocalSessionToken("rajveer", "rajveer@houseofreva.com");
    const verified = verifyLocalSessionToken(token);
    expect(verified).toEqual({ username: "rajveer", email: "rajveer@houseofreva.com" });
    expect(verifyLocalSessionToken(token + "tamper")).toBeNull();
  });
});

describe("site-media landing slot configuration", () => {
  it("provides authentic default artwork for all seven landing slots", () => {
    const defaults = getDefaultSiteMedia();
    expect(SITE_MEDIA_SLOTS).toHaveLength(7);
    expect(defaults.hero_image).toBe("/images/hero-couture.jpg");
    expect(defaults.hero_crest).toBe("/brand/Logo.jpeg");
    expect(defaults.brand_logo).toBe("/brand/logo.png");
    expect(defaults.maison_image).toBe("/images/maison-atelier.jpg");
  });
});

describe("firebase config validation", () => {
  it("rejects placeholder credentials cleanly before live Firebase keys are supplied", () => {
    const prevKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const prevProj = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const prevPriv = process.env.FIREBASE_PRIVATE_KEY;

    process.env.NEXT_PUBLIC_FIREBASE_API_KEY = "your-firebase-web-api-key";
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "your-project-id";
    process.env.FIREBASE_PRIVATE_KEY = "-----BEGIN PRIVATE KEY-----\\nyour-private-key\\n-----END PRIVATE KEY-----\\n";

    expect(getFirebasePublicConfig()).toBeNull();
    expect(getFirebaseServerConfig()).toBeNull();

    if (prevKey === undefined) delete process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    else process.env.NEXT_PUBLIC_FIREBASE_API_KEY = prevKey;
    if (prevProj === undefined) delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    else process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = prevProj;
    if (prevPriv === undefined) delete process.env.FIREBASE_PRIVATE_KEY;
    else process.env.FIREBASE_PRIVATE_KEY = prevPriv;
  });

  it("normalizes quoted, escaped, and space-separated FIREBASE_PRIVATE_KEY values", () => {
    const quotedEscaped = '"-----BEGIN PRIVATE KEY-----\\nMIIEvQIBADANBgkqhkiG9w0BAQEF\\n-----END PRIVATE KEY-----\\n"';
    const normalized = normalizeFirebasePrivateKey(quotedEscaped);
    expect(normalized.startsWith("-----BEGIN PRIVATE KEY-----\n")).toBe(true);
    expect(normalized.endsWith("\n-----END PRIVATE KEY-----\n")).toBe(true);
    expect(normalized).not.toContain('"');

    const singleLine = "-----BEGIN PRIVATE KEY----- MIIEvQIBADAN BgkqhkiG9w0BAQEF -----END PRIVATE KEY-----";
    const normalizedSingle = normalizeFirebasePrivateKey(singleLine);
    expect(normalizedSingle).toContain("-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEF\n-----END PRIVATE KEY-----\n");
  });
});

describe("site-copy configuration", () => {
  it("provides full default brand copy across all website sections", () => {
    const defaults = getDefaultSiteCopy();
    expect(SITE_COPY_SECTIONS).toHaveLength(6);
    expect(SITE_COPY_FIELDS.length).toBeGreaterThanOrEqual(40);
    expect(defaults.brand_name).toBe("HOUSE OF REVA");
    expect(defaults.hero_headline_line1).toBe("Woven in Heritage,");
    expect(defaults.contact_name).toBe("Tanushree Jadhav");
    expect(defaults.contact_city).toBe("Pune, Maharashtra");
    expect(defaults.contact_email).toBe("tanushreerjadhav15@gmail.com");
    expect(defaults.payment_number).toBe("8805084949");
    expect(defaults.payment_upi_id).toBe("8805084949@ybl");
  });
});

describe("buildGPayLinks payment URI builder", () => {
  it("constructs RFC-3986 encoded GPay, PhonePe, Paytm, and UPI URIs defaulting to 8805084949@ybl", () => {
    const links = buildGPayLinks({
      paymentNumber: "+91 8805084949",
      payeeName: "Tanushree Jadhav",
      amount: 1400,
      note: "Chanderi material dress!",
    });
    expect(links.formattedNumber).toBe("8805084949");
    expect(links.hasExplicitUpiId).toBe(true);
    expect(links.primaryPayeeTarget).toBe("8805084949@ybl");
    expect(links.formattedNote).toBe("Chanderi material dress");
    expect(links.upiPayUri).toContain("upi://pay?");
    expect(links.upiPayUri).toContain("pa=8805084949%40ybl");
    expect(links.upiPayUri).toContain("pn=Tanushree%20Jadhav");
    expect(links.upiPayUri).toContain("am=1400");
    expect(links.upiPayUri).toContain("cu=INR");
    expect(links.upiPayUri).toContain("tn=Chanderi%20material%20dress");
    expect(links.upiPayUri).not.toContain("+");
    expect(links.gpayIosUri).toContain("gpay://upi/pay?");
    expect(links.phonePeIosUri).toContain("phonepe://pay?");
    expect(links.paytmIosUri).toContain("paytmmp://pay?");
    expect(links.androidIntentUri).toContain(
      "intent://pay?",
    );
    expect(links.androidIntentUri).toContain(
      "package=com.google.android.apps.nbu.paisa.user",
    );
    expect(links.phonePeAndroidIntentUri).toContain("package=com.phonepe.app");
    expect(links.paytmAndroidIntentUri).toContain("package=net.one97.paytm");

    const openAmount = buildGPayLinks({
      paymentNumber: "8805084949",
      upiId: "8805084949@okaxis",
      payeeName: "Tanushree Jadhav",
      amount: 1400,
      includeAmount: false,
    });
    expect(openAmount.hasExplicitUpiId).toBe(true);
    expect(openAmount.upiPayUri).toContain("pa=8805084949%40okaxis");
    expect(openAmount.upiPayUri).not.toContain("am=");
  });
});

describe("discount percentage and multi-photo sequence helpers", () => {
  it("computes and parses discount percentages cleanly from MRP or explicit override", () => {
    expect(parseOptionalDiscount("20")).toBe(20);
    expect(parseOptionalDiscount(16)).toBe(16);
    expect(parseOptionalDiscount("15%")).toBe(15);
    expect(parseOptionalDiscount("120")).toBeNull();
    expect(getDiscountPercent(54000, 64000)).toBe(16);
    expect(getDiscountPercent(850, null, 15)).toBe(15);
    expect(getDiscountPercent(60000, 50000)).toBeNull();
  });

  it("normalizes 1 to 4 sequential dress photos and preserves cover alignment", () => {
    const gallery = normalizeProductImages(
      [
        { url: "/images/collection-silk.jpg", path: "products/1.jpg" },
        { url: "/images/collection-bridal.jpg", path: "products/2.jpg" },
        { url: "/images/collection-silk.jpg", path: "dup.jpg" },
        { url: "/images/collection-festive.jpg", path: "products/3.jpg" },
        { url: "/images/maison-atelier.jpg", path: "products/4.jpg" },
        { url: "/images/hero-saree.jpg", path: "products/5.jpg" },
      ],
      "/images/fallback.jpg",
    );
    expect(gallery).toHaveLength(4);
    expect(gallery.map((g) => g.url)).toEqual([
      "/images/collection-silk.jpg",
      "/images/collection-bridal.jpg",
      "/images/collection-festive.jpg",
      "/images/maison-atelier.jpg",
    ]);

    const singleFallback = getProductImages({
      image_url: "/images/collection-silk.jpg",
      image_path: null,
    });
    expect(singleFallback).toHaveLength(1);
    expect(singleFallback[0].url).toBe("/images/collection-silk.jpg");
  });

  it("validates sequential images and discount_percent in validateProductInput", () => {
    const okResult = validateProductInput({
      name: "Emerald Bridal Silk",
      price: "54000",
      mrp: "64000",
      discount_percent: "16",
      description: "Rich brocade weave.",
      image_url: "",
      images: [
        { url: "/images/collection-silk.jpg", path: "p/1.jpg" },
        { url: "/images/collection-bridal.jpg", path: "p/2.jpg" },
      ],
      category: "Bridal Couture",
      is_published: true,
    });
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.data.image_url).toBe("/images/collection-silk.jpg");
      expect(okResult.data.images).toHaveLength(2);
      expect(okResult.data.discount_percent).toBe(16);
    }

    const badDiscount = validateProductInput({
      name: "Invalid Discount Dress",
      price: "54000",
      discount_percent: "105",
      image_url: "/images/collection-silk.jpg",
      category: "Sarees",
      is_published: true,
    });
    expect(badDiscount.ok).toBe(false);
  });
});
