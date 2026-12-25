// Cuts the two variable brand fonts down to Latin for the first load.
// Every weight, outline, kerning pair and glyph number stays as drawn; the
// complete files stay next to the cuts and load only for other characters.
//
//   node scripts/subset-fonts.mjs
//
// No dependencies: WOFF2 in, WOFF2 out. Both fonts are under the SIL Open Font
// License 1.1 without a reserved name, which permits this.
import { readFileSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";

const LATIN = [
  [0x20, 0x7e],
  [0xa0, 0xff],
  [0x131, 0x131],
  [0x152, 0x153],
  [0x2bb, 0x2bc],
  [0x2c6, 0x2c6],
  [0x2da, 0x2da],
  [0x2dc, 0x2dc],
  [0x2000, 0x206f],
  [0x2074, 0x2074],
  [0x20ac, 0x20ac],
  [0x20b5, 0x20b5],
  [0x2122, 0x2122],
  [0x2190, 0x2193],
  [0x2212, 0x2212],
  [0x2215, 0x2215],
];
// Features a page gets by default, plus figures and capitals for later use.
const FEATURES = "ccmp locl rlig liga clig calt case tnum pnum".split(" ");
const TAGS =
  "cmap head hhea hmtx maxp name OS/2 post cvt fpgm glyf loca prep CFF VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill"
    .split(" ")
    .map((tag) => tag.padEnd(4));
const EMPTY = Buffer.alloc(0);

/* Reading and writing big-endian bytes */
class Reader {
  constructor(data, at = 0) {
    this.data = data;
    this.at = at;
  }
  u8() {
    return this.data[this.at++];
  }
  u16() {
    return this.data.readUInt16BE((this.at += 2) - 2);
  }
  i16() {
    return this.data.readInt16BE((this.at += 2) - 2);
  }
  u32() {
    return this.data.readUInt32BE((this.at += 4) - 4);
  }
  // WOFF2's two packed integers
  u128() {
    for (let value = 0; ; ) {
      const byte = this.u8();
      value = value * 128 + (byte & 127);
      if (!(byte & 128)) return value;
    }
  }
  u255() {
    const code = this.u8();
    if (code === 253) return this.u16();
    if (code === 255) return this.u8() + 253;
    if (code === 254) return this.u8() + 506;
    return code;
  }
  take(length) {
    return this.data.subarray(this.at, (this.at += length));
  }
  list(count, read = () => this.u16()) {
    return Array.from({ length: count }, read);
  }
}
const u16 = (...values) => {
  const out = Buffer.alloc(values.length * 2);
  values.forEach((value, i) => {
    if (value < -0x8000 || value > 0xffff) throw new Error("16-bit overflow");
    out.writeUInt16BE(value & 0xffff, i * 2);
  });
  return out;
};
const u32 = (...values) => {
  const out = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => out.writeUInt32BE(value, i * 4));
  return out;
};
const u128 = (value) => {
  const bytes = [value & 127];
  while ((value = Math.floor(value / 128))) bytes.unshift((value & 127) | 128);
  return Buffer.from(bytes);
};

/* The container */
function open(file) {
  const data = readFileSync(file);
  const reader = new Reader(data, 12);
  const count = reader.u16();
  reader.at = 20;
  const packed = reader.u32();
  reader.at = 48;
  const tables = reader.list(count, () => {
    const flags = reader.u8();
    const tag =
      (flags & 63) === 63
        ? reader.take(4).toString("latin1")
        : TAGS[flags & 63];
    const version = flags >> 6;
    const length = reader.u128();
    const transformed = /glyf|loca/.test(tag) ? version !== 3 : version !== 0;
    return {
      tag,
      flags,
      length,
      transformed,
      stored: transformed ? reader.u128() : length,
    };
  });
  const body = new Reader(zlib.brotliDecompressSync(reader.take(packed)));
  for (const table of tables) table.data = body.take(table.stored);
  return { flavor: data.readUInt32BE(4), tables };
}
function save(file, { flavor, tables }) {
  const body = Buffer.concat(tables.map((table) => table.data));
  const packed = zlib.brotliCompressSync(body, {
    params: {
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: body.length,
    },
  });
  const directory = Buffer.concat(
    tables.flatMap((table) => [
      Buffer.from([table.flags]),
      (table.flags & 63) === 63 ? Buffer.from(table.tag, "latin1") : EMPTY,
      u128(table.length),
      table.transformed ? u128(table.data.length) : EMPTY,
    ]),
  );
  const pad = Buffer.alloc(
    (4 - ((48 + directory.length + packed.length) % 4)) % 4,
  );
  const length = 48 + directory.length + packed.length + pad.length;
  const unpacked = tables.reduce(
    (sum, table) => sum + ((table.length + 3) & ~3),
    12 + tables.length * 16,
  );
  const header = Buffer.concat([
    Buffer.from("wOF2", "latin1"),
    u32(flavor, length),
    u16(tables.length, 0),
    u32(unpacked, packed.length),
    u16(1, 0),
    u32(0, 0, 0, 0, 0),
  ]);
  const out = Buffer.concat([header, directory, packed, pad]);
  writeFileSync(file, out);
  return out.length;
}

/* Outlines: WOFF2 keeps each kind of data in a stream of its own */
function splitOutlines(data) {
  const head = new Reader(data, 2);
  const options = head.u16();
  const count = head.u16();
  const indexFormat = head.u16();
  let at = 36;
  const [contours, points, flags, triplets, parts, boxes, code] = head
    .list(7, () => head.u32())
    .map((size) => new Reader(data.subarray(at, (at += size))));
  const overlaps = options & 1 ? data.subarray(at) : null;
  const bitmap = boxes.take(((count + 31) >> 5) << 2);
  const cut = (reader, read) => {
    const start = reader.at;
    read();
    return reader.data.subarray(start, reader.at);
  };
  const glyphs = Array.from({ length: count }, (_, id) => {
    const glyph = {
      contours: contours.i16(),
      points: EMPTY,
      flags: EMPTY,
      triplets: EMPTY,
      parts: EMPTY,
      code: EMPTY,
      uses: [],
      box: null,
      overlaps: Boolean(overlaps && overlaps[id >> 3] & (0x80 >> (id & 7))),
      size: 0,
    };
    let instructions = glyph.contours > 0;
    if (glyph.contours > 0) {
      let total = 0;
      glyph.points = cut(points, () => {
        for (let i = 0; i < glyph.contours; i++) total += points.u255();
      });
      glyph.flags = flags.take(total);
    }
    if (glyph.contours < 0)
      glyph.parts = cut(parts, () => {
        for (let more = true; more; ) {
          const flag = parts.u16();
          glyph.uses.push(parts.u16());
          parts.at += flag & 1 ? 4 : 2;
          parts.at += flag & 8 ? 2 : flag & 0x40 ? 4 : flag & 0x80 ? 8 : 0;
          instructions ||= Boolean(flag & 0x100);
          more = Boolean(flag & 0x20);
        }
      });
    glyph.triplets = cut(triplets, () => {
      for (const flag of glyph.flags) {
        const kind = flag & 127;
        triplets.at += kind < 84 ? 1 : kind < 120 ? 2 : kind < 124 ? 3 : 4;
      }
      if (instructions) glyph.code = code.take(triplets.u255());
    });
    if (bitmap[id >> 3] & (0x80 >> (id & 7))) glyph.box = boxes.take(8);
    // An upper bound for the unpacked record, for the size hint only.
    if (glyph.contours)
      glyph.size =
        10 +
        glyph.parts.length +
        Math.max(0, glyph.contours) * 2 +
        2 +
        glyph.code.length +
        glyph.flags.length * 5;
    return glyph;
  });
  return { options, count, indexFormat, glyphs };
}
function joinOutlines({ options, count, indexFormat, glyphs }, keep) {
  const kept = glyphs.map((glyph, id) => (keep.has(id) ? glyph : null));
  const bitmap = Buffer.alloc(((count + 31) >> 5) << 2);
  const overlaps = Buffer.alloc((count + 7) >> 3);
  kept.forEach((glyph, id) => {
    if (glyph?.box) bitmap[id >> 3] |= 0x80 >> (id & 7);
    if (glyph?.overlaps) overlaps[id >> 3] |= 0x80 >> (id & 7);
  });
  const all = (name) =>
    Buffer.concat(kept.map((glyph) => glyph?.[name] || EMPTY));
  const streams = [
    u16(...kept.map((glyph) => glyph?.contours || 0)),
    all("points"),
    all("flags"),
    all("triplets"),
    all("parts"),
    Buffer.concat([bitmap, all("box")]),
    all("code"),
  ];
  return {
    data: Buffer.concat([
      u16(0, options, count, indexFormat),
      u32(...streams.map((stream) => stream.length)),
      ...streams,
      options & 1 ? overlaps : EMPTY,
    ]),
    length: kept.reduce(
      (sum, glyph) => sum + (((glyph?.size || 0) + 3) & ~3),
      0,
    ),
  };
}
function cutVariations(data, keep) {
  const head = new Reader(data, 4);
  const axes = head.u16();
  const shared = head.u16();
  const sharedAt = head.u32();
  const count = head.u16();
  const long = head.u16() & 1;
  const start = head.u32();
  const offsets = head.list(count + 1, () =>
    long ? head.u32() : head.u16() * 2,
  );
  const pieces = [];
  const at = [0];
  for (let id = 0; id < count; id++) {
    let piece = keep.has(id)
      ? data.subarray(start + offsets[id], start + offsets[id + 1])
      : EMPTY;
    if (piece.length & 1) piece = Buffer.concat([piece, Buffer.alloc(1)]);
    pieces.push(piece);
    at.push(at[id] + piece.length);
  }
  const short = at[count] < 0x20000;
  const table = short ? u16(...at.map((value) => value / 2)) : u32(...at);
  const tuples = data.subarray(sharedAt, sharedAt + shared * axes * 2);
  return Buffer.concat([
    data.subarray(0, 8),
    u32(20 + table.length),
    u16(count, short ? 0 : 1),
    u32(20 + table.length + tuples.length),
    table,
    tuples,
    ...pieces,
  ]);
}

/* Characters */
function readCharacters(data) {
  const head = new Reader(data, 2);
  const map = new Map();
  for (const at of head.list(head.u16(), () => (head.u32(), head.u32()))) {
    const table = new Reader(data, at);
    const format = table.u16();
    if (format === 12) {
      table.at += 10;
      table.list(table.u32(), () => {
        const [from, to, glyph] = table.list(3, () => table.u32());
        for (let c = from; c <= to; c++) map.set(c, glyph + c - from);
      });
    } else if (format === 4) {
      table.at += 4;
      const n = table.u16() / 2;
      table.at += 6;
      const ends = table.list(n);
      table.at += 2;
      const starts = table.list(n);
      const deltas = table.list(n);
      const rangesAt = table.at;
      const ranges = table.list(n);
      for (let i = 0; i < n; i++)
        for (let c = starts[i]; c <= ends[i] && c < 0xffff; c++) {
          const from = rangesAt + i * 2 + ranges[i] + (c - starts[i]) * 2;
          const id = ranges[i] ? data.readUInt16BE(from) : c;
          if (ranges[i] && !id) continue;
          const glyph = (id + deltas[i]) & 0xffff;
          if (glyph) map.set(c, glyph);
        }
    }
  }
  return map;
}
function writeCharacters(map) {
  const runs = [];
  for (const [code, glyph] of [...map].sort((a, b) => a[0] - b[0])) {
    const last = runs.at(-1);
    if (last && code === last.to + 1 && glyph - code === last.delta)
      last.to = code;
    else runs.push({ from: code, to: code, delta: glyph - code });
  }
  runs.push({ from: 0xffff, to: 0xffff, delta: 1 });
  const n = runs.length;
  const power = Math.floor(Math.log2(n));
  const search = 2 ** (power + 1);
  const table = Buffer.concat([
    u16(4, 16 + n * 8, 0, n * 2, search, power, n * 2 - search),
    u16(...runs.map((run) => run.to), 0),
    u16(...runs.map((run) => run.from)),
    u16(...runs.map((run) => run.delta & 0xffff)),
    u16(...runs.map(() => 0)),
  ]);
  return Buffer.concat([u16(0, 2, 0, 3), u32(20), u16(3, 1), u32(20), table]);
}

/* Layout tables */
function readCoverage(data, at) {
  const table = new Reader(data, at);
  if (table.u16() === 1) return table.list(table.u16());
  return table
    .list(table.u16(), () => table.list(3))
    .flatMap(([from, to]) =>
      Array.from({ length: to - from + 1 }, (_, i) => from + i),
    );
}
function readClasses(data, at) {
  const table = new Reader(data, at);
  const classes = new Map();
  if (table.u16() === 1) {
    const first = table.u16();
    table.list(table.u16()).forEach((c, i) => classes.set(first + i, c));
  } else
    for (const [from, to, c] of table.list(table.u16(), () => table.list(3)))
      for (let id = from; id <= to; id++) classes.set(id, c);
  return classes;
}
const ranges = (entries) => {
  const runs = [];
  for (const [id, value] of entries.sort((a, b) => a[0] - b[0])) {
    const last = runs.at(-1);
    if (last && id === last[1] + 1 && value === last[2]) last[1] = id;
    else runs.push([id, id, value]);
  }
  return runs;
};
function writeCoverage(ids) {
  const runs = ranges(ids.map((id) => [id, 0]));
  if (runs.length * 3 >= ids.length) return u16(1, ids.length, ...ids);
  let index = 0;
  return u16(
    2,
    runs.length,
    ...runs.flatMap(([from, to]) => {
      const start = index;
      index += to - from + 1;
      return [from, to, start];
    }),
  );
}
const writeClasses = (classes) => {
  const runs = ranges([...classes].filter(([, c]) => c));
  return u16(2, runs.length, ...runs.flat());
};
function lookupsOf(data) {
  const head = new Reader(data, 8);
  const at = head.u16();
  const list = new Reader(data, at);
  return list.list(list.u16()).map((offset) => {
    const lookup = new Reader(data, at + offset);
    const type = lookup.u16();
    const flag = lookup.u16();
    const subtables = lookup.list(lookup.u16()).map((sub) => {
      const start = at + offset + sub;
      const table = new Reader(data, start);
      const extension = data === lookupsOf.positions ? 9 : 7;
      if (type !== extension) return { type, start };
      table.at += 2;
      return { type: table.u16(), start: start + table.u32() };
    });
    return { flag, subtables };
  });
}
function featuresOf(data) {
  const at = new Reader(data, 6).u16();
  const list = new Reader(data, at);
  return list.list(list.u16(), () => {
    const tag = list.take(4).toString("latin1");
    const countAt = at + list.u16() + 2;
    const feature = new Reader(data, countAt);
    return { tag, countAt, lookups: feature.list(feature.u16()) };
  });
}
// Follows substitutions, so what a kept feature puts in place is kept too.
// Other features are switched off: they would lead to an empty glyph.
function cutSubstitutions(source, keep) {
  const data = Buffer.from(source);
  const kept = new Set();
  for (const { tag, countAt, lookups } of featuresOf(data))
    if (FEATURES.includes(tag)) lookups.forEach((i) => kept.add(i));
    else data.writeUInt16BE(0, countAt);
  // Heavy weights swap in sturdier shapes of e, s, G and Q.
  for (const i of weightLookups(data)) kept.add(i);
  const all = lookupsOf(data);
  // A contextual lookup calls others by number; those count as well.
  for (const i of kept)
    for (const { type, start } of all[i].subtables)
      if (type > 4)
        for (const called of calledBy(data, start)) kept.add(called);
  const lookups = [...kept].map((i) => all[i]);
  for (let before = -1; before !== keep.size; ) {
    before = keep.size;
    for (const { type, start } of lookups.flatMap(
      (lookup) => lookup.subtables,
    )) {
      if (type > 4) continue; // contextual: it only points at the others
      const table = new Reader(data, start);
      const format = table.u16();
      const covered = readCoverage(data, start + table.u16());
      if (type === 1 && format === 1) {
        const delta = table.i16();
        for (const id of covered)
          if (keep.has(id)) keep.add((id + delta) & 0xffff);
      } else if (type === 1) {
        const output = table.list(table.u16());
        covered.forEach((id, i) => keep.has(id) && keep.add(output[i]));
      } else {
        const sets = table.list(table.u16());
        covered.forEach((id, i) => {
          if (!keep.has(id)) return;
          const set = new Reader(data, start + sets[i]);
          const entries = set.list(set.u16());
          if (type < 4) return entries.forEach((glyph) => keep.add(glyph));
          for (const offset of entries) {
            const ligature = new Reader(data, start + sets[i] + offset);
            const glyph = ligature.u16();
            const rest = ligature.list(ligature.u16() - 1);
            if (rest.every((part) => keep.has(part))) keep.add(glyph);
          }
        });
      }
    }
  }
  return data;
}
function weightLookups(data) {
  const head = new Reader(data, 2);
  if (head.u16() < 1) return [];
  head.at = 10;
  const start = head.u32();
  if (!start) return [];
  const table = new Reader(data, start + 4);
  return table
    .list(table.u32(), () => (table.u32(), start + table.u32()))
    .flatMap((at) => {
      const record = new Reader(data, at + 4);
      return record
        .list(record.u16(), () => (record.u16(), at + record.u32() + 2))
        .flatMap((from) => {
          const feature = new Reader(data, from);
          return feature.list(feature.u16());
        });
    });
}
function calledBy(data, start) {
  const table = new Reader(data, start);
  const format = table.u16();
  const calls = (reader) =>
    reader.list(reader.u16(), () => (reader.u16(), reader.u16()));
  if (format === 3) {
    for (let i = 0; i < 3; i++) table.list(table.u16());
    return calls(table);
  }
  if (format !== 1) throw new Error("Unexpected contextual lookup");
  table.u16();
  return table.list(table.u16()).flatMap((offset) => {
    const set = new Reader(data, start + offset);
    return set.list(set.u16()).flatMap((at) => {
      const rule = new Reader(data, start + offset + at);
      rule.list(rule.u16());
      rule.list(rule.u16() - 1);
      rule.list(rule.u16());
      return calls(rule);
    });
  });
}
const bits = (format) =>
  [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => format & (1 << i));
// A value may point at its variation; both are read here as plain numbers.
function readValue(data, table, format, base) {
  return bits(format).map((bit) => {
    if (bit < 4) return table.i16();
    const offset = table.u16();
    if (!offset) return null;
    const device = data.subarray(base + offset, base + offset + 6);
    if (device.readUInt16BE(4) !== 0x8000) throw new Error("Unexpected device");
    return device.toString("latin1");
  });
}
// Rows of numbers first, then each distinct variation once.
function writeValues(head, rows) {
  const width = rows.reduce((sum, row) => sum + row.length * 2, head.length);
  const devices = new Map();
  const cells = rows.flat().map((cell) => {
    if (typeof cell !== "string") return cell ?? 0;
    if (!devices.has(cell)) devices.set(cell, width + devices.size * 6);
    return devices.get(cell);
  });
  return Buffer.concat([
    head,
    u16(...cells),
    ...[...devices.keys()].map((device) => Buffer.from(device, "latin1")),
  ]);
}
function cutPairs(data, start, keep) {
  const table = new Reader(data, start);
  const format = table.u16();
  const covered = readCoverage(data, start + table.u16());
  const formats = [table.u16(), table.u16()];
  if (format === 1) {
    const sets = table.list(table.u16());
    const kept = covered
      .map((id, i) => {
        const base = start + sets[i];
        const set = new Reader(data, base);
        const rows = set
          .list(set.u16(), () => [
            set.u16(),
            ...formats.flatMap((f) => readValue(data, set, f, base)),
          ])
          .filter(([second]) => keep.has(second));
        return { id, rows };
      })
      .filter(({ id, rows }) => keep.has(id) && rows.length);
    if (!kept.length) return null;
    const coverage = writeCoverage(kept.map(({ id }) => id));
    let at = 10 + kept.length * 2 + coverage.length;
    const bodies = new Map();
    const offsets = kept.map(({ rows }) => {
      const body = writeValues(u16(rows.length), rows);
      const key = body.toString("latin1");
      if (!bodies.has(key)) {
        bodies.set(key, { at, body });
        at += body.length;
      }
      return bodies.get(key).at;
    });
    return Buffer.concat([
      u16(1, 10 + kept.length * 2, ...formats, kept.length, ...offsets),
      coverage,
      ...[...bodies.values()].map(({ body }) => body),
    ]);
  }
  const classes = [table.u16(), table.u16()].map((at) =>
    readClasses(data, start + at),
  );
  const counts = [table.u16(), table.u16()];
  const matrix = Array.from({ length: counts[0] }, () =>
    Array.from({ length: counts[1] }, () =>
      formats.flatMap((f) => readValue(data, table, f, start)),
    ),
  );
  const first = covered.filter((id) => keep.has(id));
  if (!first.length) return null;
  const members = [
    new Map(first.map((id) => [id, classes[0].get(id) || 0])),
    new Map([...classes[1]].filter(([id]) => keep.has(id))),
  ];
  // Only the classes that still have a member; class 0 is "any other glyph".
  const used = members.map((map) =>
    [...new Set([0, ...map.values()])].sort((a, b) => a - b),
  );
  const renumbered = members.map(
    (map, side) =>
      new Map([...map].map(([id, c]) => [id, used[side].indexOf(c)])),
  );
  const rows = used[0].map((c1) => used[1].flatMap((c2) => matrix[c1][c2]));
  const blocks = [writeCoverage(first), ...renumbered.map(writeClasses)];
  const wide = 16 + rows.reduce((sum, row) => sum + row.length * 2, 0);
  // The lists go between the numbers and their variations.
  const devices = new Map();
  let at = wide;
  const [coverageAt, firstAt, secondAt] = blocks.map((block) => {
    const start = at;
    at += block.length;
    return start;
  });
  const cells = rows.flat().map((cell) => {
    if (typeof cell !== "string") return cell ?? 0;
    if (!devices.has(cell)) devices.set(cell, at + devices.size * 6);
    return devices.get(cell);
  });
  return Buffer.concat([
    u16(2, coverageAt, ...formats, firstAt, secondAt),
    u16(...used.map((list) => list.length)),
    u16(...cells),
    ...blocks,
    ...[...devices.keys()].map((device) => Buffer.from(device, "latin1")),
  ]);
}
// Kerning only: marks are not part of the cut.
function cutKerning(data, keep) {
  lookupsOf.positions = data;
  const all = lookupsOf(data);
  const kerning = featuresOf(data).filter(({ tag }) => tag === "kern");
  const order = [...new Set(kerning.flatMap(({ lookups }) => lookups))];
  const lookups = order
    .sort((a, b) => a - b)
    .map((i) => ({
      flag: all[i].flag & ~0x10,
      tables: all[i].subtables
        .map(({ type, start }) => {
          if (type !== 2) throw new Error("Unexpected kerning lookup");
          return cutPairs(data, start, keep);
        })
        .filter(Boolean),
    }));
  const language = Buffer.concat([u16(4, 0), u16(0, 0xffff, 1, 0)]);
  const scripts = Buffer.concat([
    u16(2),
    Buffer.from("DFLT"),
    u16(14),
    Buffer.from("latn"),
    u16(14),
    language,
  ]);
  const features = Buffer.concat([
    u16(1),
    Buffer.from("kern"),
    u16(8),
    u16(0, lookups.length, ...lookups.map((_, i) => i)),
  ]);
  // Extension lookups keep the offsets free of the 16-bit limit.
  let at = 2 + lookups.length * 2;
  const heads = lookups.map(({ tables }) => {
    const start = at;
    at += 6 + tables.length * 2;
    return start;
  });
  const stubs = lookups.map(({ tables }) => tables.map(() => (at += 8) - 8));
  const bodies = lookups.map(({ tables }) =>
    tables.map((table) => (at += table.length) - table.length),
  );
  const list = Buffer.concat([
    u16(lookups.length, ...heads),
    ...lookups.map(({ flag, tables }, i) =>
      u16(9, flag, tables.length, ...stubs[i].map((stub) => stub - heads[i])),
    ),
    ...stubs.flatMap((group, i) =>
      group.map((stub, k) =>
        Buffer.concat([u16(1, 2), u32(bodies[i][k] - stub)]),
      ),
    ),
    ...lookups.flatMap(({ tables }) => tables),
  ]);
  return Buffer.concat([
    u16(1, 0, 10, 10 + scripts.length, 10 + scripts.length + features.length),
    scripts,
    features,
    list,
  ]);
}

function cut(source, target) {
  const font = open(source);
  const table = (tag) => font.tables.find((entry) => entry.tag === tag);
  const set = (tag, data, length = data.length) =>
    Object.assign(table(tag), { data, length });

  const characters = new Map(
    [...readCharacters(table("cmap").data)].filter(([code]) =>
      LATIN.some(([from, to]) => code >= from && code <= to),
    ),
  );
  const keep = new Set([0, ...characters.values()]);
  set("GSUB", cutSubstitutions(table("GSUB").data, keep));
  const outlines = splitOutlines(table("glyf").data);
  for (let before = -1; before !== keep.size; ) {
    before = keep.size;
    for (const id of [...keep])
      outlines.glyphs[id].uses.forEach((use) => keep.add(use));
  }
  const glyf = joinOutlines(outlines, keep);
  set("glyf", glyf.data, glyf.length);
  set("gvar", cutVariations(table("gvar").data, keep));
  set("cmap", writeCharacters(characters));
  set("GPOS", cutKerning(table("GPOS").data, keep));
  // Glyph names are for editors; browsers never read them.
  const post = Buffer.from(table("post").data.subarray(0, 32));
  post.writeUInt32BE(0x30000, 0);
  set("post", post);

  const before = readFileSync(source).length;
  const after = save(target, font);
  console.log(
    `${target}: ${characters.size} characters, ${keep.size} of ${outlines.count} glyphs, ${(before / 1024).toFixed(1)} KB -> ${(after / 1024).toFixed(1)} KB`,
  );
  if (process.argv.includes("--tables"))
    for (const entry of font.tables)
      console.log(
        ` ${entry.tag} ${entry.data.length} -> ${zlib.brotliCompressSync(entry.data).length}`,
      );
}

for (const name of ["Unbounded", "Manrope"])
  cut(
    `public/fonts/${name}.variable.woff2`,
    `public/fonts/${name}.latin.woff2`,
  );

// What the complete files are left with, for unicode-range in app/layout.tsx.
const hex = (code) => code.toString(16).toUpperCase().padStart(4, "0");
const span = ([from, to]) =>
  from === to ? `U+${hex(from)}` : `U+${hex(from)}-${hex(to)}`;
const gaps = LATIN.map(([, to], i) => [
  to + 1,
  (LATIN[i + 1]?.[0] ?? 0x110000) - 1,
]).filter(([from, to]) => from <= to && from > 0xa0);
console.log("latin:", LATIN.map(span).join(", "));
console.log("rest: ", gaps.map(span).join(", "));
