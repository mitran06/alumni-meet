"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.replace("/home");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't reach the server. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form className="login" onSubmit={submit} noValidate>
      <label className="login__label" htmlFor="email">Sign in with the email you registered with</label>
      <div className="login__row">
        <input
          id="email" className="input login__input" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false}
          placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required aria-invalid={!!error} aria-describedby={error ? "login-err" : undefined}
        />
        <button className="btn btn--gold login__btn" disabled={busy || !email.includes("@")}>{busy ? "Finding you…" : "Get my pass"}</button>
      </div>
      {error && <p className="login__error" id="login-err" role="alert">{error}</p>}
    </form>
  );
}
