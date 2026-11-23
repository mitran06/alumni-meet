"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MiniLettering } from "@/components/art/Lettering";

const ICONS = {
  board: <path d="M4 20V9l8-5 8 5v11M9 20v-6h6v6" />,
  scan: <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" />,
  walkin: <path d="M15 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 8v6M16 11h6" />,
  upload: <path d="M12 16V4m0 0L7 9m5-5l5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
};

const LINKS: { href: string; label: string; icon: keyof typeof ICONS }[] = [
  { href: "/admin", label: "Overview", icon: "board" },
  { href: "/admin/scan", label: "Scan", icon: "scan" },
  { href: "/admin/register", label: "Walk-in", icon: "walkin" },
  { href: "/admin/upload", label: "Upload list", icon: "upload" },
];

export function DeskNav() {
  const path = usePathname();
  const router = useRouter();
  return (
    <header className="desknav">
      <Link href="/admin" className="desknav__brand" aria-label="Desk overview">
        <MiniLettering className="desknav__mark" />
        <span className="desknav__desk">Desk</span>
      </Link>
      <nav className="desknav__tabs" aria-label="Desk">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`desknav__tab desknav__tab--${l.icon}`} aria-current={path === l.href ? "page" : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{ICONS[l.icon]}</svg>
            <span>{l.label}</span>
          </Link>
        ))}
      </nav>
      <button
        className="desknav__out"
        onClick={async () => {
          await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
          router.replace("/admin/login");
          router.refresh();
        }}
      >
        Sign out
      </button>
    </header>
  );
}
