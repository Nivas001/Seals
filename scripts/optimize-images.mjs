// Run with node scripts/optimize-images.mjs after adding photos to public/images or after
// export-public-catalog.mjs. Needs ImageMagick. Originals are never changed: each photo gets a
// 1200px and a 480px WebP in public/opt, and the site serves those in its place.
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { promisify } from "node:util";

const run = promisify(execFile);
const OUT = "public/opt";
const jobs = [];
for (const dir of ["images", "catalog-media"])
  for (const file of await readdir("public/" + dir))
    if (/\.(jpe?g|png)$/i.test(file) && !/logo/i.test(file)) jobs.push(`/${dir}/${file}`);

await mkdir(OUT, { recursive: true });
const manifest = {};
const keep = new Set();
let before = 0,
  after = 0;
async function work() {
  for (let src; (src = jobs.pop());) {
    const bytes = await readFile("public" + src);
    // The content hash in the name lets browsers keep the file for a year.
    const name = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
    for (const [suffix, size, quality] of [
      ["", 1200, 80],
      ["-480", 480, 76],
    ]) {
      const file = `${name}${suffix}.webp`;
      if (!keep.has(file)) {
        keep.add(file);
        await run("magick", [
          "public" + src,
          "-auto-orient",
          "-resize",
          `${size}x${size}>`,
          "-strip",
          "-define",
          "webp:method=6",
          "-quality",
          String(quality),
          `${OUT}/${file}`,
        ]);
      }
    }
    before += bytes.length;
    after += (await readFile(`${OUT}/${name}.webp`)).length;
    manifest[src] = `/opt/${name}.webp`;
  }
}
await Promise.all(
  Array.from({ length: Math.max(2, Math.floor(availableParallelism() / 2)) }, work),
);
for (const file of await readdir(OUT)) if (!keep.has(file)) await rm(`${OUT}/${file}`);
await writeFile(
  "src/lib/optimized-images.json",
  JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + "\n",
);
console.log({
  photos: Object.keys(manifest).length,
  beforeMB: +(before / 1e6).toFixed(1),
  afterMB: +(after / 1e6).toFixed(1),
});
