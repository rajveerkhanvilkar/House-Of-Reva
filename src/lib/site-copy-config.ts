export type SiteCopyKey =
  | "brand_name"
  | "brand_subtitle"
  | "nav_explore_label"
  | "intro_tagline"
  | "hero_badge"
  | "hero_headline_line1"
  | "hero_headline_line2"
  | "hero_description"
  | "hero_primary_cta"
  | "hero_secondary_cta"
  | "hero_crest_title"
  | "hero_crest_subtitle"
  | "hero_muse_eyebrow"
  | "hero_muse_title"
  | "arrivals_eyebrow"
  | "arrivals_title"
  | "arrivals_cta"
  | "arrivals_empty_title"
  | "arrivals_empty_subtitle"
  | "collections_eyebrow"
  | "collections_title"
  | "collection_card_eyebrow"
  | "collection_1_title"
  | "collection_1_subtitle"
  | "collection_2_title"
  | "collection_2_subtitle"
  | "collection_3_title"
  | "collection_3_subtitle"
  | "catalogue_eyebrow"
  | "catalogue_title"
  | "catalogue_search_placeholder"
  | "catalogue_empty_title"
  | "catalogue_empty_subtitle"
  | "maison_eyebrow"
  | "maison_headline_line1"
  | "maison_headline_line2"
  | "maison_body"
  | "maison_pillar_1_title"
  | "maison_pillar_1_subtitle"
  | "maison_pillar_2_title"
  | "maison_pillar_2_subtitle"
  | "contact_eyebrow"
  | "contact_headline"
  | "contact_description"
  | "contact_name"
  | "contact_city"
  | "contact_phone_display"
  | "contact_whatsapp"
  | "contact_email"
  | "payment_number"
  | "payment_upi_id"
  | "payment_button_label"
  | "footer_copyright_brand"
  | "footer_replay_cta";

export type SiteCopyMap = Record<SiteCopyKey, string>;

export type SiteCopySectionId =
  | "brand"
  | "hero"
  | "collections"
  | "catalogue"
  | "maison"
  | "contact";

export interface SiteCopyFieldMeta {
  key: SiteCopyKey;
  section: SiteCopySectionId;
  label: string;
  multiline?: boolean;
  hint?: string;
}

export const SITE_COPY_SECTIONS: { id: SiteCopySectionId; title: string; subtitle: string }[] = [
  {
    id: "brand",
    title: "Brand, Navbar & Intro",
    subtitle: "Top navigation brand text, CTA pill, and logo intro tagline.",
  },
  {
    id: "hero",
    title: "Hero Banner & Crest Card",
    subtitle: "Main above-the-fold headline, story intro, CTA buttons, and muse label.",
  },
  {
    id: "collections",
    title: "New Arrivals & Featured Collections",
    subtitle: "Section headings, empty drop text, and the 3 capsule titles & subtitles.",
  },
  {
    id: "catalogue",
    title: "Collection Search & Catalogue",
    subtitle: "Catalogue section headings, search input placeholder, and empty-vault text.",
  },
  {
    id: "maison",
    title: "The Maison Story",
    subtitle: "Brand narrative, craftsmanship headline, and the 2 atelier pillars.",
  },
  {
    id: "contact",
    title: "Concierge Contact & Footer",
    subtitle: "Stylist name, city, phone/WhatsApp number, email, and footer copy.",
  },
];

export const SITE_COPY_FIELDS: SiteCopyFieldMeta[] = [
  { key: "brand_name", section: "brand", label: "Brand Name" },
  { key: "brand_subtitle", section: "brand", label: "Navbar Subtitle" },
  { key: "nav_explore_label", section: "brand", label: "Top CTA Button Label" },
  { key: "intro_tagline", section: "brand", label: "Cinematic Intro Tagline" },

  { key: "hero_badge", section: "hero", label: "Hero Top Eyebrow Pill" },
  { key: "hero_headline_line1", section: "hero", label: "Hero Headline — Line 1" },
  { key: "hero_headline_line2", section: "hero", label: "Hero Headline — Line 2" },
  { key: "hero_description", section: "hero", label: "Hero Description", multiline: true },
  { key: "hero_primary_cta", section: "hero", label: "Primary Button Text" },
  { key: "hero_secondary_cta", section: "hero", label: "Secondary Button Text" },
  { key: "hero_crest_title", section: "hero", label: "Crest Card Title" },
  { key: "hero_crest_subtitle", section: "hero", label: "Crest Card Subtitle", multiline: true },
  { key: "hero_muse_eyebrow", section: "hero", label: "Hero Photo Badge Label" },
  { key: "hero_muse_title", section: "hero", label: "Hero Photo Caption Title" },

  { key: "arrivals_eyebrow", section: "collections", label: "New Arrivals Eyebrow" },
  { key: "arrivals_title", section: "collections", label: "New Arrivals Heading" },
  { key: "arrivals_cta", section: "collections", label: "View Catalogue Button Text" },
  { key: "arrivals_empty_title", section: "collections", label: "Empty Arrivals Heading" },
  {
    key: "arrivals_empty_subtitle",
    section: "collections",
    label: "Empty Arrivals Subtitle",
    multiline: true,
  },
  { key: "collections_eyebrow", section: "collections", label: "Collections Eyebrow" },
  { key: "collections_title", section: "collections", label: "Collections Heading" },
  { key: "collection_card_eyebrow", section: "collections", label: "Collection Card Tag" },
  { key: "collection_1_title", section: "collections", label: "Collection Card 1 Title (Sarees)" },
  {
    key: "collection_1_subtitle",
    section: "collections",
    label: "Collection Card 1 Subtitle",
    multiline: true,
  },
  { key: "collection_2_title", section: "collections", label: "Collection Card 2 Title (Bridal)" },
  {
    key: "collection_2_subtitle",
    section: "collections",
    label: "Collection Card 2 Subtitle",
    multiline: true,
  },
  {
    key: "collection_3_title",
    section: "collections",
    label: "Collection Card 3 Title (Anarkalis)",
  },
  {
    key: "collection_3_subtitle",
    section: "collections",
    label: "Collection Card 3 Subtitle",
    multiline: true,
  },

  { key: "catalogue_eyebrow", section: "catalogue", label: "Catalogue Eyebrow" },
  { key: "catalogue_title", section: "catalogue", label: "Catalogue Heading" },
  {
    key: "catalogue_search_placeholder",
    section: "catalogue",
    label: "Search Bar Placeholder Text",
  },
  { key: "catalogue_empty_title", section: "catalogue", label: "Empty Vault Heading" },
  {
    key: "catalogue_empty_subtitle",
    section: "catalogue",
    label: "Empty Vault Subtitle",
    multiline: true,
  },

  { key: "maison_eyebrow", section: "maison", label: "Maison Eyebrow" },
  { key: "maison_headline_line1", section: "maison", label: "Maison Headline — Line 1" },
  { key: "maison_headline_line2", section: "maison", label: "Maison Headline — Line 2" },
  { key: "maison_body", section: "maison", label: "Maison Story Paragraph", multiline: true },
  { key: "maison_pillar_1_title", section: "maison", label: "Pillar 1 Title" },
  { key: "maison_pillar_1_subtitle", section: "maison", label: "Pillar 1 Description", multiline: true },
  { key: "maison_pillar_2_title", section: "maison", label: "Pillar 2 Title" },
  { key: "maison_pillar_2_subtitle", section: "maison", label: "Pillar 2 Description", multiline: true },

  { key: "contact_eyebrow", section: "contact", label: "Contact Section Eyebrow" },
  { key: "contact_headline", section: "contact", label: "Contact Section Headline", multiline: true },
  { key: "contact_description", section: "contact", label: "Contact Description", multiline: true },
  { key: "contact_name", section: "contact", label: "Stylist / Contact Name" },
  { key: "contact_city", section: "contact", label: "Atelier Address / City" },
  { key: "contact_phone_display", section: "contact", label: "Phone Display Text" },
  {
    key: "contact_whatsapp",
    section: "contact",
    label: "WhatsApp / Call Number",
    hint: "Include country code, e.g. +919422886494",
  },
  { key: "contact_email", section: "contact", label: "Atelier Email" },
  {
    key: "payment_number",
    section: "contact",
    label: "GPay / UPI Mobile Number",
    hint: "10-digit payment number shown & launched via Google Pay (e.g. 8805084949)",
  },
  {
    key: "payment_upi_id",
    section: "contact",
    label: "Exact UPI ID (GPay / PhonePe / Paytm)",
    hint: "UPI ID connected to Google Pay, PhonePe & Paytm (default: 8805084949@ybl).",
  },
  { key: "payment_button_label", section: "contact", label: "GPay Button Label" },
  { key: "footer_copyright_brand", section: "contact", label: "Footer Brand Name" },
  { key: "footer_replay_cta", section: "contact", label: "Replay Intro Button Label" },
];

export interface SiteCopyState {
  values: SiteCopyMap;
  overrides: Partial<SiteCopyMap>;
}

export function getDefaultSiteCopy(envOverrides?: Partial<SiteCopyMap>): SiteCopyMap {
  return {
    brand_name: "HOUSE OF REVA",
    brand_subtitle: "Couture Atelier · Pune",
    nav_explore_label: "Explore",
    intro_tagline: "Handcrafted Couture · Silks of Heritage",

    hero_badge: "Couture Atelier · Pune, Maharashtra",
    hero_headline_line1: "Woven in Heritage,",
    hero_headline_line2: "Draped in Liquid Light.",
    hero_description:
      "HOUSE OF REVA crafts heirloom Indian sarees, kurtis, co-ord sets, bridal couture, and luminous festive silhouettes — marrying royal oxblood artistry with whisper-soft champagne silks.",
    hero_primary_cta: "Explore Collection",
    hero_secondary_cta: "The Maison",
    hero_crest_title: "Signature Palace Crest",
    hero_crest_subtitle:
      "Handloom weaves & archival embroidery curated by private appointment.",
    hero_muse_eyebrow: "Editorial Muse",
    hero_muse_title: "Royal Oxblood Banarasi Drape",

    arrivals_eyebrow: "Just Unveiled",
    arrivals_title: "New Arrivals",
    arrivals_cta: "View Entire Catalogue",
    arrivals_empty_title: "Curating Our Next Couture Drop",
    arrivals_empty_subtitle:
      "Published dresses curated by the HOUSE OF REVA atelier will appear here live.",
    collections_eyebrow: "Curated Worlds",
    collections_title: "Featured Collections",
    collection_card_eyebrow: "Explore Capsule",
    collection_1_title: "Heirloom Silk Sarees",
    collection_1_subtitle: "Handwoven Banarasi & Kanjeevaram weaves with liquid drape.",
    collection_2_title: "Bridal Couture",
    collection_2_subtitle:
      "Architectural jharokha motifs & artisanal zardosi heirloom silhouettes.",
    collection_3_title: "Festive Anarkalis",
    collection_3_subtitle: "Fluid chanderi & silk silhouettes luminous from dusk to dawn.",

    catalogue_eyebrow: "Published Atelier Archive",
    catalogue_title: "The Collection",
    catalogue_search_placeholder: "Search dresses, weaves, craft...",
    catalogue_empty_title: "Atelier Vault Opening Soon",
    catalogue_empty_subtitle:
      "New creations appear here live as soon as our curators publish them from the private atelier.",

    maison_eyebrow: "The Maison Story",
    maison_headline_line1: "Rooted in Craft,",
    maison_headline_line2: "Measured in Grace.",
    maison_body:
      "Guided by the sacred lotus and palace jharokha arch of our emblem, HOUSE OF REVA honours timeless Indian textile traditions. Every drape is woven with deep oxblood richness and soft sandstone luminosity — designed to move like still water catching morning light.",
    maison_pillar_1_title: "Artisanal",
    maison_pillar_1_subtitle: "Hand-finished borders, lotus embroidery & archival silk looms.",
    maison_pillar_2_title: "Bespoke",
    maison_pillar_2_subtitle: "Private bridal fittings & personal silhouette consultations.",

    contact_eyebrow: "Private Atelier Concierge",
    contact_headline: "Arrange a Private Viewing or Custom Bridal Fitting",
    contact_description:
      "Connect directly with our couture stylist for availability, measurements, and bespoke colour or drape consultations at our Pune atelier.",
    contact_name: "Tanushree Jadhav",
    contact_city: "Pune, Maharashtra",
    contact_phone_display: "+91 94228 86494",
    contact_whatsapp: "+919422886494",
    contact_email: "tanushreerjadhav15@gmail.com",
    payment_number: "8805084949",
    payment_upi_id: "8805084949@ybl",
    payment_button_label: "Pay with GPay",
    footer_copyright_brand: "HOUSE OF REVA",
    footer_replay_cta: "Replay Brand Intro",
    ...envOverrides,
  };
}
