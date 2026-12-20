import { fetchPublishedProducts } from "@/lib/products";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getSiteMediaState } from "@/lib/site-media";
import { getSiteCopyState } from "@/lib/site-copy";
import { BoutiqueExperience } from "@/components/storefront/BoutiqueExperience";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ products, configured }, siteMediaState, siteCopyState] = await Promise.all([
    fetchPublishedProducts(),
    getSiteMediaState(),
    getSiteCopyState(),
  ]);
  const copy = siteCopyState.values;

  return (
    <BoutiqueExperience
      initialProducts={products}
      isBackendConfigured={configured}
      useFirebaseRealtime={isFirebaseConfigured()}
      boutiqueEmail={copy.contact_email}
      boutiqueWhatsapp={copy.contact_whatsapp}
      boutiquePhoneDisplay={copy.contact_phone_display}
      boutiqueContactName={copy.contact_name}
      boutiqueCity={copy.contact_city}
      siteMedia={siteMediaState.slots}
      siteCopy={copy}
    />
  );
}
