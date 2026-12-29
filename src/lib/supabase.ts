import { createClient as supabase, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
// Admin routes render a signed-out shell on the server. Only the browser owns
// the refresh token. Server functions verify the supplied access token independently.
let browser: SupabaseClient | undefined;
const timedFetch: typeof fetch = (input, init) =>
  fetch(input, {
    ...init,
    signal: init?.signal
      ? AbortSignal.any([init.signal, AbortSignal.timeout(12000)])
      : AbortSignal.timeout(12000),
  });
export function createClient() {
  if (typeof window === "undefined") throw Error("Browser session required.");
  return (browser ??= supabase(url, key, {
    auth: {
      storageKey: "arka-admin-v2",
      flowType: "pkce",
      persistSession: true,
      autoRefreshToken: true,
    },
    global: { fetch: timedFetch },
  }));
}
export function createServerSupabase() {
  return supabase(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: timedFetch },
  });
}
