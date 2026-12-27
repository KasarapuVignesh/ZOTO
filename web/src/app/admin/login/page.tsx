"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/admin/AdminShell";
import { Button, ErrorBox, Field } from "@/components/admin/ui";
import { Logo } from "@/components/site/Logo";
import { api } from "@/lib/api";
import { STAFF_ROLES, type User } from "@/lib/types";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ access_token: string; user: User }>("/auth/login", {
        method: "POST",
        body: { email: f.get("email"), password: f.get("password") },
      });
      if (!STAFF_ROLES.includes(res.user.role)) {
        setError("This console is for the ZOTO team. Students and mentors: please use the ZOTO app.");
        return;
      }
      login(res.access_token, res.user);
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-canvas px-5">
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-white p-8 shadow-sm">
        <Logo />
        <h1 className="pt-2 font-display text-xl font-semibold text-ink">Founder console</h1>
        <Field label="Email"><input name="email" type="email" required autoComplete="username" className="input" /></Field>
        <Field label="Password"><input name="password" type="password" required autoComplete="current-password" className="input" /></Field>
        <ErrorBox error={error} />
        <Button type="submit" disabled={busy} className="w-full py-2.5">{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
    </main>
  );
}
