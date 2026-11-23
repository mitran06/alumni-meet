import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { TornPanel } from "@/components/art/Torn";
import { MiniLettering } from "@/components/art/Lettering";
import { Credit } from "@/components/Credit";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function AdminLogin() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="adlogin">
      <TornPanel className="adlogin__panel" seed={41}>
        <MiniLettering className="adlogin__mark" />
        <h1 className="adlogin__title">Registration desk</h1>
        <AdminLoginForm />
      </TornPanel>
      <Credit variant="plain" />
    </main>
  );
}
