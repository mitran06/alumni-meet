import "server-only";

const DEV_FALLBACK = "dev-only-secret-change-me-please";

function secret(name: string): string {
  const v = process.env[name];
  if (v && v.length >= 16) return v;
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error(`${name} must be set (>=16 chars) in production`);
  }
  return `${DEV_FALLBACK}-${name}`;
}

export const config = {
  get sessionSecret() { return secret("SESSION_SECRET"); },
  get qrSecret() { return secret("QR_SECRET"); },
  get adminPassword() {
    const v = process.env.ADMIN_PASSWORD;
    if (v) return v;
    if (process.env.NODE_ENV === "production") throw new Error("ADMIN_PASSWORD must be set in production");
    return "admin";
  },
  get secureCookies() { return process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production"; },
};
