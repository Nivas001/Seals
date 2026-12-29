import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { enrollAdmin } from "@/lib/access";
import { createClient } from "@/lib/supabase";
import { ArrowRight, Eye, EyeOff, ArrowLeft } from "lucide-react";
export const Route = createFileRoute("/admin/")({
  component: Login,
  head: () => ({ meta: [{ title: "Admin login · AARRKKAA" }] }),
});
function Login() {
  const [mode, set] = useState<"login" | "reset" | "update" | "setup">("login"),
    [busy, wait] = useState(true),
    [msg, say] = useState(""),
    [visible, show] = useState(false);
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      if (alive) {
        wait(false);
        say("Session check timed out. Please try signing in.");
      }
    }, 12000);
    const client = createClient();
    const params = new URLSearchParams(location.search);
    const recovery = params.get("recovery") === "1";
    if (params.has("denied"))
      say("This account does not have administrator access. Choose an approved account.");
    if (params.has("error") || location.hash.includes("error="))
      say("Sign-in was cancelled or expired. Please try again.");
    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) throw error;
        if (location.search.includes("expired=1") && !data.session)
          say("Your session ended. Please sign in again.");
        if (data.session && recovery) set("update");
        else if (data.session) location.replace("/admin/dashboard");
        else if (recovery) say("This recovery link has expired. Request a new one.");
      })
      .catch(() => say("Could not restore your session. Please sign in again."))
      .finally(() => {
        clearTimeout(timer);
        wait(false);
      });
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);
  async function google() {
    say("");
    wait(true);
    try {
      const response = await fetch(import.meta.env.VITE_SUPABASE_URL + "/auth/v1/settings", {
        headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw Error();
      const settings = (await response.json()) as { external?: { google?: boolean } };
      if (!settings.external?.google) {
        say("Google sign-in is awaiting setup. Use email and password for now.");
        wait(false);
        return;
      }
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + "/admin",
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      say("Google sign-in is unavailable. Try again or use email and password.");
      wait(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    say("");
    const fields = new FormData(e.currentTarget),
      email = String(fields.get("email")).trim(),
      password = String(fields.get("password")),
      auth = createClient().auth;
    try {
      if (mode === "setup") {
        const result = await enrollAdmin({ data: { email, password } });
        if (result.retry) {
          say("Password setup could not start. Try again later or use Forgot password.");
          return;
        }
        e.target instanceof HTMLFormElement && e.target.reset();
        set("login");
        say(
          "If this is a new approved address, check your inbox to confirm it. Existing users can choose Forgot password.",
        );
        return;
      }
      const { error } =
        mode === "reset"
          ? await auth.resetPasswordForEmail(email, {
              redirectTo: location.origin + "/admin?recovery=1",
            })
          : mode === "update"
            ? await auth.updateUser({ password })
            : await auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (mode === "reset") {
        say("If your account exists, check your inbox for a recovery link.");
        set("login");
      } else if (!localStorage.getItem("arka-admin-v2"))
        say("Your browser is blocking session storage. Enable site data and try again.");
      else location.replace("/admin/dashboard");
    } catch (e) {
      say(
        e instanceof Error && !/timeout|timed out|abort|fetch/i.test(e.message)
          ? e.message
          : "Sign-in service did not respond. Check your connection and try again.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <main className="login">
      <a className="pill glass" href="/">
        <ArrowLeft size={16} /> Website
      </a>
      <form className="glass entrance" onSubmit={submit}>
        <img src="/logo-mark.webp" alt="" width="54" />
        <p className="eyebrow">AARRKKAA International</p>
        <h1>
          {mode === "setup"
            ? "Set up a password"
            : mode === "login"
              ? "Welcome back"
              : mode === "reset"
                ? "Reset password"
                : "New password"}
        </h1>
        <p className="muted">
          {mode === "setup"
            ? "Use your approved email and at least 10 characters."
            : mode === "login"
              ? "Sign in to your admin workspace."
              : mode === "reset"
                ? "We’ll email you a secure sign-in link."
                : "Choose a new password for your account."}
        </p>
        {mode === "login" && (
          <>
            <button className="google" type="button" disabled={busy} onClick={google}>
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.1a6.61 6.61 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.37c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.57 10.57 0 0 0 12 1a11 11 0 0 0-9.82 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
                />
              </svg>
              Sign in with Google
            </button>
            <div className="divider">or use email</div>
          </>
        )}
        {mode !== "update" && (
          <label>
            Email address
            <input
              required
              name="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
            />
          </label>
        )}
        {mode !== "reset" && (
          <label>
            Password
            <span className="relative block">
              <input
                required
                name="password"
                type={visible ? "text" : "password"}
                key={mode}
                minLength={mode === "login" ? 1 : 10}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />
              <button
                type="button"
                className="absolute top-0 right-0 h-full px-4"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => show(!visible)}
              >
                {visible ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>
        )}
        {msg && <p role="status">{msg}</p>}
        <button disabled={busy} className="action w-full">
          {busy
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : mode === "reset"
                ? "Send recovery link"
                : mode === "setup"
                  ? "Verify email"
                  : "Save password"}
          <ArrowRight size={17} />
        </button>
        {mode !== "update" && (
          <div className="entry-options">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                set(mode === "login" ? "reset" : "login");
                say("");
                show(false);
              }}
            >
              {mode === "login" ? "Forgot password?" : "Back to sign in"}
            </button>
            {mode === "login" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  set("setup");
                  say("");
                  show(false);
                }}
              >
                Set up a password
              </button>
            )}
          </div>
        )}
      </form>
    </main>
  );
}
