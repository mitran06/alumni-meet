"use client";
import { useRouter } from "next/navigation";

export function SignOut() {
  const router = useRouter();
  return (
    <button
      className="link-quiet"
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" }).catch(() => {});
        // drop the offline copy of this person's pass on shared phones
        if ("caches" in window) await caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))).catch(() => {});
        router.replace("/");
        router.refresh();
      }}
    >
      Not you? Sign out
    </button>
  );
}
