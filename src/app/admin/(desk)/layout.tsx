import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { ToastProvider } from "@/components/admin/Toast";
import { DeskNav } from "@/components/admin/DeskNav";
import { Credit } from "@/components/Credit";
import "../admin.css";

export const dynamic = "force-dynamic";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <ToastProvider>
      <div className="desk">
        <DeskNav />
        <div className="desk__main">{children}</div>
        <footer className="desk__foot"><Credit variant="plain" /></footer>
      </div>
    </ToastProvider>
  );
}
