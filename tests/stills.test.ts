import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import sharp from "sharp";
import { stillAir } from "../lib/stills";

/** The first row, from the top, in which something solid is drawn. */
async function firstSolidRow(file: string) {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let y = 0; y < info.height; y++) {
    let solid = 0;
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 200) solid++;
    if (solid > 3) return y / info.height;
  }
  return 1;
}

test("the empty top of every wide picture is written down", async () => {
  const files = readdirSync("public/stills")
    .filter((name) => name.endsWith("-wide-s.webp"))
    .map((name) => name.replace("-wide-s.webp", ""));
  assert.deepEqual(files.sort(), Object.keys(stillAir).sort());
  for (const [name, air] of Object.entries(stillAir)) {
    const measured = await firstSolidRow(`public/stills/${name}-wide-s.webp`);
    assert.ok(
      Math.abs(measured - air) < 0.012,
      `${name}: lib/stills.ts says ${air}, the picture starts at ${measured.toFixed(3)}`,
    );
  }
});

test("nothing leaves a wide picture by its upper edge", () => {
  // The top 8 % fade out, so an object there would look cut off.
  for (const [name, air] of Object.entries(stillAir))
    assert.ok(air >= 0.09, `${name} starts at ${air}`);
});
