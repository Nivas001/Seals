// Run with node --env-file=.env scripts/export-public-catalog.mjs before a release
// to publish any new public inline JPEGs. Does not change the database.
import { Client } from "pg";
import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const ref = "udleiybgvunrowozosqy";
if (
  process.env.VITE_SUPABASE_URL !== "https://" + ref + ".supabase.co" ||
  new URL(process.env.DATABASE_URL).username !== "postgres." + ref
)
  throw Error("Check Supabase project.");
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
try {
  await c.query("BEGIN READ ONLY");
  const { rows } = await c.query(`
 SELECT image FROM "Category" WHERE NOT "isDeleted" AND NOT "isHidden"
 UNION ALL SELECT p.image FROM "Product" p JOIN "Category" c ON p."categoryId"=c.id
 WHERE NOT (p."isDeleted" OR p."isHidden" OR c."isHidden" OR c."isDeleted")
 UNION ALL SELECT url FROM "HeroCarouselImage"`);
  const hashes = new Set();
  await mkdir("public/catalog-media", { recursive: true });
  let bytes = 0,
    inline = 0;
  for (const { image } of rows) {
    if (!image?.startsWith("data:image/jpeg;base64,")) continue;
    const key = createHash("sha256").update(image).digest("hex");
    const jpeg = Buffer.from(image.split(",")[1], "base64");
    if (jpeg[0] !== 255 || jpeg[1] !== 216) throw Error("Invalid JPEG");
    inline += image.length;
    if (hashes.has(key)) continue;
    await writeFile("public/catalog-media/" + key + ".jpg", jpeg);
    bytes += jpeg.length;
    hashes.add(key);
  }
  await writeFile(
    "src/lib/catalog-assets.json",
    JSON.stringify([...hashes].sort(), null, 2) + "\n",
  );
  console.log({ assets: hashes.size, bytes, inline });
} finally {
  await c.end();
}
