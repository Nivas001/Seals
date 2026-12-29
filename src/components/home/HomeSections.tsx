import { lazy, Suspense, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useInView } from "framer-motion";
import { Reveal, useReducedMotionSafe } from "@/lib/motion";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  MessagesSquare,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SECTORS } from "@/data/catalog";
import { SectionHead } from "@/components/site/SectionHead";
import { PipeFlow } from "@/components/motion/PipeFlow";
import { TiltCard } from "@/components/motion/TiltCard";

import silicone from "@/assets/cat-silicone.webp";
import elastomers from "@/assets/cat-elastomers.webp";
import hoses from "@/assets/cat-hoses.webp";
import pumps from "@/assets/cat-pumps.webp";
import nozzles from "@/assets/cat-nozzles.webp";
import seals from "@/assets/cat-seals.webp";
import valves from "@/assets/cat-valves.webp";
import steel from "@/assets/cat-steel.webp";
import qualityImg from "@/assets/industries-quality.webp";
import inventoryImg from "@/assets/industries-inventory.webp";

// The dot map is large, so it is fetched only when the visitor gets near it.
const TradeLanes = lazy(() =>
  import("@/components/site/TradeLanes").then((m) => ({ default: m.TradeLanes })),
);

const ease = [0.16, 1, 0.3, 1] as const;

/* ───────────────────────── SEAL FINDER BAND ───────────────────────── */
// Shows a real question from the /wizard finder; each answer opens the finder with it preselected.
const FINDER_OPTIONS = [
  { id: "chemical", label: "Chemical processing" },
  { id: "food", label: "Food, dairy & beverage" },
  { id: "water", label: "Water & wastewater" },
  { id: "general", label: "General engineering" },
];

export function FinderBand() {
  return (
    <section className="page-wrap mt-16 sm:mt-24">
      <div
        className="relative overflow-hidden rounded-[2rem] p-7 text-white sm:p-12 lg:p-14"
        style={{ background: "var(--gradient-brand)" }}
      >
        <PipeFlow tone="dark" />
        <div className="relative grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-16">
          <div>
            <h2 className="font-display text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl">
              Not sure which seal you need?
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">
              Answer six quick questions about your equipment and duty. Get the seal type, materials
              and arrangement that fit, ready to quote.
            </p>
            <Link
              to="/wizard"
              className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-ink transition hover:bg-white/90"
            >
              Find my seal <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="border-beam relative rounded-3xl bg-white p-5 text-ink shadow-lift sm:p-7">
            <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Find my seal · 6 questions
            </div>
            <div className="mt-2 font-display text-2xl font-black tracking-tight">
              Which industry is it for?
            </div>
            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {FINDER_OPTIONS.map((o) => (
                <li key={o.id}>
                  <Link
                    to="/wizard"
                    search={{ industry: o.id }}
                    className="press group flex min-h-14 items-center justify-between gap-2 rounded-xl border border-hairline bg-background px-4 py-3 text-sm font-semibold transition hover:border-brass hover:bg-brass/5"
                  >
                    {o.label}
                    <ArrowRight className="h-4 w-4 text-brass transition group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── INDUSTRIES (photo accordion) ───────────────────────── */
const SECTOR_IMAGES: Record<string, string> = {
  Food: silicone,
  Chemical: elastomers,
  Beverages: hoses,
  Breweries: pumps,
  Plastics: nozzles,
  Pharma: seals,
  "Oil & Gas": valves,
  "Dye Manufacturing": steel,
};

// Anchor ids on /industries are built from the full sector names.
const SECTOR_ANCHORS: Record<string, string> = {
  Food: "sector-food-processing",
  Chemical: "sector-chemical",
  Beverages: "sector-beverages",
  Breweries: "sector-breweries",
  Plastics: "sector-plastics",
  Pharma: "sector-pharma",
  "Oil & Gas": "sector-oil-gas",
  "Dye Manufacturing": "sector-dye-manufacturing",
};

export function IndustriesShowcase() {
  const [active, setActive] = useState(0);

  return (
    <section id="industries" className="scroll-mt-28 page-wrap mt-16 sm:mt-24">
      <SectionHead title="Eight sectors. One reliable" accent="partner.">
        Components built for the hygienic, chemical and mechanical demands of process-critical
        plants.
      </SectionHead>

      {/* Desktop: expanding photo panels */}
      <ul className="mt-8 hidden h-[460px] gap-3 lg:flex">
        {SECTORS.map((s, i) => {
          const open = active === i;
          return (
            <li
              key={s.name}
              className="min-w-0 transition-[flex-grow] duration-500 ease-out"
              style={{ flexGrow: open ? 5 : 1, flexBasis: 0 }}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <Link
                to="/industries"
                hash={SECTOR_ANCHORS[s.name]}
                className="group relative block h-full w-full overflow-hidden rounded-3xl border border-hairline bg-ink"
                aria-label={`${s.name}: ${s.desc}`}
              >
                <img
                  src={SECTOR_IMAGES[s.name]}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${open ? "scale-105 opacity-100" : "scale-100 opacity-70"}`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
                {/* Collapsed label */}
                <span
                  className={`absolute bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-display text-lg font-black tracking-tight text-white transition-opacity duration-300 [writing-mode:vertical-rl] rotate-180 ${open ? "opacity-0" : "opacity-100"}`}
                >
                  {s.name}
                </span>
                {/* Expanded content */}
                <div
                  className={`absolute inset-x-0 bottom-0 p-7 transition duration-500 ${open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
                >
                  <div className="font-display text-3xl font-black tracking-tight text-white">
                    {s.name}
                  </div>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-white/80">{s.desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-ink">
                    See products <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Mobile and tablet: swipeable photo cards */}
      <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden">
        {SECTORS.map((s) => (
          <li key={s.name} className="w-[72%] shrink-0 snap-start sm:w-[44%]">
            <Link
              to="/industries"
              hash={SECTOR_ANCHORS[s.name]}
              className="relative block aspect-[4/5] overflow-hidden rounded-3xl border border-hairline bg-ink"
            >
              <img
                src={SECTOR_IMAGES[s.name]}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <div className="font-display text-2xl font-black tracking-tight text-white">
                  {s.name}
                </div>
                <p className="mt-1.5 text-sm leading-snug text-white/80">{s.desc}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex justify-center">
        <Link
          to="/industries"
          className="press group inline-flex h-12 items-center gap-2 rounded-full border border-ink/15 bg-surface px-6 text-sm font-semibold text-ink hover:bg-white"
        >
          All industries <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        </Link>
      </div>
    </section>
  );
}

/* ───────────────────────── GLOBAL REACH (trade network map) ───────────────────────── */
const SOURCES = [
  { country: "Sweden", code: "SE", parts: "Bearings" },
  { country: "Germany", code: "DE", parts: "Bearings & precision parts" },
  { country: "Japan", code: "JP", parts: "Bearings" },
];

export function GlobalReach() {
  const reduce = useReducedMotionSafe();
  const [focus, setFocus] = useState<string | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapNear = useInView(mapRef, { once: true, margin: "900px 0px" });
  const facts = [
    { value: String(SOURCES.length), label: "Source countries" },
    { value: "Global", label: "Delivery reach" },
    { value: "1", label: "Dispatch hub" },
  ];

  return (
    <section id="global" className="scroll-mt-28 page-wrap mt-16 sm:mt-24">
      {/* This panel stays dark in light and dark mode so the map reads clearly. */}
      <div className="relative overflow-hidden rounded-[2rem] bg-[#0a1020] px-5 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 45% at 72% 0%, rgba(14,165,233,0.20), transparent 70%), radial-gradient(40% 35% at 10% 100%, rgba(251,191,36,0.08), transparent 70%)",
          }}
        />

        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-end">
          <div>
            <Reveal
              as="span"
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200"
            >
              <span className="relative flex h-1.5 w-1.5">
                {!reduce && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-300 opacity-75" />
                )}
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sky-300" />
              </span>
              Global supply network
            </Reveal>
            <Reveal
              as="h2"
              delay={0.05}
              className="mt-5 font-display text-4xl font-black leading-[1.02] tracking-tight sm:text-5xl"
            >
              Sourced from the best.
              <br />
              Delivered to <span className="italic text-sky-300">every market.</span>
            </Reveal>
          </div>
          <Reveal delay={0.1} className="lg:justify-self-end">
            <p className="max-w-md text-base leading-relaxed text-slate-300">
              We buy genuine parts from manufacturers and trusted sellers in India and abroad, and
              ship them to process plants around the world at competitive prices.
            </p>
            <dl className="mt-6 grid max-w-md grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-white/[0.03]">
              {facts.map((f) => (
                <div key={f.label} className="px-4 py-3">
                  <dt className="sr-only">{f.label}</dt>
                  <dd className="font-display text-2xl font-black tracking-tight text-white">
                    {f.value}
                  </dd>
                  <dd className="mt-0.5 text-[11px] font-medium leading-tight text-slate-400">
                    {f.label}
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        {/* Map, framed, with edges fading into the panel */}
        <div className="relative z-10 mt-10 overflow-hidden rounded-3xl border border-white/[0.07] bg-[#0b1324]">
          <div className="relative overflow-hidden">
            <div ref={mapRef} className="aspect-[272/217] sm:aspect-[272/124]">
              {mapNear && (
                <Suspense fallback={null}>
                  <TradeLanes focus={focus} onFocus={setFocus} />
                </Suspense>
              )}
            </div>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_60%_45%,transparent_55%,#0b1324_100%)]"
            />
          </div>

          {/* Legend: under the map on phones, overlaid on its lower edge from tablet up */}
          <div className="relative flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-white/[0.06] px-4 py-3 text-[11px] text-slate-300 sm:absolute sm:inset-x-0 sm:bottom-0 sm:border-0 sm:bg-gradient-to-t sm:from-[#0b1324] sm:via-[#0b1324]/80 sm:to-transparent sm:px-6 sm:pb-4 sm:pt-8 sm:text-xs">
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-amber-300 to-amber-300/20" />{" "}
              Sourced from abroad
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-5 rounded-full bg-gradient-to-r from-sky-300 to-sky-300/20" />{" "}
              Delivered from Hosur worldwide
            </span>
            <span className="text-slate-500 sm:ml-auto">Routes shown are illustrative</span>
          </div>
        </div>

        {/* Supply chain: source countries flowing into the Hosur hub */}
        <ul className="relative z-10 mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SOURCES.map((s, i) => (
            <Reveal
              as="li"
              delay={0.05 * i}
              key={s.country}
              tabIndex={0}
              onMouseEnter={() => setFocus(s.country)}
              onMouseLeave={() => setFocus(null)}
              onFocus={() => setFocus(s.country)}
              onBlur={() => setFocus(null)}
              className={`group relative flex flex-col rounded-2xl border p-5 outline-none transition duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-amber-300/60 ${focus === s.country ? "-translate-y-0.5 border-amber-300/50 bg-white/[0.06]" : "border-white/10 bg-white/[0.03]"}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-md bg-amber-300/10 font-mono text-[10px] font-bold text-amber-300 ring-1 ring-amber-300/25">
                    {s.code}
                  </span>
                  <span className="text-sm font-semibold text-white">{s.country}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 transition group-hover:text-amber-200">
                  to Hosur <ArrowRight className="h-3 w-3" />
                </span>
              </div>
              <div className="mt-5 flex flex-1 items-end gap-2.5">
                <span className="text-sm font-bold">{s.parts}</span>
              </div>
            </Reveal>
          ))}

          <Reveal
            as="li"
            delay={0.15}
            tabIndex={0}
            onMouseEnter={() => setFocus("Hosur")}
            onMouseLeave={() => setFocus(null)}
            onFocus={() => setFocus("Hosur")}
            onBlur={() => setFocus(null)}
            className={`relative flex flex-col overflow-hidden rounded-2xl border bg-gradient-to-br from-sky-400/15 to-sky-400/[0.03] p-5 outline-none transition duration-300 focus-visible:ring-2 focus-visible:ring-sky-300/60 ${focus === "Hosur" ? "-translate-y-0.5 border-sky-300/60" : "border-sky-300/25"}`}
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-md bg-sky-300/15 text-sky-200 ring-1 ring-sky-300/30">
                <Truck className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-semibold text-white">Hosur, India</span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Our head office brings every order together and ships it to your plant, wherever it
              is.
            </p>
            <p className="mt-auto hidden pt-3 text-[11px] font-medium text-sky-200/70 lg:block">
              Hover a card to trace its route
            </p>
          </Reveal>
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── WHY US (bento with photos) ───────────────────────── */
const REASONS = [
  {
    icon: ShieldCheck,
    title: "Quality first",
    body: "Genuine bearings, certified elastomers and traceable stainless steel. No compromises on materials or sourcing.",
    img: qualityImg,
  },
  {
    icon: Truck,
    title: "Timely delivery",
    body: "Regional stock and disciplined logistics keep your line running when critical parts run out.",
    img: inventoryImg,
  },
  {
    icon: MessagesSquare,
    title: "Fast response",
    body: "Quick answers on every technical query and quote request. No long waits.",
    img: seals,
  },
  {
    icon: CheckCircle2,
    title: "Feedback loop",
    body: "Customer feedback keeps sharpening our matching accuracy and order reliability.",
    img: steel,
  },
];

export function WhyUsBento() {
  return (
    <section id="why-us" className="page-wrap mt-16 scroll-mt-28 sm:mt-24">
      <SectionHead title="Committed to convenience, accuracy and" accent="delivery." />
      <ul className="-mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {REASONS.map((r, i) => (
          <Reveal
            as="li"
            delay={i * 0.08}
            key={r.title}
            className="w-[78%] shrink-0 snap-center sm:w-auto"
          >
            <TiltCard className="rounded-3xl">
              <div className="group relative flex h-80 flex-col justify-end overflow-hidden rounded-3xl bg-ink p-6 text-white">
                <img
                  src={r.img}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="media-zoom absolute inset-0 h-full w-full object-cover opacity-80 group-hover:scale-110"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-transparent"
                />
                <div className="relative">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brass text-white transition duration-500 group-hover:-rotate-12 group-hover:scale-110">
                    <r.icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-black tracking-tight">
                    {r.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/85">{r.body}</p>
                </div>
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/* ───────────────────────── PROCESS (connected timeline) ───────────────────────── */
export function ProcessTimeline() {
  const reduce = useReducedMotionSafe();
  const steps = [
    {
      icon: MessagesSquare,
      t: "Enquire",
      d: "Send a spec, a drawing or a photo of the worn part. We identify it accurately.",
    },
    {
      icon: ShieldCheck,
      t: "Match",
      d: "We recommend the right grade, material or brand from our stocked range or sourced direct.",
    },
    {
      icon: Truck,
      t: "Deliver",
      d: "Dispatched from our Hosur head office or a regional branch, on the timeline you need.",
    },
  ];

  return (
    <section id="process" className="scroll-mt-28 page-wrap mt-16 sm:mt-24">
      <SectionHead title="Three steps from query to" accent="crate." />

      <ol className="relative mt-10 grid gap-8 md:grid-cols-3">
        {/* Desktop connector line, drawn on scroll */}
        <motion.div
          aria-hidden
          initial={reduce ? false : { scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1.2, ease }}
          className="absolute left-[16%] right-[16%] top-7 hidden h-px origin-left bg-gradient-to-r from-brass via-brass/50 to-brass/10 md:block"
        />
        {/* Mobile connector line */}
        <div
          aria-hidden
          className="absolute bottom-6 left-7 top-7 w-px bg-gradient-to-b from-brass via-brass/40 to-transparent md:hidden"
        />

        {steps.map((s, i) => (
          <Reveal
            as="li"
            delay={i * 0.15}
            key={s.t}
            className="relative flex gap-5 md:flex-col md:items-center md:gap-5 md:text-center"
          >
            <span className="relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-brass/30 bg-surface text-brass shadow-soft">
              <s.icon className="h-6 w-6" />
              <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-brass text-[11px] font-black text-white">
                {i + 1}
              </span>
            </span>
            <div>
              <h3 className="font-display text-2xl font-black tracking-tight text-ink">{s.t}</h3>
              <p className="mt-2 max-w-sm text-base leading-relaxed text-muted-foreground">{s.d}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
