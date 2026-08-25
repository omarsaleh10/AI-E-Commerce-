/**
 * Converts the generated product art in public/ to WebP.
 *
 * The source PNGs land around 2 MB each, which bloats the repo and makes the
 * dev-time image optimiser slow. Run this after adding new artwork:
 *   node scripts/optimize-images.mjs
 */
import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

const TARGETS = [
  { dir: "public/products", width: 1200 },
  { dir: "public", width: 2400, only: ["hero-ridgeline.png"] },
];

let savedBytes = 0;

for (const target of TARGETS) {
  const entries = await readdir(target.dir);

  for (const entry of entries) {
    if (!entry.endsWith(".png")) continue;
    if (target.only && !target.only.includes(entry)) continue;

    const source = path.join(target.dir, entry);
    const output = source.replace(/\.png$/, ".webp");

    const before = (await stat(source)).size;

    await sharp(source)
      .resize({ width: target.width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(output);

    const after = (await stat(output)).size;
    savedBytes += before - after;

    await unlink(source);

    console.log(
      `${entry} -> ${path.basename(output)}  ${Math.round(before / 1024)}KB -> ${Math.round(after / 1024)}KB`,
    );
  }
}

console.log(`\nSaved ${(savedBytes / 1024 / 1024).toFixed(1)} MB.`);
