import { Prisma, type HeroCarouselImage } from "@prisma/client";
import { db } from "./db";
import assets from "./catalog-assets.json";
import optimized from "./optimized-images.json";

const bundled = new Set(assets);
// Small WebP copies made by scripts/optimize-images.mjs; anything newer is served as uploaded.
const small = (path: string) => (optimized as Record<string, string>)[path] ?? path;
type Kind = "product" | "category" | "hero" | "industry";
function resolve(kind: Kind, id: string, value: string | null) {
  if (!value?.startsWith("sha256:")) return value && small(value);
  const hash = value.slice(7);
  return bundled.has(hash)
    ? small("/catalog-media/" + hash + ".jpg")
    : "/media/" + kind + "/" + encodeURIComponent(id) + "?v=" + hash;
}
export function isImageReference(url?: string) {
  return ["/media/", "/catalog-media/", "/opt/"].some((p) => url?.startsWith(p));
}

// Only send a digest for inline images. Newly uploaded files stay available via the
// cacheable /media handler until the next static asset export.
export async function attachImages<T extends { id: string }>(
  kind: Exclude<Kind, "hero">,
  rows: T[],
) {
  if (!rows.length) return [] as (T & { image: string })[];
  const table = {
    product: Prisma.sql`"Product"`,
    category: Prisma.sql`"Category"`,
    industry: Prisma.sql`"Industry"`,
  }[kind];
  const refs = await db.$queryRaw<{ id: string; ref: string | null }[]>`
 SELECT id,CASE WHEN image LIKE 'data:%' THEN 'sha256:' || encode(sha256(convert_to(image,'UTF8')),'hex') ELSE image END AS ref
 FROM ${table} WHERE id IN (${Prisma.join(rows.map((row) => row.id))})`;
  const links = new Map(refs.map((r) => [r.id, resolve(kind, r.id, r.ref)]));
  return rows.map((row) => ({ ...row, image: links.get(row.id) ?? "" }));
}
export async function readHeroImages() {
  const rows = await db.$queryRaw<HeroCarouselImage[]>`
 SELECT id,"order","createdAt",CASE WHEN url LIKE 'data:%' THEN 'sha256:' || encode(sha256(convert_to(url,'UTF8')),'hex') ELSE url END AS url
 FROM "HeroCarouselImage" ORDER BY "order"`;
  return rows.map((h) => ({ ...h, url: resolve("hero", h.id, h.url) ?? "" }));
}
