/**
 * HOUSE OF REVA — Brand Colour System
 * Extracted directly from the original Logo.jpeg pixel spectrum:
 * - Ink (Dark Oxblood / Royal Garnet): #491012 median, #3A0706 deepest, #4A0F13 core, #5E1D1E soft
 * - Silk Canvas (Warm Champagne / Sandstone): #D0BEB0 median, #E4D4C7 highlight, #B8A594 shadow
 */
export const REVA_PALETTE = {
  oxblood: "#491012",
  oxbloodDeep: "#3A0706",
  garnet: "#4A0F13",
  oxbloodSoft: "#5E1D1E",
  rosewood: "#7A3B3A",
  silkBase: "#D0BEB0",
  silkLight: "#E4D4C7",
  silkMid: "#DDCDC0",
  silkShadow: "#B8A594",
  taupe: "#9E8978",
  cream: "#F4ECE4",
  ivory: "#FAF5F0",
} as const;

export const PRODUCT_CATEGORIES = [
  "Sarees",
  "Kurtis",
  "Co-ord Sets",
  "Kurti Sets",
  "Suits & Dupattas",
  "Anarkalis",
  "Lehengas",
  "Shararas",
  "Bridal Couture",
  "Festive Sets",
  "Couture Gowns",
  "Indo-Western",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
