import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle, Phone } from "lucide-react";
import { fetchPublishedProductById } from "@/lib/products";
import { getDefaultSiteMedia, getSiteMediaState } from "@/lib/site-media";
import { getDefaultSiteCopy, getSiteCopyState } from "@/lib/site-copy";
import { formatEditorialDate, formatInr, getDiscountPercent, getProductImages } from "@/lib/format";
import { Navbar } from "@/components/storefront/Navbar";
import { ProductFullPageGallery } from "@/components/storefront/ProductFullPageGallery";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";
import { GPayModalButton } from "@/components/ui/GPayModalButton";
import { WaterCaustics } from "@/components/ui/WaterCaustics";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, siteMediaState, siteCopyState] = await Promise.all([
    fetchPublishedProductById(id).catch(() => null),
    getSiteMediaState().catch(() => ({ slots: getDefaultSiteMedia(), customSlots: {} })),
    getSiteCopyState().catch(() => ({ values: getDefaultSiteCopy(), overrides: {} })),
  ]);

  if (!product) {
    notFound();
  }

  const copy = siteCopyState.values;
  const siteMediaSlots = siteMediaState.slots;
  const boutiqueEmail = copy.contact_email;
  const boutiqueWhatsapp = copy.contact_whatsapp;
  const boutiquePhoneDisplay = copy.contact_phone_display;
  const boutiqueContactName = copy.contact_name;
  const boutiqueCity = copy.contact_city;

  const reqHeaders = await headers();
  const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host");
  const proto = reqHeaders.get("x-forwarded-proto") || "https";
  const origin = host ? `${proto}://${host}` : "https://house-of-reva-filp.vercel.app";
  const productUrl = `${origin}/products/${product.id}`;

  const whatsappDigits = boutiqueWhatsapp.replace(/[^0-9]/g, "");
  const formattedPrice = formatInr(product.price);
  const discountPct = getDiscountPercent(
    product.price,
    product.mrp,
    product.discount_percent,
  );
  const galleryImages = getProductImages(product);
  const enquiryText = encodeURIComponent(
    `Namaste ${boutiqueContactName} (${copy.brand_name}, ${boutiqueCity}), I would like to enquire about "${product.name}" (${formattedPrice}).\nDress Link: ${productUrl}`,
  );
  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${enquiryText}`
    : `mailto:${boutiqueEmail}?subject=${encodeURIComponent(product.name)}&body=${enquiryText}`;

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <WaterCaustics />
      <Navbar
        logoSrc={siteMediaSlots.brand_logo}
        brandName={copy.brand_name}
        brandSubtitle={copy.brand_subtitle}
        exploreLabel={copy.nav_explore_label}
      />

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-24 sm:pt-32 lg:pt-36 pb-20">
        <Link
          href="/#catalogue"
          className="liquid-glass-subtle liquid-glass-focal liquid-jelly inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] text-[#491012] hover:bg-[#491012] hover:text-[#FAF5F0] mb-6"
        >
          <span className="relative z-10 inline-flex items-center gap-2">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Collection
          </span>
        </Link>

        <div className="liquid-glass liquid-glass-focal-card rounded-3xl sm:rounded-[2.25rem] p-4 sm:p-8 lg:p-10">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 lg:gap-12 items-start">
            <div className="md:col-span-6 w-full max-w-[235px] sm:max-w-[300px] md:max-w-none mx-auto">
              <ProductFullPageGallery
                images={galleryImages}
                productName={product.name}
              />
            </div>

            <div className="md:col-span-6 space-y-4 sm:space-y-6 min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span className="liquid-glass-subtle inline-flex items-center rounded-full px-3 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.18em] sm:tracking-[0.2em] text-[#491012]">
                  {product.category}
                </span>
                <span className="text-[11px] sm:text-xs text-[#7A3B3A]">
                  Curated {formatEditorialDate(product.created_at)}
                </span>
              </div>

              <h1 className="font-serif text-2xl sm:text-5xl font-bold leading-tight text-[#320505] [text-shadow:0_0_0.35px_currentColor]">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-2.5 sm:gap-3.5">
                <p className="font-serif text-2xl sm:text-4xl font-bold tabular-nums text-[#320505] [text-shadow:0_0_0.3px_currentColor]">
                  {formattedPrice}
                </p>
                {discountPct && (
                  <span className="rounded-full bg-[#491012] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[#FAF5F0] shadow-[0_2px_8px_rgba(73,16,18,0.2)]">
                    {discountPct}% OFF
                  </span>
                )}
                {typeof product.mrp === "number" && product.mrp > product.price && (
                  <span className="font-serif text-lg sm:text-2xl font-bold tabular-nums text-[#682A29] [text-shadow:0_0_0.2px_currentColor]">
                    MRP{" "}
                    <span className="text-xl sm:text-[1.7rem] line-through decoration-2">
                      {formatInr(product.mrp)}
                    </span>
                  </span>
                )}
              </div>

              <div className="h-px w-full bg-gradient-to-r from-[#491012]/20 via-[#491012]/10 to-transparent" />

              <p className="text-xs sm:text-base font-semibold leading-relaxed text-[#3A0706]/90 whitespace-pre-line">
                {product.description || `Handcrafted creation from the ${copy.brand_name} atelier.`}
              </p>

              <p className="text-[11px] sm:text-xs text-[#682A29]">
                Atelier Stylist: <strong className="text-[#3A0706]">{boutiqueContactName}</strong>{" "}
                &middot; {boutiqueCity} &middot; {boutiquePhoneDisplay}
              </p>

              <div className="pt-1 sm:pt-2 space-y-2.5 sm:space-y-3">
                <GPayModalButton
                  paymentNumber={copy.payment_number}
                  paymentUpiId={copy.payment_upi_id}
                  payeeName={boutiqueContactName}
                  amount={product.price}
                  mrp={product.mrp}
                  discountPercent={discountPct}
                  note={`${copy.brand_name} - ${product.name}`}
                  productUrl={productUrl}
                  label={`${copy.payment_button_label} · ${formattedPrice}`}
                  whatsappDigits={whatsappDigits}
                  variant="primary"
                  size="lg"
                  className="w-full !py-2.5 sm:!py-3 text-[11px] sm:text-sm"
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
                      className="w-full h-10 lg:h-11 min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                    >
                      <MessageCircle className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                      <span>WhatsApp</span>
                    </LiquidGlassButton>
                  </a>
                  <a href={`tel:+${whatsappDigits}`} className="block w-full min-w-0">
                    <LiquidGlassButton
                      variant="glass"
                      size="sm"
                      className="w-full h-10 lg:h-11 min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                    >
                      <Phone className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                      <span>Call</span>
                    </LiquidGlassButton>
                  </a>
                  <a
                    href={`mailto:${boutiqueEmail}?subject=${encodeURIComponent(`Enquiry: ${product.name}`)}&body=${enquiryText}`}
                    className="block w-full min-w-0"
                  >
                    <LiquidGlassButton
                      variant="glass"
                      size="sm"
                      className="w-full h-10 lg:h-11 min-h-[40px] lg:min-h-[44px] !px-1.5 lg:!px-3 !py-1.5 text-[9px] sm:text-[10px] md:text-[9.5px] lg:text-xs tracking-[0.02em] sm:tracking-[0.06em] md:tracking-[0.03em] lg:tracking-[0.12em] whitespace-nowrap"
                    >
                      <Mail className="h-3 w-3 lg:h-4 lg:w-4 shrink-0" />
                      <span>Email</span>
                    </LiquidGlassButton>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
