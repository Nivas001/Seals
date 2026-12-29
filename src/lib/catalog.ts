import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { db } from "./db";
import { attachImages, readHeroImages } from "./catalog-media.server";

const catalogCache = new Map<string, { data: unknown; expiresAt: number }>();
const visible = { isDeleted: false, isHidden: false };
export function clearCatalogCache() {
  catalogCache.clear();
}
async function getCached<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const hit = catalogCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.data as T;
  const data = await fetcher();
  if (data != null) {
    if (catalogCache.size >= 250) catalogCache.delete(catalogCache.keys().next().value!);
    catalogCache.set(key, { data, expiresAt: Date.now() + 300000 });
  }
  return data;
}

function categories() {
  return getCached("categories", async () =>
    attachImages(
      "category",
      await db.category.findMany({
        where: visible,
        omit: { image: true },
        orderBy: { priority: "asc" },
        include: { _count: { select: { products: { where: visible } } } },
      }),
    ),
  );
}
export const getCategories = createServerFn({ method: "GET" }).handler(async () => categories());
export const getHomeCategories = createServerFn({ method: "GET" }).handler(async () =>
  categories(),
);
export const getHeroImages = createServerFn({ method: "GET" }).handler(async () =>
  getCached("heroImages", readHeroImages),
);
export const getIndustries = createServerFn({ method: "GET" }).handler(async () =>
  getCached("industries", async () =>
    attachImages(
      "industry",
      await db.industry.findMany({ omit: { image: true }, orderBy: { priority: "asc" } }),
    ),
  ),
);
export const getContactInfo = createServerFn({ method: "GET" }).handler(async () =>
  getCached("contactInfo", () => db.contactInfo.findUnique({ where: { id: "singleton" } })),
);
const slugSchema = z.object({ slug: z.string().max(180) });

export const getCategoryWithProducts = createServerFn({ method: "GET" })
  .validator(slugSchema.parse)
  .handler(async ({ data }) =>
    getCached("category_" + data.slug, async () => {
      const cat = (await categories()).find((c) => c.slug === data.slug);
      if (!cat) return null;
      const rows = await db.product.findMany({
        where: { categoryId: cat.id, ...visible },
        omit: { image: true },
        include: { specs: true },
        orderBy: { priority: "asc" },
      });
      return { ...cat, products: await attachImages("product", rows) };
    }),
  );

function productPage(slug: string) {
  return getCached("product_" + slug, async () => {
    const [cats, row] = await Promise.all([
      categories(),
      db.product.findUnique({
        where: { slug, ...visible },
        omit: { image: true },
        include: { specs: true, benefits: true, applications: true },
      }),
    ]);
    if (!row) return null;
    const category = cats.find((c) => c.id === row.categoryId);
    if (!category) return null;
    const [[product], siblings] = await Promise.all([
      attachImages("product", [row]),
      db.product.findMany({
        where: { ...visible, categoryId: row.categoryId, slug: { not: slug } },
        select: { slug: true, name: true },
        orderBy: { priority: "asc" },
        take: 4,
      }),
    ]);
    return { product: { ...product, category }, siblings };
  });
}
export const getProductDetails = createServerFn({ method: "GET" })
  .validator(slugSchema.parse)
  .handler(async ({ data }) => (await productPage(data.slug))?.product ?? null);
export const getProductPageData = createServerFn({ method: "GET" })
  .validator(slugSchema.parse)
  .handler(async ({ data }) => productPage(data.slug));
export const getAllCategoriesWithProducts = createServerFn({ method: "GET" }).handler(async () =>
  getCached("catalog", async () => {
    const [cats, rows] = await Promise.all([
      categories(),
      db.product.findMany({
        where: { ...visible, category: visible },
        select: { id: true, name: true, slug: true, priority: true, categoryId: true },
        orderBy: { priority: "asc" },
      }),
    ]);
    const products = await attachImages("product", rows);
    return cats.map((c) => ({ ...c, products: products.filter((p) => p.categoryId === c.id) }));
  }),
);
const finderSlugsSchema = z.object({ slugs: z.array(z.string().max(120)).max(24) });
export const getFinderProducts = createServerFn({ method: "GET" })
  .validator(finderSlugsSchema.parse)
  .handler(async ({ data }) => {
    const [cats, rows] = await Promise.all([
      categories(),
      db.product.findMany({
        where: { ...visible, slug: { in: data.slugs }, category: visible },
        select: {
          id: true,
          categoryId: true,
          name: true,
          slug: true,
          tagline: true,
          specs: { take: 6, select: { label: true, value: true } },
        },
      }),
    ]);
    const products = await attachImages("product", rows);
    return data.slugs.flatMap((slug) => {
      const p = products.find((p) => p.slug === slug),
        c = cats.find((c) => c.id === p?.categoryId);
      return p && c
        ? [
            {
              slug,
              name: p.name,
              tagline: p.tagline,
              image: p.image || c.image || null,
              category: { slug: c.slug, name: c.name },
              specs: p.specs,
            },
          ]
        : [];
    });
  });
