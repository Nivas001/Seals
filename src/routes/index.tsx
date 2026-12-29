import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { photoSet } from "@/lib/media";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Mail,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import heroImg from "@/assets/hero-pump.webp";
import factoryImg from "@/assets/factory.webp";
import { CATEGORIES, COMPANY } from "@/data/catalog";
import { getHeroImages, getHomeCategories } from "@/lib/catalog";
import { CountUp, Reveal, WordReveal, morphPhoto, Sheen } from "@/lib/motion";
import {
  FinderBand,
  IndustriesShowcase,
  GlobalReach,
  WhyUsBento,
  ProcessTimeline,
} from "@/components/home/HomeSections";
import { IndustryIcon, type IndustryKey } from "@/components/illustrations/IndustryArt";
import { PartIllustration } from "@/components/illustrations/PartIllustration";
import { SealAssembly } from "@/components/illustrations/SealAssembly";
import { Magnetic } from "@/components/motion/Magnetic";
import { PipeFlow } from "@/components/motion/PipeFlow";
import { ScrollWords } from "@/components/motion/ScrollWords";
import { TiltCard } from "@/components/motion/TiltCard";
import { VelocityMarquee } from "@/components/motion/VelocityMarquee";
import { FaqSection } from "@/components/site/FaqSection";
import { Footer } from "@/components/site/Footer";
import { Navbar } from "@/components/site/Navbar";
import { Offices } from "@/components/site/Offices";
import { PartSearch } from "@/components/site/PartSearch";
import { SectionHead } from "@/components/site/SectionHead";
import { LineSidebar } from "@/components/ui/LineSidebar";

export const Route = createFileRoute("/")({
  component: Home,
  loader: async () => {
    const [heroImages, dbCategories] = await Promise.all([getHeroImages(), getHomeCategories()]);
    return { heroImages, dbCategories };
  },
});

// Eight tiles that fill a 6-column grid exactly, two rows deep on large screens.
const BENTO = ["lg:col-span-2 lg:row-span-2", "", "", "lg:col-span-2", "", "", "", ""];

function StatItem({ target, suffix, label }: { target: number; suffix: string; label: string }) {
  return (
    <div className="relative">
      <CountUp
        target={target}
        suffix={suffix}
        className="block font-display text-4xl font-black tabular-nums tracking-tight text-ink sm:text-6xl"
      />
      <div className="mt-1 px-2 text-xs font-medium text-muted-foreground sm:text-sm">{label}</div>
    </div>
  );
}

function Home() {
  const { heroImages, dbCategories } = Route.useLoaderData();
  const featured =
    dbCategories && dbCategories.length > 0
      ? dbCategories.map((cat) => {
          const staticMatch = CATEGORIES.find((c) => c.slug === cat.slug);
          return {
            slug: cat.slug,
            name: cat.name,
            short: cat.short || staticMatch?.short || "",
            description: cat.description || staticMatch?.description || "",
            image: cat.image || staticMatch?.image || "",
            count: cat._count?.products || staticMatch?.count || 0,
          };
        })
      : CATEGORIES;

  const sidebarSections = [
    { id: "hero", label: "Overview" },
    { id: "about", label: "About Us" },
    { id: "catalog", label: "Products" },
    { id: "anatomy", label: "Inside a seal" },
    { id: "industries", label: "Industries" },
    { id: "global", label: "Global Reach" },
    { id: "offices", label: "Our Offices" },
    { id: "why-us", label: "Why AARRKKAA" },
    { id: "testimonials", label: "Reviews" },
    { id: "process", label: "How We Work" },
    { id: "faq", label: "FAQ" },
    { id: "contact", label: "Contact" },
  ];

  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />
      <LineSidebar sections={sidebarSections} />
      <main>
        <Hero images={heroImages} />
        <CategoryMarquee categories={featured} />
        <Statement categoryCount={featured.length} />
        <ProductsBento featured={featured.slice(0, 8)} total={featured.length} />
        <SealAssembly />
        <FinderBand />
        <IndustriesShowcase />
        <GlobalReach />
        <WhyUsBento />
        <ProcessTimeline />
        <section id="offices" className="page-wrap mt-16 scroll-mt-28 sm:mt-24">
          <SectionHead title="Two offices," accent="one team.">
            Orders and stock run from Hosur. Our branch office is in Marakanam. Pick one to see it
            on the map.
          </SectionHead>
          <Offices className="mt-8" />
        </section>
        <Testimonials />
        <LocalSupplier />
        <FaqSection className="mt-16 sm:mt-24" />
        <CTABand />
      </main>
      <Footer />
      <FloatingActions />
    </div>
  );
}

/* ─── Floating WhatsApp + Scroll-to-top ─── */
function FloatingActions() {
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="fixed bottom-6 right-4 z-30 flex flex-col items-end gap-3 sm:right-6">
      {/* Scroll to top */}
      <AnimatePresence>
        {showTop && (
          <motion.button
            key="scroll-top"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.2 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="grid h-11 w-11 place-items-center rounded-full border border-hairline bg-background shadow-lift text-ink/70 transition hover:text-ink hover:-translate-y-0.5"
            aria-label="Scroll to top"
          >
            <ChevronUp className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* WhatsApp */}
      <a
        href="https://wa.me/917806936475"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group relative flex items-center gap-2 overflow-hidden rounded-full shadow-lift transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_20px_40px_-12px_rgba(37,211,102,0.4)]"
        style={{ background: "#25D366" }}
      >
        {/* Expanded label on hover */}
        <span className="max-w-0 overflow-hidden pl-0 text-[12px] sm:text-[13px] font-semibold text-white transition-all duration-300 group-hover:max-w-[140px] group-hover:pl-3 sm:group-hover:pl-4 whitespace-nowrap">
          Chat with us
        </span>
        <span className="grid h-11 w-11 sm:h-12 sm:w-12 shrink-0 place-items-center">
          <svg
            className="h-5 w-5 sm:h-6 sm:w-6 text-white"
            fill="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </span>
      </a>
    </div>
  );
}

/* ─────────────────────────── HERO ─────────────────────────── */
function Hero({ images }: { images: { id: string; url: string }[] }) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true }, [
    Autoplay({ delay: 4000, stopOnInteraction: false }),
  ]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const mediaScale = useTransform(heroProgress, [0, 1], [1, 1.08]);
  const mediaY = useTransform(heroProgress, [0, 1], [0, 40]);

  const scrollPrev = useCallback(() => {
    if (emblaApi) emblaApi.scrollPrev();
  }, [emblaApi]);

  const scrollNext = useCallback(() => {
    if (emblaApi) emblaApi.scrollNext();
  }, [emblaApi]);

  const scrollTo = useCallback(
    (index: number) => {
      if (emblaApi) emblaApi.scrollTo(index);
    },
    [emblaApi],
  );

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      setSelectedIndex(emblaApi.selectedScrollSnap());
    };
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    onSelect();
  }, [emblaApi]);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="scroll-mt-28 relative overflow-hidden pt-28 sm:pt-32 lg:pt-36"
    >
      <PipeFlow className="opacity-70" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-[0.35]">
        <div className="grid-lines absolute inset-0" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, oklch(0.985 0.005 85 / 0) 55%, oklch(0.985 0.005 85) 82%)",
          }}
        />
      </div>

      <div className="relative page-wrap">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="flex flex-col justify-center">
            <div className="enter inline-flex w-fit items-center gap-2 rounded-full border border-hairline bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              AARRKKAA International, Hosur and Marakanam
            </div>

            <h1
              className="mt-5 text-balance font-display font-black leading-[0.98] tracking-[-0.035em] text-ink"
              style={{ fontSize: "clamp(2.4rem, 5.4vw, 5.25rem)" }}
            >
              <WordReveal text="Precision parts for plants that" delay={0.05} />{" "}
              <span className="enter inline-block" style={{ animationDelay: "0.45s" }}>
                <Sheen>can&rsquo;t stop.</Sheen>
              </span>
            </h1>

            <p
              className="enter mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
              style={{ animationDelay: "0.5s" }}
            >
              AARRKKAA International is a mechanical seal and pump spares supplier in Hosur, Tamil
              Nadu. Genuine mechanical seals, pumps, bearings, elastomers and stainless steel for
              process plants. Send us a part number, drawing or photo, and we match it accurately
              and ship it on time, anywhere.
            </p>

            <div className="enter relative z-20 mt-7 max-w-xl" style={{ animationDelay: "0.58s" }}>
              <PartSearch id="hero-search" />
            </div>

            <div
              className="enter mt-5 flex flex-wrap items-center gap-3"
              style={{ animationDelay: "0.66s" }}
            >
              <Magnetic>
                <Link
                  to="/contact"
                  className="press group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-background shadow-lift hover:bg-ink/85"
                >
                  Get a quote
                  <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Magnetic>
                <Link
                  to="/products"
                  className="press inline-flex h-12 items-center rounded-full border border-ink/15 bg-white/70 px-6 text-sm font-semibold text-ink backdrop-blur hover:bg-white"
                >
                  Explore the catalog
                </Link>
              </Magnetic>
              <Link
                to="/wizard"
                className="group inline-flex h-12 items-center gap-1.5 px-2 text-sm font-bold text-brass underline-offset-4 hover:underline"
              >
                Find my seal <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
            </div>

            <ul
              className="enter mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-medium text-ink/75"
              style={{ animationDelay: "0.7s" }}
            >
              {[
                "Genuine, traceable parts",
                "Quote within one working day",
                "Dispatch worldwide",
              ].map((t) => (
                <li key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Hero bento */}
          <motion.div style={{ y: mediaY }} className="enter relative">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[2rem] sm:aspect-[4/3] lg:aspect-auto lg:h-[min(38rem,calc(100dvh-10rem))] border border-hairline bg-surface shadow-lift">
              {images.length > 0 ? (
                <div className="relative h-full w-full">
                  <div className="overflow-hidden h-full w-full" ref={emblaRef}>
                    <div className="flex h-full touch-pan-y touch-pinch-zoom">
                      {images.map((img, idx) => (
                        <div className="flex-[0_0_100%] min-w-0 relative h-full" key={img.id}>
                          <motion.img
                            style={{ scale: mediaScale }}
                            src={img.url}
                            srcSet={photoSet(img.url)}
                            sizes="(min-width: 1024px) 46vw, 92vw"
                            alt="Hero product showcase"
                            loading={idx === 0 ? "eager" : "lazy"}
                            fetchPriority={idx === 0 ? "high" : "auto"}
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Navigation Buttons */}
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-between px-4 opacity-100 md:opacity-0 md:hover:opacity-100 transition-opacity duration-300">
                    <button
                      onClick={scrollPrev}
                      aria-label="Previous slide"
                      className="pointer-events-auto bg-background/80 backdrop-blur border border-hairline text-ink hover:bg-brass hover:text-white p-2.5 rounded-full transition-colors shadow-sm"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      onClick={scrollNext}
                      aria-label="Next slide"
                      className="pointer-events-auto bg-background/80 backdrop-blur border border-hairline text-ink hover:bg-brass hover:text-white p-2.5 rounded-full transition-colors shadow-sm"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Indicators */}
                  <div className="absolute bottom-28 left-1/2 -translate-x-1/2 flex items-center gap-2">
                    {images.map((_, idx) => (
                      <button
                        key={idx}
                        onClick={() => scrollTo(idx)}
                        className={`relative after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] transition-all duration-300 rounded-full ${
                          idx === selectedIndex
                            ? "w-6 h-1.5 bg-brass"
                            : "w-1.5 h-1.5 bg-white/50 hover:bg-white/80"
                        }`}
                        aria-label={`Go to slide ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <img
                  src={heroImg}
                  alt="Precision industrial centrifugal pump assembly with brushed stainless steel housing and polished brass fittings"
                  width={1600}
                  height={1400}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, transparent 55%, oklch(0.14 0.02 260 / 0.35) 100%)",
                }}
              />

              {/* Head office card */}
              <div
                className="enter glass-strong absolute bottom-4 left-4 right-4 rounded-2xl p-4"
                style={{ animationDelay: "0.75s" }}
              >
                <ul className="grid grid-cols-2 divide-x divide-ink/10">
                  {COMPANY.locations.map((o) => (
                    <li key={o.id} className="px-3 first:pl-0 last:pr-0">
                      <a href="#offices" className="group block">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-ink group-hover:text-brass">
                          <MapPin className="h-4 w-4 text-brass" /> {o.shortCity}
                        </span>
                        <span className="mt-0.5 block text-xs leading-snug text-ink/70">
                          {o.label}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

type Tile = {
  slug: string;
  name: string;
  short: string;
  description: string;
  image: string;
  count: number;
};

/* ─── CATEGORY MARQUEE ─── */
function CategoryMarquee({ categories }: { categories: Tile[] }) {
  return (
    <VelocityMarquee className="mt-10 py-3 sm:mt-12">
      {categories.map((c) => (
        <Link
          key={c.slug}
          to="/products/$category"
          params={{ category: c.slug }}
          className="press mr-3 inline-flex h-16 items-center gap-3 whitespace-nowrap rounded-full border border-hairline bg-surface pl-3 pr-6 font-display text-lg font-bold tracking-tight text-ink hover:border-brass/50 hover:text-brass"
        >
          <span className="grid h-11 w-11 place-items-center rounded-full bg-brass/[0.08]">
            <PartIllustration slug={c.slug} className="h-7 w-7" />
          </span>
          {c.name}
        </Link>
      ))}
    </VelocityMarquee>
  );
}

/* ─── STATEMENT ─── who we are, lit word by word, with the counts */
function Statement({ categoryCount }: { categoryCount: number }) {
  return (
    <section id="about" className="page-wrap mt-14 scroll-mt-28 text-center sm:mt-20">
      <ScrollWords
        className="mx-auto max-w-6xl text-balance font-display text-3xl font-black leading-[1.12] tracking-tight text-ink sm:text-5xl xl:text-6xl"
        text="We buy from manufacturers and trusted sellers, compare prices for you, and deliver the parts your plant needs for less than the market."
      />
      <div className="mx-auto mt-10 grid max-w-4xl grid-cols-3 divide-x divide-hairline">
        <StatItem target={categoryCount} suffix="" label="Product categories" />
        <StatItem target={8} suffix="" label="Sectors served" />
        <StatItem target={100} suffix="+" label="SKU lines stocked" />
      </div>
      <Link
        to="/about"
        className="press group mt-8 inline-flex h-12 items-center gap-2 rounded-full border border-ink/15 px-6 text-sm font-semibold text-ink hover:bg-white"
      >
        Our story <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </Link>
    </section>
  );
}

/* ─── PRODUCTS BENTO ─── */
function ProductsBento({ featured, total }: { featured: Tile[]; total: number }) {
  return (
    <section id="catalog" className="page-wrap mt-16 scroll-mt-28 sm:mt-24">
      <SectionHead title="A catalog built for" accent="process reliability." />
      <div className="mt-8 grid auto-rows-[170px] grid-cols-2 gap-3 sm:auto-rows-[220px] sm:gap-4 md:grid-cols-4 lg:auto-rows-[260px] lg:grid-cols-6">
        {featured.map((cat, i) => (
          <Reveal tilt delay={(i % 4) * 0.07} key={cat.slug} className={BENTO[i]}>
            <TiltCard className="rounded-3xl">
              <Link
                to="/products/$category"
                params={{ category: cat.slug }}
                onClick={morphPhoto}
                className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-3xl border border-hairline bg-ink p-4 sm:p-5"
              >
                {cat.image && (
                  <img
                    src={cat.image}
                    srcSet={photoSet(cat.image)}
                    sizes="(min-width: 1024px) 33vw, 46vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="media-zoom pointer-events-none absolute inset-0 h-full w-full object-cover group-hover:scale-[1.08]"
                  />
                )}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/15 to-transparent"
                />
                <div className="relative flex items-start justify-between">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-ink">
                    {cat.count} {cat.count === 1 ? "item" : "items"}
                  </span>
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink transition duration-300 group-hover:rotate-45 group-hover:bg-brass group-hover:text-white">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div className="relative">
                  <h3
                    className={`font-display font-black tracking-tight text-white ${i === 0 ? "text-xl sm:text-4xl" : "text-lg sm:text-2xl"}`}
                  >
                    {cat.name}
                  </h3>
                  <p
                    className={`mt-1 hidden max-w-xs text-sm leading-snug text-white/85 ${i === 0 || i === 3 ? "sm:block" : ""}`}
                  >
                    {cat.short}
                  </p>
                </div>
              </Link>
            </TiltCard>
          </Reveal>
        ))}
      </div>
      <div className="mt-7 flex justify-center">
        <Magnetic>
          <Link
            to="/products"
            className="press group inline-flex h-12 items-center gap-2 rounded-full bg-brass px-6 text-sm font-semibold text-white hover:bg-brass/90"
          >
            See all {total} categories{" "}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        </Magnetic>
      </div>
    </section>
  );
}

/* ─── INDUSTRIES ─── */
/* ─── TESTIMONIALS ─── */
// Quotes stay anonymous: no company names or logos.
type Testimonial = { quote: string; name: string; role: string; industry: IndustryKey };

const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "AARRKKAA consistently delivers the right mechanical seals on time. Their matching accuracy and fast response have kept our production lines running without interruption.",
    name: "Production Manager",
    role: "Food Processing Plant, Tamil Nadu",
    industry: "food",
  },
  {
    quote:
      "We rely on AARRKKAA for all our pump spares and stainless steel fittings. Their team responds quickly to urgent requests and their components are always genuine.",
    name: "Maintenance Engineer",
    role: "Pharmaceutical Facility, Karnataka",
    industry: "pharma",
  },
  {
    quote:
      "Sourcing PTFE and elastomeric components used to take weeks. With AARRKKAA, we get accurate quotes and fast dispatch from their regional stock. Outstanding service.",
    name: "Procurement Head",
    role: "Chemical Process Industry, Andhra Pradesh",
    industry: "chemical",
  },
];

function Testimonials() {
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const scrollLeft = scrollRef.current.scrollLeft;
    const itemWidth = scrollRef.current.children[0]?.clientWidth || 300;
    const index = Math.round(scrollLeft / (itemWidth + 16)); // 16px gap
    setActiveIndex(Math.min(Math.max(index, 0), TESTIMONIALS.length - 1));
  };

  return (
    <section id="testimonials" className="scroll-mt-28 relative page-wrap mt-16 sm:mt-24">
      {/* Background accent */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-8 top-1/2 -translate-y-1/2 h-64 rounded-[3rem] opacity-5"
        style={{ background: "var(--gradient-brand)", filter: "blur(48px)" }}
      />

      <div className="relative">
        <SectionHead title="What plant teams" accent="say about us." />

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="mt-10 flex snap-x snap-mandatory scroll-pl-5 lg:scroll-pl-0 overflow-x-auto pb-4 gap-4 lg:grid lg:grid-cols-3 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] -mx-5 px-5 pt-2 lg:mx-0 lg:px-0 lg:pb-0 lg:overflow-visible"
        >
          {TESTIMONIALS.map((t, i) => (
            <Reveal
              delay={i * 0.1}
              key={i}
              className="snap-start shrink-0 w-[80%] md:w-[45%] lg:w-auto flex"
            >
              <TiltCard className="w-full rounded-3xl">
                <div className="flex h-full flex-col justify-between rounded-3xl border border-hairline bg-surface p-6 sm:p-8">
                  <div>
                    {/* Stars */}
                    <div className="flex gap-0.5 mb-4">
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Star key={j} className="h-4 w-4 fill-brass text-brass" />
                      ))}
                    </div>
                    <p className="text-base leading-relaxed text-ink/85 sm:text-lg">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 flex items-center gap-3 border-t border-hairline pt-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brass/[0.08] text-ink">
                      <IndustryIcon kind={t.industry} className="h-7 w-7" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-ink">{t.name}</div>
                      <div className="mt-0.5 text-[12px] text-muted-foreground">{t.role}</div>
                    </div>
                  </div>
                </div>
              </TiltCard>
            </Reveal>
          ))}
        </div>

        {/* Mobile Indicator Dots */}
        <div className="mt-4 flex items-center justify-center gap-2 lg:hidden">
          {TESTIMONIALS.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === activeIndex ? "w-4 bg-brass" : "w-1.5 bg-ink/20"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── LOCAL SUPPLIER (who we are, where we serve — plain text for search engines and buyers) ─── */
const SERVICE_AREAS = [
  "Hosur",
  "Marakanam",
  "Krishnagiri",
  "Bengaluru",
  "Chennai",
  "Coimbatore",
  "Tamil Nadu",
  "Karnataka",
  "Across India",
  "Worldwide",
];

function LocalSupplier() {
  return (
    <section id="local" className="scroll-mt-28 page-wrap mt-16 sm:mt-24">
      <Reveal className="grid gap-8 rounded-[2rem] border border-hairline bg-surface p-7 sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:gap-14">
        <div>
          <h2 className="font-display text-3xl font-black leading-[1.05] tracking-tight text-ink sm:text-4xl">
            Mechanical seal and pump spares supplier in Hosur, Tamil Nadu.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground">
            Single-spring, cartridge, agitator and rotary union seals, plus the O-rings, gaskets,
            oil seals and pump spares that go with them. Plants in the Hosur&ndash;Bengaluru
            industrial belt can get fast-moving lines straight from our stock; the rest of India and
            export orders ship by road, air or sea.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/products/$category"
              params={{ category: "mechanical-seals" }}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-background transition hover:bg-ink/85"
            >
              Mechanical seals <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-3 text-sm font-semibold text-ink transition hover:bg-white"
            >
              Get a quote
            </Link>
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Areas we serve
          </div>
          <ul className="mt-4 flex flex-wrap gap-2">
            {SERVICE_AREAS.map((a) => (
              <li
                key={a}
                className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-background px-4 py-2 text-sm font-semibold text-ink/80"
              >
                <MapPin className="h-3.5 w-3.5 text-brass" /> {a}
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-1.5 text-sm leading-relaxed text-muted-foreground">
            {COMPANY.locations.map((o) => (
              <p key={o.id}>
                {o.label}:{" "}
                <a
                  href={o.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink underline-offset-4 hover:underline"
                >
                  {o.full}
                </a>
                .
              </p>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

/* ─── CTA BAND ─── */
function CTABand() {
  return (
    <section id="contact" className="scroll-mt-28 page-wrap mt-16 sm:mt-24">
      <Reveal className="relative overflow-hidden rounded-[2rem] p-8 sm:p-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--gradient-brand)" }}
        />
        <PipeFlow tone="dark" />
        <img
          src={factoryImg}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 mix-blend-luminosity"
          loading="lazy"
        />
        <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
              Need a specific spare?
            </span>
            <h2 className="mt-3 font-display text-3xl font-black leading-[1.02] tracking-tight text-white sm:text-5xl">
              Tell us the part.
              <br />
              We&rsquo;ll match it.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
              Share a drawing, a model number or a picture. Our team responds with the exact grade,
              brand and delivery timeline.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-col">
            <a
              href="tel:+917806936475"
              className="press glass-strong col-span-2 sm:col-span-1 flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-0 sm:px-5 sm:py-4"
            >
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Call sales
                </div>
                <div className="mt-1 font-display text-sm font-bold text-ink sm:mt-0 sm:text-lg">
                  +91 78069 36475
                </div>
              </div>
              <Phone className="h-5 w-5 self-end text-brass sm:self-auto" />
            </a>
            <a
              href="https://wa.me/917806936475"
              target="_blank"
              rel="noopener noreferrer"
              className="press glass-strong col-span-2 sm:col-span-1 flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-0 sm:px-5 sm:py-4"
            >
              <div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  WhatsApp
                </div>
                <div className="mt-1 font-display text-sm font-bold text-ink sm:mt-0 sm:text-lg">
                  Chat instantly
                </div>
              </div>
              <svg
                className="h-5 w-5 self-end text-[#25D366] sm:self-auto"
                fill="currentColor"
                viewBox="0 0 24 24"
                aria-hidden
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </a>
            <a
              href="mailto:aarrkkaainternational@gmail.com"
              className="press glass-strong col-span-2 flex flex-col items-start justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:gap-0 sm:px-5 sm:py-4"
            >
              <div className="w-full min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Email
                </div>
                <div className="mt-1 truncate font-display text-sm font-bold text-ink sm:mt-0 sm:text-lg">
                  aarrkkaainternational@gmail.com
                </div>
              </div>
              <Mail className="h-5 w-5 shrink-0 self-end text-brass sm:self-auto" />
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
