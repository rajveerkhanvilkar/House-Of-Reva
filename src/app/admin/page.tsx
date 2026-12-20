import { redirect } from "next/navigation";
import { getAuthorizedAdmin } from "@/lib/firebase/server";
import { fetchAllAdminProducts } from "@/lib/products";
import { getSiteMediaState, listStaticPhotos } from "@/lib/site-media";
import { getSiteCopyState } from "@/lib/site-copy";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthorizedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [products, siteMedia, staticPhotos, siteCopy] = await Promise.all([
    fetchAllAdminProducts(),
    getSiteMediaState(),
    listStaticPhotos(),
    getSiteCopyState(),
  ]);

  return (
    <AdminDashboardClient
      initialProducts={products}
      initialSiteMedia={siteMedia}
      initialStaticPhotos={staticPhotos}
      initialSiteCopy={siteCopy}
      adminEmail={admin.email}
    />
  );
}
