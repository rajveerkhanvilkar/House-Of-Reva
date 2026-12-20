import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, MessageCircle, Phone } from "lucide-react";
import { fetchPublishedProductById } from "@/lib/products";
import { getDefaultSiteMedia, getSiteMediaState } from "@/lib/site-media";
import { getDefaultSiteCopy, getSiteCopyState } from "@/lib/site-copy";
import { formatEditorialDate, formatInr } from "@/lib/format";
import { Navbar } from "@/components/storefront/Navbar";
import { ProductImageFrame } from "@/components/ui/ProductImageFrame";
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

  const whatsappDigits = boutiqueWhatsapp.replace(/[^0-9]/g, "");
  const formattedPrice = formatInr(product.price);
  const enquiryText = encodeURIComponent(
    `Namaste ${boutiqueContactName} (${copy.brand_name}, ${boutiqueCity}), I would like to enquire about "${product.name}" (${formattedPrice}).`,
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

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-28 sm:pt-36 pb-20">
        <Link
          href="/#catalogue"
          className="liquid-jelly inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium uppercase tracking-[0.18em] text-[#491012] hover:bg-[#FAF5F0]/45 mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Collection
        </Link>

        <div className="liquid-glass rounded-[2.25rem] p-5 sm:p-8 lg:p-10">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="md:col-span-6">
              <ProductImageFrame src={product.image_url} alt={product.name} priority />
            </div>

            <div className="md:col-span-6 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="liquid-glass-subtle inline-flex items-center rounded-full px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-[#491012]">
                  {product.category}
                </span>
                <span className="text-xs text-[#7A3B3A]">
                  Curated {formatEditorialDate(product.created_at)}
                </span>
              </div>

              <h1 className="font-serif text-3xl sm:text-5xl font-semibold leading-tight text-[#3A0706]">
                {product.name}
              </h1>

              <p className="font-serif text-3xl sm:text-4xl font-semibold tabular-nums text-[#491012]">
                {formattedPrice}
              </p>

              <div className="h-px w-full bg-gradient-to-r from-[#491012]/20 via-[#491012]/10 to-transparent" />

              <p className="text-sm sm:text-base leading-relaxed text-[#491012]/85 whitespace-pre-line">
                {product.description || `Handcrafted creation from the ${copy.brand_name} atelier.`}
              </p>

              <p className="text-xs text-[#7A3B3A]">
                Atelier Stylist: <strong className="text-[#3A0706]">{boutiqueContactName}</strong>{" "}
                &middot; {boutiqueCity}
              </p>

              <div className="pt-2 space-y-3">
                <GPayModalButton
                  paymentNumber={copy.payment_number}
                  paymentUpiId={copy.payment_upi_id}
                  payeeName={boutiqueContactName}
                  amount={product.price}
                  note={`${copy.brand_name} - ${product.name}`}
                  label={`${copy.payment_button_label} · ${formattedPrice}`}
                  whatsappDigits={whatsappDigits}
                  variant="primary"
                  size="lg"
                  className="w-full"
                />

                <div className="flex flex-col sm:flex-row gap-3">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1"
                  >
                    <LiquidGlassButton variant="glass" size="lg" className="w-full">
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp {boutiqueContactName.split(" ")[0]}
                    </LiquidGlassButton>
                  </a>
                  <a href={`tel:+${whatsappDigits}`}>
                    <LiquidGlassButton variant="glass" size="lg" className="w-full sm:w-auto">
                      <Phone className="h-4 w-4" />
                      {boutiquePhoneDisplay}
                    </LiquidGlassButton>
                  </a>
                  <a
                    href={`mailto:${boutiqueEmail}?subject=${encodeURIComponent(`Enquiry: ${product.name}`)}&body=${enquiryText}`}
                  >
                    <LiquidGlassButton variant="glass" size="lg" className="w-full sm:w-auto">
                      <Mail className="h-4 w-4" />
                      Email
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
