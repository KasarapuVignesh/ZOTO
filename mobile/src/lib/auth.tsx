import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokenStore } from "./api";
import type { User } from "./types";

export type RegisterInput = {
  full_name: string;
  email: string;
  password: string;
  phone: string;
  college: string;
  course: string;
  year_of_study: string;
  interests: string[];
  skill_level: string;
  github_url?: string | null;
  linkedin_url?: string | null;
  goals?: string | null;
  accept_terms: boolean;
};

type Auth = {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (data: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (u: User | null) => void;
};

const AuthContext = createContext<Auth>({
  user: null,
  ready: false,
  login: async () => { throw new Error("no auth"); },
  register: async () => { throw new Error("no auth"); },
  logout: async () => {},
  setUser: () => {},
});
export const useAuth = () => useContext(AuthContext);

type TokenRes = { access_token: string; user: User };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    tokenStore.onUnauthorized(() => setUser(null));
    tokenStore
      .load()
      .then((t) => (t ? api<User>("/auth/me").then(setUser) : undefined))
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (res: TokenRes) => {
    await tokenStore.set(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) =>
      signIn(await api<TokenRes>("/auth/login", { method: "POST", body: { email: email.trim(), password } })),
    [signIn],
  );

  const register = useCallback(
    async (data: RegisterInput) =>
      signIn(await api<TokenRes>("/app/register", { method: "POST", body: { ...data, email: data.email.trim() } })),
    [signIn],
  );

  const logout = useCallback(async () => {
    await tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, ready, login, register, logout, setUser }}>{children}</AuthContext.Provider>
  );
}
