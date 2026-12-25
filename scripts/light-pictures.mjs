// Writes an AVIF beside every WebP in public/stills, about a fifth of its
// weight and alike to the eye. Run it after adding or changing a picture: only
// new and changed ones are written.
import { existsSync, readdirSync, statSync } from "node:fs";
import sharp from "sharp";

const folder = new URL("../public/stills/", import.meta.url);
let before = 0,
  after = 0;
for (const name of readdirSync(folder).filter((n) => n.endsWith(".webp"))) {
  const from = new URL(name, folder),
    to = new URL(name.replace(".webp", ".avif"), folder);
  if (!existsSync(to) || statSync(to).mtimeMs < statSync(from).mtimeMs)
    await sharp(from.pathname)
      .avif({ quality: 58, effort: 6, chromaSubsampling: "4:4:4" })
      .toFile(to.pathname);
  before += statSync(from).size;
  after += statSync(to).size;
}
console.log(
  `WebP ${Math.round(before / 1024)} KB, AVIF ${Math.round(after / 1024)} KB`,
);
