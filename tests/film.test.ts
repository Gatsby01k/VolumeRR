import test from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  openSync,
  readFileSync,
  readSync,
  statSync,
} from "node:fs";
import {
  clock,
  FILM_FILE,
  FILM_SECONDS,
  filmFiles,
  spoken,
  type Seat,
} from "../lib/film";

const seat = (part: Partial<Seat> = {}): Seat => ({
  width: 1440,
  height: 900,
  ratio: 2,
  light: false,
  ...part,
});

/** The order of the parts of an MP4 file and the length written in it. */
function readFilm(path: string) {
  const file = openSync(path, "r"),
    size = statSync(path).size,
    order: string[] = [];
  let seconds = 0;
  const bytes = (at: number, length: number) => {
    const part = Buffer.alloc(length);
    readSync(file, part, 0, length, at);
    return part;
  };
  for (let at = 0; at < size; ) {
    const head = bytes(at, 16);
    let length = head.readUInt32BE(0);
    const name = head.toString("latin1", 4, 8);
    if (length === 1) length = Number(head.readBigUInt64BE(8));
    order.push(name);
    if (name === "moov") {
      const moov = bytes(at, length),
        mvhd = moov.indexOf("mvhd") + 4,
        long = moov[mvhd] === 1;
      seconds = long
        ? Number(moov.readBigUInt64BE(mvhd + 24)) / moov.readUInt32BE(mvhd + 20)
        : moov.readUInt32BE(mvhd + 16) / moov.readUInt32BE(mvhd + 12);
    }
    at += length;
  }
  return { size, seconds, order };
}

test("A window gets the film that suits it, and always one more to fall back on", () => {
  const large = "/film/volumerail-1080.mp4",
    tall = "/film/volumerail-tall.mp4";
  assert.deepEqual(filmFiles(seat()), [large, FILM_FILE]);
  assert.deepEqual(filmFiles(seat({ width: 1280, height: 720, ratio: 1 })), [
    FILM_FILE,
  ]);
  assert.deepEqual(filmFiles(seat({ light: true })), [FILM_FILE]);
  assert.deepEqual(filmFiles(seat({ width: 390, height: 844, ratio: 3 })), [
    tall,
    FILM_FILE,
  ]);
  assert.deepEqual(
    filmFiles(seat({ width: 390, height: 844, ratio: 3, light: true })),
    [tall],
  );
  assert.deepEqual(filmFiles(seat({ width: 844, height: 390, ratio: 3 })), [
    large,
    FILM_FILE,
  ]);
});

test("Time is written for the eye and spoken for the ear", () => {
  assert.deepEqual([0, 9.9, 65.2, 600].map(clock), [
    "0:00",
    "0:09",
    "1:05",
    "10:00",
  ]);
  assert.equal(clock(NaN), "0:00");
  assert.deepEqual([0, 1, 48, 65, 120].map(spoken), [
    "0 seconds",
    "1 second",
    "48 seconds",
    "1 minute 5 seconds",
    "2 minutes",
  ]);
});

test("Every film file is there, starts before it is complete and stays light", () => {
  const most: Record<string, number> = {
    "volumerail-1080.mp4": 26,
    "volumerail-720.mp4": 12,
    "volumerail-tall.mp4": 15,
    "rise.mp4": 2,
    "rise-tall.mp4": 1.2,
  };
  for (const [name, limit] of Object.entries(most)) {
    const { size, seconds, order } = readFilm(`public/film/${name}`);
    assert.ok(size < limit * 1e6, `${name} is ${(size / 1e6).toFixed(1)} MB`);
    // The contents come first, or a browser has to fetch the whole file.
    assert.ok(
      order.indexOf("moov") < order.indexOf("mdat"),
      `${name}: ${order.join(" ")}`,
    );
    const length = name.startsWith("rise") ? 4.9 : FILM_SECONDS;
    assert.ok(Math.abs(seconds - length) < 0.6, `${name} lasts ${seconds} s`);
  }
  for (const file of filmFiles(seat()).concat(
    filmFiles(seat({ width: 390, height: 844 })),
  ))
    assert.ok(existsSync(`public${file}`), file);
});

test("The described sounds follow one another and end with the film", () => {
  const text = readFileSync("public/film/captions.vtt", "utf8");
  assert.match(text, /^WEBVTT\n/);
  const time = (value: string) =>
    value.split(":").reduce((sum, part) => sum * 60 + Number(part), 0);
  let last = 0;
  const cues = [
    ...text.matchAll(/([\d:.]+) --> ([\d:.]+)[^\n]*\n([^\n]+)/g),
  ].map((cue) => ({
    from: time(cue[1]),
    to: time(cue[2]),
    says: cue[3],
  }));
  assert.ok(cues.length > 10);
  for (const { from, to, says } of cues) {
    assert.ok(from >= last && to - from >= 0.7, `${from} → ${to}: ${says}`);
    last = to;
  }
  assert.ok(last <= FILM_SECONDS);
});
