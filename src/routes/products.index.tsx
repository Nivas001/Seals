import { createFileRoute, Link } from "@tanstack/react-router";
import { photoSet } from "@/lib/media";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Navbar } from "@/components/site/Navbar";
import { Footer } from "@/components/site/Footer";
import { PartSearch } from "@/components/site/PartSearch";
import { PhotoFan } from "@/components/motion/PhotoFan";
import { PipeFlow } from "@/components/motion/PipeFlow";
import { TiltCard } from "@/components/motion/TiltCard";
import { getCategories } from "@/lib/catalog";
import { CreativePoster } from "@/components/ui/CreativePoster";
import { PartIllustration } from "@/components/illustrations/PartIllustration";
import { Reveal, WordReveal, morphPhoto, Sheen } from "@/lib/motion";

export const Route = createFileRoute("/products/")({
  head: () => ({
    meta: [
      { title: "Products — Mechanical Seals, Pumps, Bearings & Spares | AARRKKAA Hosur" },
      {
        name: "description",
        content:
          "Buy pumps, mechanical seals, O-rings, gaskets, silicone, hoses, stainless steel, bearings, springs, valves and couplings from AARRKKAA International, Hosur, Tamil Nadu. Supplied across India and worldwide.",
      },
      { property: "og:title", content: "Product Catalog — AARRKKAA International" },
      {
        property: "og:description",
        content:
          "Pumps, seals, elastomers, stainless steel, hoses and precision components — organised into 12 categories.",
      },
    ],
  }),
  loader: async () => {
    return await getCategories();
  },
  component: ProductsPage,
});

function ProductsPage() {
  const categories = Route.useLoaderData();

  return (
    <div className="min-h-screen bg-background text-ink">
      <Navbar />
      <main className="overflow-x-clip pt-28 sm:pt-32">
        <section className="relative">
          <PipeFlow className="opacity-70" />
          <div className="page-wrap relative grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
            <div>
              <h1
                className="font-display font-black leading-[0.98] tracking-[-0.03em] text-ink"
                style={{ fontSize: "clamp(2.5rem, 6vw, 5.5rem)" }}
              >
                <WordReveal text="Every part. One" delay={0.05} /> <Sheen>supplier.</Sheen>
              </h1>
              <p
                className="enter mt-4 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
                style={{ animationDelay: "0.35s" }}
              >
                Pumps, seals, elastomers, stainless steel, hoses, springs and precision components
                sourced for process reliability.
              </p>
              <div
                className="enter relative z-20 mt-7 max-w-xl"
                style={{ animationDelay: "0.45s" }}
              >
                <PartSearch id="products-search" />
              </div>
            </div>
            <PhotoFan items={categories} />
          </div>
        </section>

        <section className="page-wrap mt-10 sm:mt-14">
          <h2 className="sr-only">Product categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:gap-5">
            {categories.map((cat, i) => (
              <Reveal tilt delay={(i % 4) * 0.07} key={cat.slug}>
                <TiltCard className="rounded-3xl">
                  <Link
                    to="/products/$category"
                    params={{ category: cat.slug }}
                    onClick={morphPhoto}
                    className="group flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-surface transition-[border-color,box-shadow] duration-300 hover:border-brass/40 hover:shadow-lift"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          srcSet={photoSet(cat.image)}
                          sizes="(min-width: 1024px) 25vw, 46vw"
                          alt=""
                          loading={i < 4 ? "eager" : "lazy"}
                          decoding="async"
                          className="media-zoom h-full w-full object-cover group-hover:scale-[1.07]"
                        />
                      ) : (
                        <CreativePoster title={cat.name} slug={cat.slug} />
                      )}
                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-ink">
                        {cat._count.products} {cat._count.products === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div className="flex flex-1 items-start gap-3 p-4 sm:p-5">
                      <PartIllustration
                        slug={cat.slug}
                        className="mt-0.5 hidden h-10 w-10 shrink-0 text-ink/70 sm:block"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base font-black leading-tight tracking-tight text-ink sm:text-xl">
                          {cat.name}
                        </h3>
                        <p className="mt-1 hidden text-sm leading-snug text-muted-foreground sm:block">
                          {cat.short}
                        </p>
                      </div>
                      <span className="hidden h-9 w-9 shrink-0 place-items-center rounded-full bg-ink/[0.05] text-ink transition duration-300 group-hover:rotate-45 group-hover:bg-brass group-hover:text-white sm:grid">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                  </Link>
                </TiltCard>
              </Reveal>
            ))}
            {/* Fills the rest of the last row */}
            <Link
              to="/catalog"
              className={`group relative flex min-h-44 flex-col items-center justify-center overflow-hidden rounded-3xl p-6 text-center text-white ${categories.length % 2 ? "" : "col-span-2"} ${["lg:col-span-4", "lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][categories.length % 4]}`}
              style={{ background: "var(--gradient-brand)" }}
            >
              <PipeFlow tone="dark" />
              <span className="relative font-display text-xl font-black leading-tight tracking-tight sm:text-4xl">
                See every product on one page
              </span>
              <span className="relative mt-4 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-sm font-semibold text-ink">
                Full catalog <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
