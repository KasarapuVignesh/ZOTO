"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Logo } from "@/components/site/Logo";
import { api, tokenStore } from "@/lib/api";
import type { User } from "@/lib/types";

type AuthCtx = { user: User | null; login: (token: string, user: User) => void; logout: () => void };
const Ctx = createContext<AuthCtx>({ user: null, login: () => {}, logout: () => {} });
export const useAuth = () => useContext(Ctx);

const NAV = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/leads", label: "Leads" },
  { href: "/admin/clients", label: "Clients & engagements" },
  { href: "/admin/invoices", label: "Invoices" },
  { href: "/admin/sessions", label: "Mentor sessions" },
  { href: "/admin/students", label: "Programme students" },
  { href: "/admin/programmes", label: "Programmes & batches" },
  { href: "/admin/mentors", label: "Mentors, prices & talent" },
  { href: "/admin/content", label: "Website content" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [checked, setChecked] = useState(false);
  const isLogin = pathname === "/admin/login";

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
    router.replace("/admin/login");
  }, [router]);

  const login = useCallback((token: string, u: User) => {
    tokenStore.set(token);
    setUser(u);
  }, []);

  useEffect(() => {
    const onLogout = () => logout();
    window.addEventListener("zoto:logout", onLogout);
    return () => window.removeEventListener("zoto:logout", onLogout);
  }, [logout]);

  useEffect(() => {
    if (user) {
      setChecked(true);
      return;
    }
    if (!tokenStore.get()) {
      setChecked(true);
      if (!isLogin) router.replace("/admin/login");
      return;
    }
    api<User>("/auth/me")
      .then(setUser)
      .catch(() => {
        tokenStore.clear();
        if (!isLogin) router.replace("/admin/login");
      })
      .finally(() => setChecked(true));
  }, [user, isLogin, router]);

  if (isLogin) return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
  if (!checked || !user) return <div className="grid min-h-screen place-items-center text-sm text-muted">Loading…</div>;

  return (
    <Ctx.Provider value={{ user, login, logout }}>
      <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[232px_1fr]">
        <aside className="border-b border-line bg-white lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between px-5 py-4 lg:block">
            <Link href="/admin"><Logo /></Link>
            <p className="hidden text-xs text-muted lg:mt-1 lg:block">Founder console</p>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:pb-0" aria-label="Admin">
            {NAV.map((n) => {
              const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${active ? "bg-brand-50 font-medium text-brand-700" : "text-ink-soft hover:bg-canvas"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="hidden px-5 py-4 text-xs text-muted lg:absolute lg:bottom-0 lg:block">
            <p className="font-medium text-ink">{user.full_name}</p>
            <p>{user.email}</p>
            <div className="mt-2 flex gap-3">
              <Link href="/" className="hover:text-ink">View site</Link>
              <button onClick={logout} className="hover:text-ink">Log out</button>
            </div>
          </div>
        </aside>
        <main className="min-w-0 px-4 py-6 md:px-8 md:py-8">
          {children}
          <div className="mt-10 text-xs text-muted lg:hidden">
            Signed in as {user.email} · <button onClick={logout} className="underline">Log out</button>
          </div>
        </main>
      </div>
    </Ctx.Provider>
  );
}
