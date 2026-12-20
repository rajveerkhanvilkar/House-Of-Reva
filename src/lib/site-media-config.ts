export type SiteMediaSlotKey =
  | "hero_image"
  | "hero_crest"
  | "collection_silk"
  | "collection_bridal"
  | "collection_anarkali"
  | "maison_image"
  | "brand_logo";

export interface SiteMediaSlotMeta {
  key: SiteMediaSlotKey;
  label: string;
  section: string;
  defaultUrl: string;
  description: string;
}

export const SITE_MEDIA_SLOTS: SiteMediaSlotMeta[] = [
  {
    key: "hero_image",
    label: "Hero Editorial Photograph",
    section: "Hero Section",
    defaultUrl: "/images/hero-couture.jpg",
    description: "Main right-side luxury couture portrait shown immediately after the intro.",
  },
  {
    key: "hero_crest",
    label: "Signature Palace Crest Thumbnail",
    section: "Hero Section",
    defaultUrl: "/brand/Logo.jpeg",
    description: "Square emblem card displayed beneath the Hero headline buttons.",
  },
  {
    key: "collection_silk",
    label: "Heirloom Silk Sarees Card",
    section: "Featured Collections",
    defaultUrl: "/images/collection-silk.jpg",
    description: "First collection card linking to the Sarees category.",
  },
  {
    key: "collection_bridal",
    label: "Bridal Couture Card",
    section: "Featured Collections",
    defaultUrl: "/images/collection-bridal.jpg",
    description: "Second collection card linking to Bridal Couture.",
  },
  {
    key: "collection_anarkali",
    label: "Festive Anarkalis Card",
    section: "Featured Collections",
    defaultUrl: "/images/collection-anarkali.jpg",
    description: "Third collection card linking to Anarkalis.",
  },
  {
    key: "maison_image",
    label: "The Maison Story Atelier Photo",
    section: "The Maison",
    defaultUrl: "/images/maison-atelier.jpg",
    description: "Craftsmanship photograph displayed inside The Maison Story section.",
  },
  {
    key: "brand_logo",
    label: "Brand Crest & Intro Logo",
    section: "Navbar, Intro & Footer",
    defaultUrl: "/brand/logo.png",
    description: "Brand emblem used in the top navigation bar, footer, and intro.",
  },
];

export type SiteMediaMap = Record<SiteMediaSlotKey, string>;

export interface SiteMediaState {
  slots: SiteMediaMap;
  customSlots: Partial<Record<SiteMediaSlotKey, { url: string; image_path?: string | null }>>;
}

export interface StaticPhotoItem {
  id: string;
  title: string;
  image_url: string;
  image_path?: string | null;
  created_at: string;
}

export function getDefaultSiteMedia(): SiteMediaMap {
  return {
    hero_image: "/images/hero-couture.jpg",
    hero_crest: "/brand/Logo.jpeg",
    collection_silk: "/images/collection-silk.jpg",
    collection_bridal: "/images/collection-bridal.jpg",
    collection_anarkali: "/images/collection-anarkali.jpg",
    maison_image: "/images/maison-atelier.jpg",
    brand_logo: "/brand/logo.png",
  };
}
