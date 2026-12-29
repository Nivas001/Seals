import { useQuery } from "@tanstack/react-query";
import { getAlerts } from "@/lib/campaigns";
import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import type { Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase";
import { verifyAdmin, getInquiries, getAdminProducts } from "@/lib/admin";
import { AdminContext } from "@/components/admin/AdminContext";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Inbox,
  Package,
  Layers,
  Factory,
  Image,
  Contact,
  Users,
  Send,
  Settings2,
  Sun,
  Moon,
  Search,
  Menu,
  LogOut,
  X,
  ArrowUpRight,
  Bell,
} from "lucide-react";
import { useAppearance } from "@/components/admin/Appearance";
export const Route = createFileRoute("/admin/_layout")({ component: Shell });
const nav = [
  ["Overview", "dashboard", LayoutDashboard],
  ["Inquiries", "inquiries", Inbox],
  ["Products", "products", Package],
  ["Newsletter", "newsletter", Send],
  ["Analytics", "analytics", ChartNoAxesCombined],
  ["Subscribers", "subscribers", Users],
  ["Categories", "categories", Layers],
  ["Industries", "industries", Factory],
  ["Hero carousel", "hero", Image],
  ["Contact info", "contact", Contact],
  ["Settings", "settings", Settings2],
] as const;
function Shell() {
  const [session, setSession] = useState<Session | null>(null),
    [error, setError] = useState(""),
    [panel, open] = useState(""),
    [query, search] = useState(""),
    [matches, setMatches] = useState<{ label: string; path: string }[]>([]);
  const { prefs, change } = useAppearance(),
    path = useRouterState({ select: (s) => s.location.pathname });
  const alerts = useQuery({
    queryKey: ["alerts", session?.user.id],
    queryFn: () => getAlerts({ data: { token: session!.access_token } }),
    enabled: !!session && panel === "Activity",
    staleTime: 0,
    retry: 1,
  });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let alive = true,
      version = 0,
      denied = false;
    const auth = createClient().auth;
    const timer = setTimeout(
      () => setError("The session check timed out. Check your connection and retry."),
      15000,
    );
    const { data } = auth.onAuthStateChange((event, s) => {
      const n = ++version;
      if (!s && event === "SIGNED_OUT") {
        location.replace(denied ? "/admin?denied=1" : "/admin");
        return;
      }
      if (!s) {
        location.replace("/admin?expired=1");
        return;
      }
      if (event === "PASSWORD_RECOVERY") {
        location.replace("/admin?recovery=1");
        return;
      }
      verifyAdmin({ data: { token: s.access_token } })
        .then(async ({ ok }) => {
          if (alive && n === version) {
            if (!ok) {
              denied = true;
              clearTimeout(timer);
              setSession(null);
              await auth.signOut({ scope: "local" });
              location.replace("/admin?denied=1");
              return;
            }
            clearTimeout(timer);
            setSession(s);
            setError("");
          }
        })
        .catch(() => {
          if (alive && n === version) {
            clearTimeout(timer);
            setSession(null);
            setError(
              "Could not verify administrator access. Retry or sign in with the administrator account.",
            );
          }
        });
    });
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        open("Search");
      }
    }
    window.addEventListener("keydown", keys);
    return () => {
      alive = false;
      clearTimeout(timer);
      data.subscription.unsubscribe();
      window.removeEventListener("keydown", keys);
    };
  }, []);
  useEffect(() => {
    open("");
    search("");
  }, [path]);
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    if (!session || panel !== "Search" || query.length < 2) return;
    let active = true;
    const t = setTimeout(async () => {
      const data = { token: session.access_token };
      const results = await Promise.allSettled([
        getInquiries({ data }),
        getAdminProducts({ data }),
      ]);
      const [a, b] = results;
      const list = [
        ...(a.status === "fulfilled"
          ? a.value.map((i) => ({ label: i.name + " · " + i.subject, path: "inquiries" }))
          : []),
        ...(b.status === "fulfilled"
          ? [
              ...b.value.products.map((i) => ({ label: i.name, path: "products" })),
              ...b.value.categories.map((i) => ({ label: i.name, path: "products" })),
            ]
          : []),
      ];
      if (active)
        setMatches(
          list.filter((i) => i.label.toLowerCase().includes(query.toLowerCase())).slice(0, 8),
        );
    }, 300);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [session, panel, query]);
  const logout = async () => {
    await createClient().auth.signOut({ scope: "local" });
    location.replace("/admin");
  };
  if (!session)
    return (
      <div className="login">
        <section className="glass pad">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <button className="action" onClick={() => location.reload()}>
                Retry
              </button>{" "}
              <button className="pill" onClick={logout}>
                Sign out
              </button>
            </>
          ) : (
            "Checking your session…"
          )}
        </section>
      </div>
    );
  const links = nav.map(([name, slug, Icon]) => (
    <Link
      key={slug}
      onClick={() => open("")}
      title={name}
      aria-label={name}
      to={`/admin/${slug}`}
      activeProps={{ className: "selected" }}
    >
      <Icon size={17} />
      <span>{name}</span>
    </Link>
  ));
  return (
    <AdminContext.Provider value={{ session, onLogout: logout }}>
      <div className="workspace">
        <header className="glass top">
          <button className="round" aria-label="All sections" onClick={() => open("Menu")}>
            <Menu size={18} />
          </button>
          <a className="brand" href="/admin/dashboard">
            <img src="/logo-mark.webp" alt="" />{" "}
            <span>
              AARRKKAA<small>Workspace</small>
            </span>
          </a>
          <button className="find" onClick={() => open("Search")}>
            <Search size={16} />
            <span>Search workspace</span>
            <kbd>⌘ K</kbd>
          </button>
          <button
            className="round"
            aria-label="Change theme"
            onClick={() => change({ dark: !prefs.dark })}
          >
            {prefs.dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button className="round" aria-label="Notifications" onClick={() => open("Activity")}>
            <Bell size={17} />
          </button>
          <button className="round avatar" aria-label="Account" onClick={() => open("Account")}>
            {session.user.email?.[0]?.toUpperCase()}
          </button>
        </header>
        <nav className="glass rail">{links.slice(4)}</nav>
        <main className="glass desk">
          <div className="entrance" key={path}>
            {["products", "categories", "contact"].includes(path.split("/").pop() || "") && (
              <h1 className="mb-6">{nav.find((n) => path.endsWith("/" + n[1]))?.[0]}</h1>
            )}
            <Outlet />
          </div>
        </main>
        <nav className="glass dock">{links.slice(0, 4)}</nav>
        <dialog className="glass panel" ref={dialog} onClose={() => open("")}>
          <div className="row">
            <h2>{panel}</h2>
            <button className="round" aria-label="Close" onClick={() => open("")}>
              <X size={17} />
            </button>
          </div>
          {panel === "Search" && (
            <input
              autoFocus
              placeholder="Find a page, inquiry or product"
              value={query}
              onChange={(e) => {
                search(e.target.value);
                setMatches([]);
              }}
            />
          )}
          {panel === "Account" ? (
            <p>{session.user.email}</p>
          ) : panel === "Activity" ? (
            <>
              {alerts.data ? (
                <>
                  <p>
                    {alerts.data.active} new inquiries · {alerts.data.due} follow-ups due
                  </p>
                  <p>{alerts.data.failed} failed inquiry notifications</p>
                  {links[1]}
                  <p>
                    {alerts.data.pending} scheduled campaigns · {alerts.data.waiting} need attention
                  </p>
                  {links[3]}
                </>
              ) : (
                <p>{alerts.isError ? "Could not check for alerts." : "Checking activity…"}</p>
              )}
            </>
          ) : (
            <>
              {links.filter(
                (_, i) =>
                  panel !== "Search" || nav[i][0].toLowerCase().includes(query.toLowerCase()),
              )}
              {panel === "Search" &&
                matches.map((m, i) => (
                  <a
                    key={i}
                    href={"/admin/" + m.path + "?q=" + encodeURIComponent(m.label.split(" · ")[0])}
                  >
                    {m.label}
                    <ArrowUpRight size={14} />
                  </a>
                ))}
            </>
          )}
          <a href="/">
            <ArrowUpRight size={16} />
            Open website
          </a>
          <button className="pill" onClick={logout}>
            <LogOut size={16} />
            Sign out
          </button>
        </dialog>
      </div>
    </AdminContext.Provider>
  );
}
