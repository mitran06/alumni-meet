"use client";
import { useRouter } from "next/navigation";

export function SignOut() {
  const router = useRouter();
  return (
    <button
      className="link-quiet"
      onClick={async () => {
        await fetch("/api/logout", { method: "POST" }).catch(() => {});
        router.replace("/");
        router.refresh();
      }}
    >
      Not you? Sign out
    </button>
  );
}
