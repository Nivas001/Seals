import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, CheckCircle2, Phone, Mail } from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { TrustPoints } from "@/components/site/TrustPoints";
import { getProductPageData, getCategories, getContactInfo } from "@/lib/catalog";
import { absoluteImage, photoSet } from "@/lib/media";
import { CreativeNotFound } from "@/components/site/CreativeNotFound";
import { CreativePoster } from "@/components/ui/CreativePoster";
import { AddToQuote } from "@/components/site/QuoteList";
import { PipeFlow } from "@/components/motion/PipeFlow";
import { CATEGORY_MORPH, WordReveal, morphPhoto } from "@/lib/motion";

import { UnobtainiumPumpEasterEgg } from "@/components/site/easter-eggs/UnobtainiumPump";
import { AntiGravityBearingEasterEgg } from "@/components/site/easter-eggs/AntiGravityBearing";
import { FlubberEasterEgg } from "@/components/site/easter-eggs/Flubber";

export const Route = createFileRoute("/products/$category_/$item")({
  loader: async ({ params }) => {
    const pCategory = (params as any).category_ || (params as any).category;
    if (pCategory === "pumps" && params.item === "quantum-slurry-hyper-pump") {
      return {
        isEasterEgg: true,
        type: "unobtainium",
        detail: null,
        siblings: [],
        allCategories: [],
        contactInfo: null,
      };
    }
    if (pCategory === "bearings" && params.item === "anti-gravity-bearing") {
      return {
        isEasterEgg: true,
        type: "antigravity",
        detail: null,
        siblings: [],
        allCategories: [],
        contactInfo: null,
      };
    }
    if (pCategory === "elastomers" && params.item === "flubber") {
      return {
        isEasterEgg: true,
        type: "flubber",
        detail: null,
        siblings: [],
        allCategories: [],
        contactInfo: null,
      };
    }
    const [pageData, allCategories, contactInfo] = await Promise.all([
      getProductPageData({ data: { slug: params.item } }),
      getCategories(),
      getContactInfo(),
    ]);
    if (!pageData || !pageData.product) throw notFound();
    return {
      isEasterEgg: false,
      detail: pageData.product,
      siblings: pageData.siblings || [],
      allCategories,
      contactInfo,
      type: null,
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "Product not found — AARRKKAA International" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    if (loaderData.isEasterEgg) {
      const titles: Record<string, string> = {
        unobtainium: "Quantum Slurry Hyper-Pump | AARRKKAA International",
        antigravity: "Anti-Gravity Bearing | AARRKKAA International",
        flubber: "Industrial Flubber | AARRKKAA International",
      };
      return {
        meta: [
          { title: titles[loaderData.type as string] },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const d = loaderData.detail!;
    // "Buy ... in Hosur" matches local buying searches; the category name keeps the page specific.
    const title = `Buy ${d.name} in Hosur — ${d.category.name} | AARRKKAA International`;
    const description = `${d.description ? d.description.replace(/\.?\s*$/, ". ") : ""}Buy from AARRKKAA International, Hosur, Tamil Nadu. Supplied across India and worldwide.`;
    const url = `https://www.aarrkkaa.com/products/${d.category.slug}/${d.slug}`;
    const image = absoluteImage(d.image || d.category.image);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: "https://www.aarrkkaa.com/" },
              {
                "@type": "ListItem",
                position: 2,
                name: "Products",
                item: "https://www.aarrkkaa.com/products",
              },
              {
                "@type": "ListItem",
                position: 3,
                name: d.category.name,
                item: `https://www.aarrkkaa.com/products/${d.category.slug}`,
              },
              { "@type": "ListItem", position: 4, name: d.name, item: url },
            ],
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: d.name,
            description: d.description,
            ...(image ? { image } : {}),
            url,
            category: d.category.name,
            brand: {
              "@type": "Brand",
              name: "AARRKKAA International",
            },
          }),
        },
      ],
    };
  },
  component: ItemPage,
  notFoundComponent: CreativeNotFound,
});

function ItemPage() {
  const data = Route.useLoaderData();
  if (data.isEasterEgg) {
    if (data.type === "unobtainium") return <UnobtainiumPumpEasterEgg />;
    if (data.type === "antigravity") return <AntiGravityBearingEasterEgg />;
    if (data.type === "flubber") return <FlubberEasterEgg />;
  }

  const detail = data.detail!;
  const d = detail;
  const c = d.category;
  const contactInfo = data.contactInfo;
  const phone = contactInfo?.phones?.[0] || "+91 78069 36475";
  const email = contactInfo?.emails?.[0] || "aarrkkaainternational@gmail.com";
  const siblings = data.siblings || [];
  const allCategories = data.allCategories || [];
  const relatedCategories = allCategories.filter((cat: any) => cat.slug !== c.slug);

  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />
      <main className="pt-28 sm:pt-32">
        <section className="page-wrap">
          <nav aria-label="Breadcrumb" className="text-[12px] text-muted-foreground">
            <Link to="/" className="inline-block py-2 hover:text-ink">
              Home
            </Link>
            <span className="mx-1.5">/</span>
            <Link to="/products" className="inline-block py-2 hover:text-ink">
              Products
            </Link>
            <span className="mx-1.5">/</span>
            <Link
              to="/products/$category"
              params={{ category: c.slug }}
              className="inline-block py-2 hover:text-ink"
            >
              {c.name}
            </Link>
            <span className="mx-1.5">/</span>
            <span className="text-ink">{d.name}</span>
          </nav>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:gap-14">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-brass" />
                {c.name}
              </div>
              <h1
                className="mt-3 font-display font-black leading-[0.98] tracking-[-0.03em] text-ink"
                style={{ fontSize: "clamp(2.25rem, 5.2vw, 4.25rem)" }}
              >
                <WordReveal key={d.slug} text={d.name} delay={0.05} />
              </h1>
              <p className="mt-4 text-lg font-medium text-ink/80">{d.tagline}</p>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                {d.description}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/contact"
                  search={{ category: c.name, product: d.name }}
                  className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-background hover:bg-ink/85"
                >
                  Request a quote <ArrowRight className="h-4 w-4" />
                </Link>
                <AddToQuote
                  size="lg"
                  className="!h-auto !px-5 !py-3"
                  label="Add to quote list"
                  item={{
                    slug: d.slug,
                    name: d.name,
                    category: c.name,
                    categorySlug: c.slug,
                    image: d.image || c.image,
                  }}
                />
                <a
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-5 py-3 text-sm font-semibold text-ink hover:bg-white"
                >
                  <Phone className="h-4 w-4" /> {phone}
                </a>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-5 py-3 text-sm font-semibold text-ink hover:bg-white"
                >
                  <Mail className="h-4 w-4" /> Email enquiry
                </a>
              </div>
            </div>

            <div className="relative order-first lg:order-none aspect-[4/3] overflow-hidden rounded-[1.75rem] border border-hairline bg-surface shadow-lift">
              {d.image || c.image ? (
                <img
                  src={d.image || c.image}
                  srcSet={photoSet(d.image || c.image)}
                  sizes="(min-width: 1024px) 46vw, 92vw"
                  alt={`${d.name} — ${c.name}`}
                  data-morph-target=""
                  style={{ viewTransitionName: CATEGORY_MORPH }}
                  className="h-full w-full object-cover"
                  width={1200}
                  height={900}
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                />
              ) : (
                <CreativePoster title={d.name} />
              )}
              {!d.image && c.image && (
                <div className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-ink/75">
                  Representative photo of our {c.name.toLowerCase()} range
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="page-wrap mt-10 ">
          <TrustPoints />
        </section>

        {/* Bento: specs + benefits + applications */}
        <section className="page-wrap mt-16 sm:mt-16">
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-[1.5rem] border border-hairline bg-surface p-6 shadow-soft lg:col-span-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                Specifications
              </div>
              <h2 className="mt-1 font-display text-2xl font-black tracking-tight text-ink sm:text-3xl">
                Technical profile
              </h2>
              <dl className="mt-6 divide-y divide-hairline">
                {d.specs.map((s: any) => (
                  <div
                    key={s.label}
                    className="grid grid-cols-1 gap-1 px-2 py-3 transition-colors hover:bg-brass/[0.06] sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4"
                  >
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                      {s.label}
                    </dt>
                    <dd className="break-words text-sm font-medium text-ink">{s.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">
                Specifications are typical and vary by variant. Share your duty conditions for an
                exact recommendation.
              </p>
            </div>

            <div className="rounded-[1.5rem] border border-hairline bg-ink p-6 text-background shadow-soft">
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                Key benefits
              </div>
              <h2 className="mt-1 font-display text-2xl font-black tracking-tight sm:text-3xl">
                Why this product
              </h2>
              <ul className="mt-6 space-y-3">
                {d.benefits.map((b: any) => (
                  <li
                    key={b.text}
                    className="flex items-start gap-3 text-sm leading-relaxed text-background/90"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
                    <span>{b.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <div
              className={`rounded-[1.5rem] border border-hairline bg-surface p-6 lg:col-span-1 ${d.applications.length ? "" : "hidden"}`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                Applications
              </div>
              <h3 className="mt-1 font-display text-xl font-black tracking-tight text-ink">
                Typical industries
              </h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {d.applications.map((a: any) => (
                  <span
                    key={a.text}
                    className="rounded-full border border-hairline bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/70"
                  >
                    {a.text}
                  </span>
                ))}
              </div>
            </div>

            {c.slug !== "motors-and-gearboxes" && siblings.length > 0 && (
              <div className="rounded-[1.5rem] border border-hairline bg-surface p-6 lg:col-span-2">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">
                      In the same range
                    </div>
                    <h3 className="mt-1 font-display text-xl font-black tracking-tight text-ink">
                      Other {c.name.toLowerCase()}
                    </h3>
                  </div>
                  <Link
                    to="/products/$category"
                    params={{ category: c.slug }}
                    className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/70 hover:text-ink"
                  >
                    View all →
                  </Link>
                </div>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {siblings.map((s: any) => (
                    <li key={s.slug}>
                      <Link
                        to="/products/$category/$item"
                        params={{ category: c.slug, item: s.slug }}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-hairline bg-white p-3 transition hover:border-ink/25"
                      >
                        <span className="text-sm font-semibold text-ink">{s.name}</span>
                        <ArrowRight className="h-4 w-4 text-ink/50 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* Related categories */}
        <section className="page-wrap mt-14 sm:mt-20">
          <h2 className="font-display text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Related categories
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedCategories.slice(0, 4).map((o: any) => (
              <Link
                key={o.slug}
                to="/products/$category"
                params={{ category: o.slug }}
                onClick={morphPhoto}
                className="press group overflow-hidden rounded-3xl border border-hairline bg-surface hover:border-brass/40 hover:shadow-lift"
              >
                <div className="relative aspect-[5/3] overflow-hidden">
                  {o.image ? (
                    <img
                      src={o.image}
                      srcSet={photoSet(o.image)}
                      sizes="(min-width: 1024px) 25vw, 46vw"
                      alt={o.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <CreativePoster title={o.name} />
                  )}
                </div>
                <div className="p-4">
                  <div className="font-display text-base font-bold tracking-tight text-ink">
                    {o.name}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="page-wrap mt-14 sm:mt-20">
          <div className="relative overflow-hidden rounded-[1.75rem] bg-ink p-8 text-background shadow-lift sm:p-12">
            <PipeFlow tone="dark" />
            <div className="relative grid gap-6 sm:grid-cols-[1.4fr_1fr] sm:items-end">
              <div>
                <h3 className="font-display text-2xl font-black tracking-tight sm:text-4xl">
                  Need this {d.name.toLowerCase()} for your line?
                </h3>
                <p className="mt-3 max-w-xl text-sm text-background/70">
                  Share your duty conditions and drawings — our team responds with a technical
                  recommendation and a firm quote.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 sm:justify-end">
                <Link
                  to="/contact"
                  search={{ category: c.name, product: d.name }}
                  className="inline-flex items-center gap-2 rounded-full bg-brass px-5 py-3 text-sm font-semibold text-white hover:bg-brass/90"
                >
                  Send enquiry <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-2 rounded-full border border-background/25 bg-transparent px-5 py-3 text-sm font-semibold text-background hover:bg-background/10"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      {/* Sticky quote bar on phones */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background/90 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {c.name}
            </div>
            <div className="truncate font-display text-base font-black text-ink">{d.name}</div>
          </div>
          <Link
            to="/contact"
            search={{ category: c.name, product: d.name }}
            className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-ink px-5 text-sm font-semibold text-background transition active:scale-95"
          >
            Get quote <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
      <div aria-hidden className="h-20 lg:hidden" />
      <Footer />
    </div>
  );
}
