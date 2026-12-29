// The files of the wordmark, from the curves in letters.json.
//
//   blender -b -P design/wordmark/wordmark.py -- steel.png 2400 72
//   node design/wordmark/wordmark.mjs steel.png
//
// writes the vector file beside this script and the site's pictures into
// public/brand/. Without a render only the vector files are written.
import { readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const LIME = "#cdff00",
  INK = "#101719",
  STEEL = "#d9dde0",
  RED = "#ff251e";
const here = new URL("./", import.meta.url),
  brand = new URL("../../public/brand/", import.meta.url);
const { width, height, red, shapes } = JSON.parse(
  readFileSync(new URL("letters.json", here), "utf8"),
);

const path = (letters) =>
  letters
    .flatMap((letter) => shapes[letter])
    .map((c) => c.map(([to, ...at]) => to + at.join(" ")).join("") + "Z")
    .join("");
const { V, ...rest } = shapes;
const others = Object.keys(rest);

/** `edge` draws a line inside the V: lime alone is too pale for paper. */
const vector = (
  letters,
  edge,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5 -1.5 ${width + 3} ${height + 3}">
  <title>VolumeRail</title>
  <defs>
    <path id="v" d="${path(["V"])}"/>
    <clipPath id="in"><use href="#v"/></clipPath>
    <clipPath id="end"><path d="M0 ${red}H${width}V${height}H0Z"/></clipPath>
  </defs>
  <use href="#v" fill="${LIME}"${edge ? ` stroke="${edge}" stroke-width="9" clip-path="url(#in)"` : ""}/>
  <path fill="${letters}" fill-rule="evenodd" d="${path(others)}"/>
  <path fill="${RED}" clip-path="url(#end)" d="${path(["R"])}"/>
</svg>
`;
writeFileSync(new URL("wordmark.svg", here), vector(STEEL));
writeFileSync(new URL("wordmark-paper.svg", brand), vector(INK, INK));

const steel = process.argv[2];
if (steel)
  // The small one stands in the header, where thin steel needs more light.
  for (const [name, wide, quality, light] of [
    ["wordmark", 624, 88, 1.12],
    ["wordmark-wide", 2400, 84, 1],
  ])
    await sharp(steel)
      .modulate({ brightness: light })
      .resize({ width: wide, kernel: "lanczos3" })
      .webp({ quality, alphaQuality: 92, effort: 6 })
      .toFile(new URL(`${name}.webp`, brand).pathname);
