import { redirect } from "next/navigation";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getAuthorizedAdmin } from "@/lib/firebase/server";
import { isLocalAdminConfigured } from "@/lib/local-auth";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { WaterCaustics } from "@/components/ui/WaterCaustics";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const admin = await getAuthorizedAdmin();
  if (admin) {
    redirect("/admin");
  }

  const firebaseConfigured = isFirebaseConfigured();
  const authReady = firebaseConfigured || isLocalAdminConfigured();

  return (
    <main className="relative min-h-dvh flex items-center justify-center px-4 py-12 overflow-hidden">
      <WaterCaustics />
      <div className="relative z-10 w-full flex justify-center">
        <AdminLoginForm firebaseConfigured={firebaseConfigured} authReady={authReady} />
      </div>
    </main>
  );
}
