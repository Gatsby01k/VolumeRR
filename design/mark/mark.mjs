// The VolumeRail mark: the rail comes in from the left, draws a V, comes up
// again and ends in one red payment.
//
//   node design/mark/mark.mjs
//
// writes the vector files beside this script and the site's icons into app/.
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const LIME = "#cdff00",
  INK = "#0d1213",
  GRAPHITE = "#141b1e",
  RED = "#ff251e";

/** The mark on its tile, and the same drawing for the 16 pixels of a tab,
 *  where a thicker line on whole pixels keeps the red payment visible. */
const FULL = {
  size: 1024,
  line: { y: 393, thick: 158, start: 102, before: 130 },
  letter: { half: 188, slope: 0.59 },
  payment: { width: 118, seam: 28 },
  round: { shoulder: 60, inner: 14, tip: 44, end: 11 },
};
const SMALL = {
  size: 16,
  line: { y: 5.5, thick: 3, start: 0.6, before: 1.6 },
  letter: { half: 3.2, slope: 0.6 },
  payment: { width: 2.2, seam: 0.8 },
  round: { shoulder: 0.9, inner: 0.12, tip: 0.75, end: 0.1 },
};

/**
 * Corner points of the two parts, each [x, y, radius]. `before` is the piece of
 * line in front of the V, `half` the distance from the middle of the V to its
 * shoulders, `slope` how far an arm moves sideways for one step down. Every cut
 * runs along the right arm.
 */
function parts({ line, letter, payment, round }) {
  const half = line.thick / 2,
    top = line.y - half,
    low = line.y + half,
    slant = letter.slope * line.thick,
    lean = letter.slope * half,
    arm = half * Math.hypot(1, letter.slope),
    left = line.start + line.before - lean + arm,
    middle = left + letter.half,
    right = middle + letter.half,
    depth = (d) => line.y + (letter.half + d) / letter.slope,
    edge = right + lean + arm,
    from = edge + payment.seam,
    to = from + payment.width;
  return {
    v: [
      [line.start + slant, top, round.end],
      [left - lean + arm, top, round.shoulder],
      [middle, depth(-arm), round.inner],
      [right + lean - arm, top, round.shoulder],
      [edge, top, round.end],
      [middle, depth(arm), round.tip],
      [line.start + line.before, low, round.inner],
      [line.start, low, round.end],
    ],
    pay: [
      [from, top, round.end],
      [to, top, round.end],
      [to - slant, low, round.end],
      [from - slant, low, round.end],
    ],
  };
}

const num = (value) => `${+value.toFixed(2)}`;

/** Where the arc of every corner begins and ends, and which way it turns. */
const corners = (points) =>
  points.map(([x, y, r], i) => {
    const towards = ([px, py]) => {
      const d = Math.hypot(px - x, py - y);
      return [(px - x) / d, (py - y) / d];
    };
    const [ax, ay] = towards(points.at(i - 1)),
      [bx, by] = towards(points[(i + 1) % points.length]),
      half = Math.acos(ax * bx + ay * by) / 2,
      far = r / Math.tan(half);
    return {
      from: [x + ax * far, y + ay * far],
      to: [x + bx * far, y + by * far],
      sweep: ax * by - ay * bx > 0 ? 0 : 1,
      weight: Math.sin(half),
      at: [x, y],
      r,
    };
  });

/** A polygon as an SVG path, its corners rounded by true arcs. */
const path = (points) =>
  `M${corners(points)
    .map(({ from, to, sweep, r }) => {
      const [a, b] = [from, to].map((p) => p.map(num).join(" "));
      return `L${a}A${num(r)} ${num(r)} 0 0 ${sweep} ${b}`;
    })
    .join("")
    .slice(1)}Z`;

/** The smallest box around some shapes, arcs included. */
function box(shapes) {
  const xs = [],
    ys = [];
  for (const { from, to, at, weight } of shapes.flatMap(corners))
    for (let t = 0; t <= 1; t += 1 / 32) {
      const a = (1 - t) ** 2,
        b = 2 * t * (1 - t) * weight,
        c = t ** 2,
        on = (k) => (a * from[k] + b * at[k] + c * to[k]) / (a + b + c);
      xs.push(on(0));
      ys.push(on(1));
    }
  const left = Math.floor(Math.min(...xs)),
    top = Math.floor(Math.min(...ys));
  return [
    left,
    top,
    Math.ceil(Math.max(...xs)) - left,
    Math.ceil(Math.max(...ys)) - top,
  ].join(" ");
}

const fill = (shape, colour) => `<path d="${path(shape)}" fill="${colour}"/>`;
const body = ({ v, pay }, colour) => fill(v, colour) + fill(pay, RED);
const svg = (view, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" role="img" aria-label="VolumeRail">${content}</svg>\n`;

function onTile(drawing, ground, colour, round = 0) {
  const { size } = drawing,
    corner = round ? ` rx="${round}"` : "";
  return svg(
    `0 0 ${size} ${size}`,
    `<rect width="${size}" height="${size}"${corner} fill="${ground}"/>${body(parts(drawing), colour)}`,
  );
}

function alone(colour) {
  const shapes = parts(FULL);
  return svg(box(Object.values(shapes)), body(shapes, colour));
}

/** Several PNG pictures in one .ico file. */
function ico(pictures) {
  const head = Buffer.alloc(6 + 16 * pictures.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pictures.length, 4);
  let offset = head.length;
  pictures.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...pictures.map(({ data }) => data)]);
}

const here = (name) => new URL(name, import.meta.url),
  app = (name) => new URL(`../../app/${name}`, import.meta.url);

writeFileSync(here("mark-lime-tile.svg"), onTile(FULL, LIME, INK));
writeFileSync(here("mark-dark-tile.svg"), onTile(FULL, GRAPHITE, LIME));
writeFileSync(here("mark-for-light.svg"), alone(INK));
writeFileSync(here("mark-for-dark.svg"), alone(LIME));

// Tabs, bookmarks and search results: the small drawing, sharp at any size.
const tab = onTile(SMALL, LIME, INK, 3);
const picture = (size) =>
  sharp(Buffer.from(tab), { density: (72 * size) / SMALL.size })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
writeFileSync(app("icon.svg"), tab);
writeFileSync(app("icon.png"), await picture(96));
writeFileSync(
  app("favicon.ico"),
  ico(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({ size, data: await picture(size) })),
    ),
  ),
);

// The home screen of a phone: the full mark as an object. Phones round the
// corners themselves, so the picture is a plain square.
await sharp(here("tile.webp").pathname)
  .resize(180, 180, { kernel: "lanczos3" })
  .sharpen({ sigma: 0.5, m1: 0.4, m2: 0.8 })
  .png({ compressionLevel: 9 })
  .toFile(app("apple-icon.png").pathname);
