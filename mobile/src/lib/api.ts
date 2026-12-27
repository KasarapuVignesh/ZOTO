import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

// Set EXPO_PUBLIC_API_URL in .env (dev) or eas.json (builds). The Android emulator reaches the host at 10.0.2.2.
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL ?? (Platform.OS === "android" ? "http://10.0.2.2:8000" : "http://localhost:8000")
).replace(/\/$/, "");
const BASE = `${API_URL}/api/v1`;
const TOKEN_KEY = "zoto_token";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;

export const tokenStore = {
  async load() {
    token = Platform.OS === "web" ? globalThis.localStorage?.getItem(TOKEN_KEY) ?? null : await SecureStore.getItemAsync(TOKEN_KEY);
    return token;
  },
  async set(t: string) {
    token = t;
    if (Platform.OS === "web") globalThis.localStorage?.setItem(TOKEN_KEY, t);
    else await SecureStore.setItemAsync(TOKEN_KEY, t);
  },
  async clear() {
    token = null;
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(TOKEN_KEY);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
  onUnauthorized(cb: () => void) {
    onUnauthorized = cb;
  },
};

function errorMessage(body: unknown, status: number): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) {
      const field = Array.isArray(detail[0].loc) ? detail[0].loc.slice(-1)[0] : "";
      return `${field ? `${field}: ` : ""}${detail[0].msg}`;
    }
  }
  return `Request failed (${status})`;
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach ZOTO. Check your internet connection and try again.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      await tokenStore.clear();
      onUnauthorized?.();
    }
    throw new ApiError(res.status, errorMessage(body, res.status));
  }
  return body as T;
}
