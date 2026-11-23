import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { config } from "./config";
import { signToken, verifyToken } from "./session";
import { getDb } from "./db";
import { findByEmail, type Attendee } from "./attendees";

export const ALUM_COOKIE = "am_alum";
export const ADMIN_COOKIE = "am_admin";
const ALUM_TTL = 60 * 24 * 3600;
const ADMIN_TTL = 24 * 3600;

const cookieOpts = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: config.secureCookies, path: "/", maxAge });

export function setAlumCookie(res: NextResponse, email: string) {
  res.cookies.set(ALUM_COOKIE, signToken({ k: "alum", e: email }, ALUM_TTL, config.sessionSecret), cookieOpts(ALUM_TTL));
}
export function setAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, signToken({ k: "admin" }, ADMIN_TTL, config.sessionSecret), cookieOpts(ADMIN_TTL));
}
export function clearCookie(res: NextResponse, name: string) {
  res.cookies.set(name, "", { ...cookieOpts(0), maxAge: 0 });
}

/** The signed-in alumnus, or null (also null if they were removed from the list). */
export async function currentAlum(): Promise<Attendee | null> {
  const jar = await cookies();
  const p = verifyToken(jar.get(ALUM_COOKIE)?.value, config.sessionSecret);
  if (!p || p.k !== "alum") return null;
  return findByEmail(getDb(), p.e);
}

export async function isAdmin(): Promise<boolean> {
  const jar = await cookies();
  const p = verifyToken(jar.get(ADMIN_COOKIE)?.value, config.sessionSecret);
  return !!p && p.k === "admin";
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export async function requireAdmin(): Promise<NextResponse | null> {
  return (await isAdmin()) ? null : json({ error: "Your admin session expired. Sign in again." }, 401);
}
