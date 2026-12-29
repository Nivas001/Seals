import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X, Phone, Sparkles, Home, Package, Building2, Info, Mail, Search, ClipboardList } from "lucide-react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { DownloadCatalog } from "@/components/site/DownloadCatalog";
import { chatbotState, CHATBOT_PATHS } from "@/data/chatbotState";
import { ArkaLogo } from "@/components/ui/ArkaLogo";
import { SearchDialog } from "@/components/site/PartSearch";
import { QuoteDrawer } from "@/components/site/QuoteList";
import { quoteList, useQuoteList } from "@/lib/quote-list";

const NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/products", label: "Products", icon: Package },
  { to: "/industries", label: "Industries", icon: Building2 },
  { to: "/about", label: "About", icon: Info },
  { to: "/contact", label: "Contact", icon: Mail },
] as const;


export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });
  const [search, setSearch] = useState(false);
  const count = useQuoteList().length;
  const [hovered, setHovered] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <motion.div aria-hidden style={{ scaleX: progress }} className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] origin-left bg-brass" />
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3 sm:pt-5" style={{ viewTransitionName: "site-nav" }}>
        <nav
          className={`glass-nav pointer-events-auto flex w-full max-w-[86rem] items-center justify-between gap-3 rounded-full py-1.5 pl-2.5 pr-2 sm:gap-4 sm:pl-3.5 ${
            scrolled ? "glass-nav-scrolled" : ""
          }`}
          aria-label="Primary"
        >
          <Link
            to="/"
            className="flex min-w-0 items-center rounded-full py-0.5 pr-2 transition-opacity duration-300 hover:opacity-90"
            aria-label="AARRKKAA International — home"
          >
            <ArkaLogo size={40} variant="full" className="[&>span]:hidden min-[380px]:[&>span]:flex" />
          </Link>

          <ul className="hidden items-center gap-0.5 lg:flex" onMouseLeave={() => setHovered(null)}>
            {NAV.map((item) => {
              const isActive = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
              const showPill = hovered ? hovered === item.to : isActive;
              return (
                <li key={item.to} className="relative" onMouseEnter={() => setHovered(item.to)}>
                  {showPill && (
                    <motion.span
                      layoutId="nav-glass-pill"
                      aria-hidden
                      className="glass-nav-pill absolute inset-0 rounded-full"
                      transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }}
                    />
                  )}
                  <Link
                    to={item.to}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative z-10 block rounded-full px-4 py-2 text-[15px] transition-colors duration-200 ${
                      isActive ? "font-semibold text-brass" : "font-medium text-ink/75 hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={() => setSearch(true)} aria-label="Search parts" title="Search parts ( / )" className="press grid h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-brass/10 hover:text-brass">
              <Search className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => quoteList.setOpen(true)} aria-label={`Quote list, ${count} ${count === 1 ? "part" : "parts"}`} className="press relative grid h-11 w-11 place-items-center rounded-full text-ink/80 hover:bg-brass/10 hover:text-brass">
              <ClipboardList className="h-5 w-5" />
              {count > 0 && (
                <motion.span key={count} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 16 }} className="absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1 text-xs font-bold tabular-nums text-white">
                  {count}
                </motion.span>
              )}
            </button>
            <div className="hidden xl:block">
              <DownloadCatalog variant="navbar-pill" label="Catalog" />
            </div>
            <a
              href="tel:+917806936475"
              className="glass-cta-dark glass-shimmer relative hidden items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-full px-4 py-2 text-[12px] font-semibold text-background transition-transform duration-300 hover:-translate-y-0.5 sm:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" strokeWidth={2.5} />
              Get a quote
            </a>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="grid h-11 w-11 place-items-center rounded-full border border-white/60 bg-white/60 text-ink shadow-[0_1px_0_0_rgba(255,255,255,0.9)_inset] transition hover:bg-white lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.closeMenu) setOpen(false);
            }}
          >
            <div
              className="glass-liquid-strong absolute inset-0 rounded-none"
              onClick={() => setOpen(false)}
            />
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
              data-close-menu="true"
              className="relative flex h-full flex-col justify-between gap-6 overflow-y-auto overscroll-contain px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-24"
            >
              <ul className="space-y-1">
                {NAV.map((item, i) => {
                  const isActive =
                    item.to === "/"
                      ? pathname === "/"
                      : pathname.startsWith(item.to);
                  return (
                    <motion.li
                      key={item.to}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 * i }}
                    >
                      <Link
                        to={item.to}
                        onClick={() => setOpen(false)}
                        className={`relative flex items-center gap-4 border-b border-hairline/70 py-3 pl-4 text-2xl font-semibold tracking-tight text-ink [@media(min-height:700px)]:py-4 [@media(min-height:700px)]:text-3xl ${
                          isActive ? "" : "text-ink/85"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden
                            className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-full bg-brass"
                          />
                        )}
                        <item.icon className={`h-7 w-7 ${isActive ? "text-brass" : "text-ink/60"}`} strokeWidth={2.5} />
                        {item.label}
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
              <div className="space-y-3">
                <DownloadCatalog variant="mobile-menu" label="Download catalog (PDF)" onDownload={() => setOpen(false)} />
                {CHATBOT_PATHS.includes(pathname) && (
                  <button
                    onClick={() => {
                      setOpen(false);
                      chatbotState.setOpen(true);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full border-2 border-brass/70 bg-surface/95 px-6 py-3.5 text-sm font-bold text-ink shadow-md"
                  >
                    <Sparkles className="h-4 w-4 text-brass animate-pulse" />
                    Launch ASK ARKA
                  </button>
                )}
                <a
                  href="tel:+917806936475"
                  className="glass-cta-dark flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-background"
                >
                  <Phone className="h-4 w-4" />
                  +91 78069 36475
                </a>
                <p className="text-center text-xs text-muted-foreground">
                  Hosur and Marakanam, Tamil Nadu. Service available globally
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <SearchDialog open={search} onOpenChange={setSearch} />
      <QuoteDrawer />
    </>
  );
}
