"use client";
import type { Attendee } from "@/lib/attendees";

export class ApiError extends Error {
  constructor(message: string, public status: number, public data: Record<string, unknown>) {
    super(message);
  }
}

export async function api<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      ...rest,
      ...(json !== undefined ? { method: rest.method ?? "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(json) } : {}),
    });
  } catch {
    throw new ApiError("Can't reach the server. Check the desk's internet connection.", 0, {});
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url.startsWith("/api/admin")) {
    window.location.href = "/admin/login";
  }
  if (!res.ok) throw new ApiError(data.error ?? "Something went wrong.", res.status, data);
  return data as T;
}

export function setEnteredApi(email: string, entered: boolean) {
  return api<{ attendee: Attendee }>("/api/admin/entered", { json: { email, entered } }).then((d) => d.attendee);
}
