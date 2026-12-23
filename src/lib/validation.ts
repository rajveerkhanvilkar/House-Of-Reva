import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES, PRODUCT_CATEGORIES } from "@/lib/theme";
import type { ProductInput } from "@/types/product";

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationError {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string>;
}

/** Validate and normalize product creation/update payloads on both client and server. */
export function validateProductInput(raw: Record<string, unknown>): ValidationResult<ProductInput> | ValidationError {
  const fieldErrors: Record<string, string> = {};

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (name.length < 2) {
    fieldErrors.name = "Dress name must be at least 2 characters.";
  } else if (name.length > 140) {
    fieldErrors.name = "Dress name must be 140 characters or fewer.";
  }

  const parsedPrice =
    typeof raw.price === "number"
      ? raw.price
      : typeof raw.price === "string"
        ? Number(raw.price.replace(/,/g, "").trim())
        : Number.NaN;

  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    fieldErrors.price = "Please enter a valid positive selling price in ₹.";
  } else if (parsedPrice > 100000000) {
    fieldErrors.price = "Price exceeds maximum supported valuation.";
  }

  let parsedMrp: number | null = null;
  const rawMrpMissing =
    raw.mrp === undefined ||
    raw.mrp === null ||
    (typeof raw.mrp === "string" && raw.mrp.trim() === "");

  if (!rawMrpMissing) {
    const candidateMrp =
      typeof raw.mrp === "number"
        ? raw.mrp
        : typeof raw.mrp === "string"
          ? Number(raw.mrp.replace(/,/g, "").trim())
          : Number.NaN;

    if (!Number.isFinite(candidateMrp) || candidateMrp <= 0) {
      fieldErrors.mrp = "Please enter a valid positive MRP in ₹.";
    } else if (candidateMrp > 100000000) {
      fieldErrors.mrp = "MRP exceeds maximum supported valuation.";
    } else if (Number.isFinite(parsedPrice) && candidateMrp < parsedPrice) {
      fieldErrors.mrp = "MRP (original price) must be greater than or equal to the discounted price.";
    } else {
      parsedMrp = Math.round(candidateMrp * 100) / 100;
    }
  }

  const description = typeof raw.description === "string" ? raw.description.trim() : "";
  if (description.length > 3000) {
    fieldErrors.description = "Description must be 3000 characters or fewer.";
  }

  const category = typeof raw.category === "string" ? raw.category.trim() : "";
  if (!category) {
    fieldErrors.category = "Please select a category.";
  } else if (
    !PRODUCT_CATEGORIES.includes(category as (typeof PRODUCT_CATEGORIES)[number]) &&
    category.length > 60
  ) {
    fieldErrors.category = "Invalid category.";
  }

  const imageUrl = typeof raw.image_url === "string" ? raw.image_url.trim() : "";
  if (!imageUrl) {
    fieldErrors.image_url = "Please upload a product photograph.";
  } else {
    const isHttps = imageUrl.startsWith("https://");
    const isHttp = imageUrl.startsWith("http://");
    const isRelative = imageUrl.startsWith("/");
    if (!isHttps && !isHttp && !isRelative) {
      fieldErrors.image_url = "Invalid image URL format.";
    }
  }

  const imagePath =
    typeof raw.image_path === "string" && raw.image_path.trim().length > 0
      ? raw.image_path.trim()
      : null;

  const isPublished = Boolean(raw.is_published);

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: Object.values(fieldErrors)[0],
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      name,
      price: Math.round(parsedPrice * 100) / 100,
      mrp: parsedMrp,
      description,
      image_url: imageUrl,
      image_path: imagePath,
      category,
      is_published: isPublished,
    },
  };
}

/** Validate uploaded image file mime type and size before sending to Firebase Storage. */
export function validateImageFile(file: { type: string; size: number; name?: string }): string | null {
  const mime = file.type.toLowerCase();
  const validMime = ACCEPTED_IMAGE_TYPES.includes(mime as (typeof ACCEPTED_IMAGE_TYPES)[number]);
  const ext = file.name?.split(".").pop()?.toLowerCase() ?? "";
  const validExt = ["jpg", "jpeg", "png", "webp"].includes(ext);

  if (!validMime && !validExt) {
    return "Unsupported format. Please upload a JPG, JPEG, PNG, or WEBP photograph.";
  }
  if (file.size <= 0) {
    return "The selected image file appears to be empty.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image exceeds the 10 MB limit. Please choose a smaller file.";
  }
  return null;
}

export interface PasswordStrength {
  score: number; // 0..4
  label: "Weak" | "Fair" | "Strong" | "Couture Vault";
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
    symbol: boolean;
  };
}

/** Evaluate password strength for admin password updates. */
export function evaluatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    length: password.length >= 10,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };

  const met = Object.values(checks).filter(Boolean).length;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (checks.length && checks.uppercase && checks.lowercase) score += 1;
  if (checks.number) score += 1;
  if (checks.symbol && password.length >= 12) score += 1;

  const labels: PasswordStrength["label"][] = ["Weak", "Weak", "Fair", "Strong", "Couture Vault"];
  const bounded = Math.min(4, Math.max(0, met >= 5 && password.length >= 12 ? 4 : score));

  return {
    score: bounded,
    label: labels[bounded],
    checks,
  };
}
