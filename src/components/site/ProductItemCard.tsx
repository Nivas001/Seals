import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { photoSet } from "@/lib/media";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, CheckCircle2, Eye, X } from "lucide-react";
import { TiltCard } from "@/components/motion/TiltCard";
import { AddToQuote } from "@/components/site/QuoteList";
import { CreativePoster } from "@/components/ui/CreativePoster";
import { getProductPageData } from "@/lib/catalog";
import { morphPhoto } from "@/lib/motion";

type Spec = { label: string; value: string };
type Category = { slug: string; name: string; image?: string | null };
type Product = {
  slug: string;
  name: string;
  image?: string | null;
  description?: string | null;
  specs?: Spec[];
};

const REPEATS_NAME = ["Type", "Product", "Configuration", "Component", "Product Type"];
const SPRING = { type: "spring", stiffness: 320, damping: 34 } as const;

/** Product tile. The card opens the product page with its photo morphing into the header;
    the eye button opens a quick look, where the same photo grows into a dialog. */
export function ProductItemCard({
  category,
  product,
  variant = "default",
}: {
  category: Category;
  product: Product;
  variant?: "default" | "compact";
}) {
  const [look, setLook] = useState(false);
  const image = product.image || category.image;
  const layoutId = `look-${product.slug}`;
  const specs =
    variant === "default"
      ? (product.specs ?? [])
          .filter(
            (s) =>
              !REPEATS_NAME.includes(s.label) &&
              String(s.value).toLowerCase() !== product.name.toLowerCase(),
          )
          .slice(0, 2)
      : [];

  return (
    <TiltCard className="rounded-3xl" max={5}>
      <article
        data-morph-card
        className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-hairline bg-surface transition-[border-color,box-shadow] duration-300 hover:border-brass/40 hover:shadow-lift"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {image ? (
            <motion.img
              layoutId={layoutId}
              transition={SPRING}
              src={image}
              srcSet={photoSet(image)}
              sizes="(min-width: 1024px) 25vw, 46vw"
              alt={product.image ? "" : `${category.name}, representative photo`}
              width={640}
              height={480}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          ) : (
            <CreativePoster title={product.name} slug={category.slug} />
          )}
          <button
            type="button"
            onClick={() => setLook(true)}
            aria-label={`Quick look at ${product.name}`}
            className="press absolute right-3 top-3 z-20 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-ink shadow-soft backdrop-blur hover:bg-brass hover:text-white"
          >
            <Eye className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <Link
            to="/products/$category/$item"
            params={{ category: category.slug, item: product.slug }}
            preload="intent"
            onClick={morphPhoto}
            className="flex items-start justify-between gap-3 after:absolute after:inset-0 after:z-10"
          >
            <h3 className="font-display text-base font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-brass sm:text-lg">
              {product.name}
            </h3>
            <ArrowRight
              aria-hidden
              className="mt-1 hidden h-4 w-4 shrink-0 text-brass transition-transform duration-300 group-hover:translate-x-1 sm:block"
            />
          </Link>
          {variant === "default" && product.description && (
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          )}
          {specs.length > 0 && (
            <dl className="mt-3 hidden gap-2 text-sm sm:grid sm:grid-cols-2">
              {specs.map((s) => (
                <div key={s.label} className="min-w-0 rounded-xl bg-background px-3 py-2">
                  <dt className="truncate text-xs text-muted-foreground">{s.label}</dt>
                  <dd className="truncate font-semibold text-ink" title={s.value}>
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          <div className="relative z-20 mt-auto pt-4">
            <AddToQuote
              item={{
                slug: product.slug,
                name: product.name,
                category: category.name,
                categorySlug: category.slug,
                image,
              }}
            />
          </div>
        </div>
      </article>
      <QuickLook
        open={look}
        onOpenChange={setLook}
        category={category}
        product={product}
        image={image}
        layoutId={layoutId}
      />
    </TiltCard>
  );
}

function QuickLook({
  open,
  onOpenChange,
  category,
  product,
  image,
  layoutId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  category: Category;
  product: Product;
  image?: string | null;
  layoutId: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["product-look", product.slug],
    queryFn: () => getProductPageData({ data: { slug: product.slug } }),
    enabled: open,
  });
  const full = data?.product;
  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.35, delay },
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed inset-0 z-[70] bg-ink/55 backdrop-blur-sm"
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[71] m-auto grid h-fit max-h-[92dvh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-[2rem] bg-surface text-ink shadow-lift outline-none md:grid-cols-2"
              >
                <div className="aspect-[4/3] overflow-hidden bg-muted md:aspect-auto md:min-h-[28rem]">
                  {image ? (
                    <motion.img
                      layoutId={layoutId}
                      transition={SPRING}
                      src={image}
                      srcSet={photoSet(image)}
                      sizes="(min-width: 1024px) 46vw, 92vw"
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <CreativePoster title={product.name} slug={category.slug} />
                  )}
                </div>
                <div className="flex flex-col p-6 sm:p-8">
                  <motion.p {...fade(0.08)} className="pr-12 text-sm font-semibold text-brass">
                    {category.name}
                  </motion.p>
                  <Dialog.Title asChild>
                    <motion.h2
                      {...fade(0.12)}
                      className="mt-1 font-display text-3xl font-black tracking-tight"
                    >
                      {product.name}
                    </motion.h2>
                  </Dialog.Title>
                  <motion.p {...fade(0.16)} className="mt-3 leading-relaxed text-muted-foreground">
                    {full?.tagline ||
                      full?.description ||
                      product.description ||
                      (isLoading
                        ? "Loading details…"
                        : "Send us your size and duty and we'll quote the exact grade.")}
                  </motion.p>
                  {!!full?.specs?.length && (
                    <motion.dl {...fade(0.05)} className="mt-5 divide-y divide-hairline text-sm">
                      {full.specs.slice(0, 4).map((s) => (
                        <div key={s.label} className="grid grid-cols-[8rem_1fr] gap-3 py-2.5">
                          <dt className="text-muted-foreground">{s.label}</dt>
                          <dd className="font-semibold">{s.value}</dd>
                        </div>
                      ))}
                    </motion.dl>
                  )}
                  {!!full?.benefits?.length && (
                    <motion.p {...fade(0.1)} className="mt-4 flex gap-2 text-sm leading-snug">
                      <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-emerald-600" />{" "}
                      {full.benefits[0].text}
                    </motion.p>
                  )}
                  <motion.div {...fade(0.2)} className="mt-auto flex flex-wrap gap-2 pt-7">
                    <Link
                      to="/products/$category/$item"
                      params={{ category: category.slug, item: product.slug }}
                      className="press inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-sm font-semibold text-background hover:bg-ink/85"
                    >
                      Full details <ArrowRight className="h-4 w-4" />
                    </Link>
                    <AddToQuote
                      size="lg"
                      item={{
                        slug: product.slug,
                        name: product.name,
                        category: category.name,
                        categorySlug: category.slug,
                        image,
                      }}
                    />
                  </motion.div>
                </div>
                <Dialog.Close
                  aria-label="Close quick look"
                  className="press absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-surface/90 text-ink shadow-soft backdrop-blur hover:bg-muted"
                >
                  <X className="h-5 w-5" />
                </Dialog.Close>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export const PRODUCT_GRID =
  "grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4 xl:gap-5";
