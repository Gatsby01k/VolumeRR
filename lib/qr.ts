// A QR code, as rows of dark (true) and light squares. It carries the ready
// message from the screen of a computer over to a phone, and changes with every
// letter, so it is made in the page. ISO/IEC 18004: byte mode, versions 1 to 13,
// the lowest level of correction, because a screen does not get scratched.

/** Per version: correction bytes in a block, and the number of blocks. */
const LEVEL = [
  [7, 1],
  [10, 1],
  [15, 1],
  [20, 1],
  [26, 1],
  [18, 2],
  [20, 2],
  [24, 2],
  [30, 2],
  [18, 4],
  [20, 4],
  [24, 4],
  [26, 4],
];

/** Bytes a version holds, data and correction together. */
function room(version: number) {
  let bits = (16 * version + 128) * version + 64;
  if (version > 1) {
    const marks = Math.floor(version / 7) + 2;
    bits -= (25 * marks - 10) * marks - 55;
    if (version > 6) bits -= 36;
  }
  return bits >> 3;
}
const space = (version: number) => {
  const [correction, blocks] = LEVEL[version - 1];
  return room(version) - correction * blocks;
};

/** Multiplies in the field the correction is calculated in. */
function times(a: number, b: number) {
  let out = 0;
  for (let i = 7; i >= 0; i--) {
    out = (out << 1) ^ ((out >>> 7) * 0x11d);
    out ^= ((b >>> i) & 1) * a;
  }
  return out;
}
function corrections(data: number[], count: number) {
  const divisor = new Array<number>(count).fill(0);
  divisor[count - 1] = 1;
  for (let i = 0, root = 1; i < count; i++, root = times(root, 2))
    for (let j = 0; j < count; j++)
      divisor[j] = times(divisor[j], root) ^ (divisor[j + 1] ?? 0);
  const rest = new Array<number>(count).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((by, i) => (rest[i] ^= times(by, factor)));
  }
  return rest;
}

/** The bytes in the order in which they are laid out. */
function sequence(text: Uint8Array, version: number) {
  const bits: number[] = [];
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  const size = space(version) * 8;
  put(4, 4);
  put(text.length, version < 10 ? 8 : 16);
  text.forEach((byte) => put(byte, 8));
  put(0, Math.min(4, size - bits.length));
  put(0, -bits.length & 7);
  for (let fill = 0xec; bits.length < size; fill ^= 0xec ^ 0x11) put(fill, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8)
    data.push(bits.slice(i, i + 8).reduce((sum, bit) => sum * 2 + bit, 0));

  const [correction, count] = LEVEL[version - 1];
  const whole = room(version),
    long = whole % count,
    short = Math.floor(whole / count) - correction;
  const blocks: number[][] = [],
    ends: number[][] = [];
  for (let i = 0, at = 0; i < count; i++) {
    // The last blocks take one byte more when it does not come out even.
    const block = data.slice(at, (at += short + (i < count - long ? 0 : 1)));
    blocks.push(block);
    ends.push(corrections(block, correction));
  }
  const out: number[] = [];
  for (let i = 0; i <= short; i++)
    for (const block of blocks) if (i < block.length) out.push(block[i]);
  for (let i = 0; i < correction; i++) for (const end of ends) out.push(end[i]);
  return out;
}

const masks: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** How hard a pattern is to read: long runs, blocks, false corner marks. */
function trouble(grid: boolean[][]) {
  const size = grid.length;
  let sum = 0,
    dark = 0;
  const rows = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))];
  for (const row of rows) {
    let run = 0;
    row.forEach((on, i) => {
      run = i && on === row[i - 1] ? run + 1 : 1;
      if (run === 5) sum += 3;
      else if (run > 5) sum++;
    });
    const line = row.map(Number).join("");
    for (const mark of ["00001011101", "10111010000"])
      for (let i = line.indexOf(mark); i >= 0; i = line.indexOf(mark, i + 1))
        sum += 40;
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const on = grid[y][x];
      if (on) dark++;
      if (
        x + 1 < size &&
        y + 1 < size &&
        on === grid[y][x + 1] &&
        on === grid[y + 1][x] &&
        on === grid[y + 1][x + 1]
      )
        sum += 3;
    }
  const off = Math.abs(dark * 20 - size * size * 10);
  return sum + Math.max(0, Math.ceil(off / (size * size)) - 1) * 10;
}

/** `null` when the text is too long to be read off a small picture. */
export function qr(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  const version =
    LEVEL.findIndex((_, i) => bytes.length + (i < 9 ? 2 : 3) <= space(i + 1)) +
    1;
  if (!version) return null;
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () =>
      new Array<boolean>(size).fill(false),
    ),
    fixed = grid.map((row) => [...row]);
  const set = (x: number, y: number, on: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    grid[y][x] = on;
    fixed[y][x] = true;
  };

  // What every code has: two rulers, three corners, the small marks between.
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const target = (cx: number, cy: number, reach: number) => {
    for (let y = -reach; y <= reach; y++)
      for (let x = -reach; x <= reach; x++) {
        const ring = Math.max(Math.abs(x), Math.abs(y));
        set(
          cx + x,
          cy + y,
          reach === 2 ? ring !== 1 : ring !== 2 && ring !== 4,
        );
      }
  };
  target(3, 3, 4);
  target(size - 4, 3, 4);
  target(3, size - 4, 4);
  if (version > 1) {
    const count = Math.floor(version / 7) + 2,
      step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
    const at = [
      6,
      ...Array.from(
        { length: count - 1 },
        (_, i) => size - 7 - (count - 2 - i) * step,
      ),
    ];
    at.forEach((y, i) =>
      at.forEach((x, j) => {
        const corner =
          (!i && !j) || (!i && j === count - 1) || (i === count - 1 && !j);
        if (!corner) target(x, y, 2);
      }),
    );
  }
  if (version > 6) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const on = ((bits >>> i) & 1) === 1,
        a = size - 11 + (i % 3),
        b = Math.floor(i / 3);
      set(a, b, on);
      set(b, a, on);
    }
  }
  const sign = (mask: number) => {
    const data = 8 | mask;
    let rest = data;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
    const bits = ((data << 10) | rest) ^ 0x5412;
    const bit = (i: number) => ((bits >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  sign(0);

  // The bytes run up and down in columns of two, from the right.
  const words = sequence(bytes, version);
  let i = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < size; k++)
      for (let j = 0; j < 2; j++) {
        const x = right - j,
          up = ((right + 1) & 2) === 0,
          y = up ? size - 1 - k : k;
        if (fixed[y][x] || i >= words.length * 8) continue;
        grid[y][x] = ((words[i >> 3] >>> (7 - (i & 7))) & 1) === 1;
        i++;
      }
  }
  const flip = (mask: number) =>
    grid.forEach((row, y) =>
      row.forEach((on, x) => {
        if (!fixed[y][x]) row[x] = on !== masks[mask](x, y);
      }),
    );
  let best = 0,
    least = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    flip(mask);
    sign(mask);
    const now = trouble(grid);
    if (now < least) [best, least] = [mask, now];
    flip(mask);
  }
  flip(best);
  sign(best);
  return grid;
}

/** The dark squares as one path, in units of a square. */
export const qrPath = (grid: boolean[][]) =>
  grid
    .map((row, y) => {
      let line = "";
      for (let x = 0; x < row.length; x++) {
        if (!row[x]) continue;
        const from = x;
        while (row[x + 1]) x++;
        line += `M${from} ${y}h${x - from + 1}v1h${from - x - 1}z`;
      }
      return line;
    })
    .join("");
