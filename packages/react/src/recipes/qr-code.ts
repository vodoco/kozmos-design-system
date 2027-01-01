/**
 * A QR code's squares, from its text (decision 276): Kozmos's own encoder, so
 * no app takes a dependency for one picture. React and Vue draw from it;
 * Compose has the same in Kotlin (`QRCodeEncoder.kt`), and SwiftUI uses Core
 * Image. The three are held to one set of codes that Core Image drew
 * (`qr-code.fixtures.json`).
 *
 * It follows ISO/IEC 18004: numeric, alphanumeric or UTF-8 bytes, versions 1
 * to 40, the four levels of error correction, and the mask of least penalty.
 * The two tables and the order of the steps are those of Project Nayuki's QR
 * Code generator library, used under the MIT License:
 *
 * Copyright (c) Project Nayuki.
 * https://www.nayuki.io/page/qr-code-generator-library
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions: The above copyright
 * notice and this permission notice shall be included in all copies or
 * substantial portions of the Software. The Software is provided "as is",
 * without warranty of any kind, express or implied, including but not limited
 * to the warranties of merchantability, fitness for a particular purpose and
 * noninfringement. In no event shall the authors or copyright holders be liable
 * for any claim, damages or other liability, whether in an action of contract,
 * tort or otherwise, arising from, out of or in connection with the Software or
 * the use or other dealings in the Software.
 */

/**
 * How much of a code can be covered or dirty and still be read: about 7, 15,
 * 25 and 30 %. More of it makes a denser code.
 */
export type QRErrorCorrection = "low" | "medium" | "quartile" | "high";

/** A square of `size` by `size` modules, row by row; 1 is a dark one. */
export interface QRMatrix {
  size: number;
  modules: Uint8Array;
}

const LEVELS: QRErrorCorrection[] = ["low", "medium", "quartile", "high"];
/** What the format bits call each level. */
const LEVEL_BITS = [1, 0, 3, 2];

/** Error-correction bytes in a block, by level, for versions 1 to 40. */
const BLOCK_BYTES = [
  "7 10 15 20 26 18 20 24 30 18 20 24 26 30 22 24 28 30 28 28 28 28 30 30 26 28 30 30 30 30 30 30 30 30 30 30 30 30 30 30",
  "10 16 26 18 24 16 18 22 22 26 30 22 22 24 24 28 28 26 26 26 26 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28 28",
  "13 22 18 26 18 24 18 22 20 24 28 26 24 20 30 24 28 28 26 30 28 30 30 30 30 28 30 30 30 30 30 30 30 30 30 30 30 30 30 30",
  "17 28 22 16 22 28 26 26 24 28 24 28 22 24 24 30 28 28 26 28 30 24 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30 30",
].map((row) => row.split(" ").map(Number));

/** Blocks, by level, for versions 1 to 40. */
const BLOCKS = [
  "1 1 1 1 1 2 2 2 2 4 4 4 4 4 6 6 6 6 7 8 8 9 9 10 12 12 12 13 14 15 16 17 18 19 19 20 21 22 24 25",
  "1 1 1 2 2 4 4 4 5 5 5 8 9 9 10 10 11 13 14 16 17 17 18 20 21 23 25 26 28 29 31 33 35 37 38 40 43 45 47 49",
  "1 1 2 2 4 4 6 6 8 8 8 10 12 16 12 17 16 18 21 20 23 23 25 27 29 34 34 35 38 40 43 45 48 51 53 56 59 62 65 68",
  "1 1 2 4 4 4 5 6 8 8 11 11 16 16 18 16 19 21 25 25 25 34 30 32 35 37 40 42 45 48 51 54 57 60 63 66 70 74 77 81",
].map((row) => row.split(" ").map(Number));

const ALPHANUMERIC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

/** The middles of the alignment squares, on both axes. */
function alignment(version: number, size: number): number[] {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step =
    version === 32 ? 26 : Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const places = [6];
  for (let at = size - 7; places.length < count; at -= step)
    places.splice(1, 0, at);
  return places;
}

/** The modules left for data and its error correction. */
function roomFor(version: number): number {
  let bits = (16 * version + 128) * version + 64;
  if (version > 1) {
    const count = Math.floor(version / 7) + 2;
    bits -= (25 * count - 10) * count - 55;
    if (version > 6) bits -= 36;
  }
  return bits;
}

function dataBytes(version: number, level: number): number {
  return (
    (roomFor(version) >> 3) -
    BLOCK_BYTES[level][version - 1] * BLOCKS[level][version - 1]
  );
}

/** Multiplies in GF(256), modulo x^8 + x^4 + x^3 + x^2 + 1. */
function multiply(a: number, b: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >> 7) * 0x11d);
    product ^= ((b >> bit) & 1) * a;
  }
  return product;
}

/** The divisor polynomial of a block's error correction. */
function divisorOf(degree: number): number[] {
  const divisor = new Array<number>(degree).fill(0);
  divisor[degree - 1] = 1;
  for (let i = 0, root = 1; i < degree; i++, root = multiply(root, 2))
    for (let j = 0; j < degree; j++)
      divisor[j] = multiply(divisor[j], root) ^ (divisor[j + 1] ?? 0);
  return divisor;
}

function remainderOf(data: number[], divisor: number[]): number[] {
  const rest = divisor.map(() => 0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((part, i) => (rest[i] ^= multiply(part, factor)));
  }
  return rest;
}

/** How the letters of a stretch are kept: bytes, 45 capitals and signs, or digits. */
const KINDS = [
  { mode: 4, counts: [8, 16, 16] },
  { mode: 2, counts: [9, 11, 13] },
  { mode: 1, counts: [10, 12, 14] },
];

interface Segment {
  mode: number;
  /** How many bits say how many letters there are. */
  countBits: number;
  count: number;
  bits: number[];
}

/**
 * The text in stretches of one kind each, so that all of it is as short as it
 * can be: an address in bytes, the number at its end in digits. Changing kind
 * costs a header, whose size follows the version, so `group` is the version's:
 * 1 to 9, 10 to 26, 27 to 40. A letter's cost is in sixths of a bit. Of two
 * ways as short, the one with more in digits, as Core Image has it.
 */
function segmentsOf(text: string, group: number): Segment[] {
  const letters = [...text];
  const heads = KINDS.map((kind) => (4 + kind.counts[group]) * 6);
  // For each letter and each kind that may follow it, the kind it is kept in.
  const from: number[][] = [];
  let costs = heads;
  for (const letter of letters) {
    const now = [
      costs[0] + new TextEncoder().encode(letter).length * 48,
      ALPHANUMERIC.includes(letter) ? costs[1] + 33 : Infinity,
      /\d/.test(letter) ? costs[2] + 20 : Infinity,
    ];
    const kept = [0, 1, 2];
    for (let to = 0; to < 3; to++)
      for (let of = 0; of < 3; of++) {
        const cost = Math.ceil(now[of] / 6) * 6 + heads[to];
        if (cost < now[to] || (cost === now[to] && of > kept[to])) {
          now[to] = cost;
          kept[to] = of;
        }
      }
    from.push(kept);
    costs = now;
  }
  const kinds: number[] = [];
  const ends = costs.map((cost) => Math.ceil(cost / 6));
  let kind = ends.lastIndexOf(Math.min(...ends));
  for (let i = letters.length - 1; i >= 0; i--) {
    kind = from[i][kind];
    kinds[i] = kind;
  }

  const segments: Segment[] = [];
  for (let i = 0; i < letters.length; ) {
    const start = i;
    while (i < letters.length && kinds[i] === kinds[start]) i++;
    segments.push(
      segmentOf(letters.slice(start, i).join(""), kinds[start], group),
    );
  }
  return segments;
}

function segmentOf(text: string, kind: number, group: number): Segment {
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  const { mode, counts } = KINDS[kind];
  let count = text.length;
  if (mode === 1)
    for (let i = 0; i < count; i += 3) {
      const part = text.slice(i, i + 3);
      push(Number(part), part.length * 3 + 1);
    }
  else if (mode === 2) {
    const at = (i: number) => ALPHANUMERIC.indexOf(text[i]);
    for (let i = 0; i < count; i += 2)
      if (i + 1 < count) push(at(i) * 45 + at(i + 1), 11);
      else push(at(i), 6);
  } else {
    const bytes = new TextEncoder().encode(text);
    bytes.forEach((byte) => push(byte, 8));
    count = bytes.length;
  }
  return { mode, countBits: counts[group], count, bits };
}

/** The data in its blocks, each with its error correction, interleaved. */
function interleave(data: number[], version: number, level: number): number[] {
  const count = BLOCKS[level][version - 1];
  const ecc = BLOCK_BYTES[level][version - 1];
  const total = roomFor(version) >> 3;
  const short = count - (total % count);
  const length = Math.floor(total / count) - ecc;
  const divisor = divisorOf(ecc);
  const blocks: { data: number[]; ecc: number[] }[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const part = data.slice(at, (at += length + (i < short ? 0 : 1)));
    blocks.push({ data: part, ecc: remainderOf(part, divisor) });
  }
  const out: number[] = [];
  for (let i = 0; i <= length; i++)
    for (const block of blocks)
      if (i < block.data.length) out.push(block.data[i]);
  for (let i = 0; i < ecc; i++)
    for (const block of blocks) out.push(block.ecc[i]);
  return out;
}

const MASKS: ((x: number, y: number) => number)[] = [
  (x, y) => (x + y) % 2,
  (_x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

/**
 * How hard a code is to read: long runs, blocks of one colour, what looks like
 * a finder, and too much dark or light. The standard leaves room in the last
 * two; these are Core Image's, so a page and an iPhone draw one text alike.
 */
function penaltyOf(modules: Uint8Array, size: number): number {
  let result = 0;
  let dark = 0;
  for (const across of [true, false])
    for (let line = 0; line < size; line++) {
      let run = 0;
      let last = -1;
      let window = 0;
      for (let i = 0; i < size; i++) {
        const module = modules[across ? line * size + i : i * size + line];
        run = module === last ? run + 1 : 1;
        last = module;
        if (run === 5) result += 3;
        else if (run > 5) result++;
        // 1:1:3:1:1 beside four light modules, counted once with four on both.
        window = ((window << 1) | module) & 0x7fff;
        const eleven = window & 0x7ff;
        if (
          (i > 9 && eleven === 0x05d) ||
          (i > 9 && eleven === 0x5d0 && (i < 14 || window > 0x7ff))
        )
          result += 40;
        if (across) dark += module;
      }
    }
  for (let y = 1; y < size; y++)
    for (let x = 1; x < size; x++) {
      const at = y * size + x;
      if (
        modules[at] === modules[at - 1] &&
        modules[at] === modules[at - size] &&
        modules[at] === modules[at - size - 1]
      )
        result += 3;
    }
  const total = size * size;
  return result + Math.floor(Math.abs(dark * 200 - total * 100) / total);
}

/**
 * The code for a text. The smallest version that holds it at `level`. Throws
 * a RangeError when no version does: over 2,953 bytes at `low`, or 2,331 at
 * `medium`.
 */
export function encodeQR(
  text: string,
  level: QRErrorCorrection = "medium",
): QRMatrix {
  const ecl = LEVELS.indexOf(level);
  let version = 1;
  let segments: Segment[] = [];
  for (; ; version++) {
    if (version > 40)
      throw new RangeError(
        `A QR code can't hold this text: ${text.length} characters at "${level}" error correction.`,
      );
    const group = version < 10 ? 0 : version < 27 ? 1 : 2;
    if (version === 1 || version === 10 || version === 27)
      segments = segmentsOf(text, group);
    const bits = segments.reduce(
      (sum, segment) => sum + 4 + segment.countBits + segment.bits.length,
      0,
    );
    if (
      bits <= dataBytes(version, ecl) * 8 &&
      segments.every((segment) => segment.count < 1 << segment.countBits)
    )
      break;
  }

  // The data: each stretch's kind, its length and itself, an end, and filler.
  const room = dataBytes(version, ecl);
  const data = new Array<number>(room).fill(0);
  let at = 0;
  const write = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--, at++)
      data[at >> 3] |= ((value >>> i) & 1) << (7 - (at & 7));
  };
  for (const segment of segments) {
    write(segment.mode, 4);
    write(segment.count, segment.countBits);
    segment.bits.forEach((bit) => write(bit, 1));
  }
  at = Math.min(at + 4, room * 8);
  for (let i = (at + 7) >> 3, pad = 0xec; i < room; i++, pad ^= 0xec ^ 0x11)
    data[i] = pad;
  const codewords = interleave(data, version, ecl);

  // What is the same in every code of this version.
  const size = version * 4 + 17;
  const base = new Uint8Array(size * size);
  const fixed = new Uint8Array(size * size);
  const set = (
    into: Uint8Array,
    x: number,
    y: number,
    dark: number | boolean,
  ) => {
    into[y * size + x] = dark ? 1 : 0;
    fixed[y * size + x] = 1;
  };
  for (let i = 0; i < size; i++) {
    set(base, 6, i, i % 2 === 0);
    set(base, i, 6, i % 2 === 0);
  }
  const square = (cx: number, cy: number, reach: number) => {
    for (let dy = -reach; dy <= reach; dy++)
      for (let dx = -reach; dx <= reach; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < size && y >= 0 && y < size)
          set(base, x, y, reach === 2 ? ring !== 1 : ring !== 2 && ring !== 4);
      }
  };
  square(3, 3, 4);
  square(size - 4, 3, 4);
  square(3, size - 4, 4);
  const places = alignment(version, size);
  const end = places.length - 1;
  places.forEach((x, i) =>
    places.forEach((y, j) => {
      // Not over the three finders.
      if (
        !(
          (i === 0 && j === 0) ||
          (i === 0 && j === end) ||
          (i === end && j === 0)
        )
      )
        square(x, y, 2);
    }),
  );
  if (version > 6) {
    let rest = version;
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25);
    const bits = (version << 12) | rest;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(base, a, b, (bits >> i) & 1);
      set(base, b, a, (bits >> i) & 1);
    }
  }
  /** Which level and which mask, twice, round the finders. */
  const format = (into: Uint8Array, mask: number) => {
    const value = (LEVEL_BITS[ecl] << 3) | mask;
    let rest = value;
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >> 9) * 0x537);
    const bits = ((value << 10) | rest) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const bit = (bits >> i) & 1;
      if (i < 8) {
        set(into, 8, i < 6 ? i : i + 1, bit);
        set(into, size - 1 - i, 8, bit);
      } else {
        set(into, i === 8 ? 7 : 14 - i, 8, bit);
        set(into, 8, size - 15 + i, bit);
      }
    }
    set(into, 8, size - 8, 1);
  };
  format(base, 0);

  // The codewords, in columns of two from the right, up and down in turn.
  let next = 0;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++)
      for (let x = right; x > right - 2; x--) {
        const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
        const where = y * size + x;
        if (fixed[where] || next >= codewords.length * 8) continue;
        base[where] = (codewords[next >> 3] >> (7 - (next & 7))) & 1;
        next++;
      }
  }

  let best: Uint8Array | undefined;
  let least = Infinity;
  MASKS.forEach((masks, mask) => {
    const tried = base.slice();
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++)
        if (!fixed[y * size + x] && masks(x, y) === 0) tried[y * size + x] ^= 1;
    format(tried, mask);
    const penalty = penaltyOf(tried, size);
    if (penalty < least) {
      least = penalty;
      best = tried;
    }
  });
  return { size, modules: best! };
}

/**
 * The dark modules as one path, a run at a time, `quiet` modules in from the
 * edge. One path has no seams between its squares, where one square each does.
 */
export function qrPath({ size, modules }: QRMatrix, quiet = 4): string {
  let path = "";
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (!modules[y * size + x]) continue;
      const from = x;
      while (x < size && modules[y * size + x]) x++;
      path += `M${from + quiet} ${y + quiet}h${x - from}v1h${from - x}z`;
    }
  return path;
}

/** How wide and tall a code's tile is unless told. */
export const QR_CODE_SIZE = 132;

/** The tile's corner, in a card of 24 padded 16 (decision 313). */
const TILE_CORNER = 8;

/**
 * A text's code as a part draws it: its path and how many squares it is
 * across. No text has no code, and neither has one too long for any: then
 * `problem` says so, and nothing is thrown.
 */
export function qrDrawing(
  text: string,
  level: QRErrorCorrection,
): { across: number; path: string; problem?: string } {
  try {
    const matrix = encodeQR(text, level);
    return { across: matrix.size, path: text && qrPath(matrix, 0) };
  } catch (error) {
    return {
      across: 0,
      path: "",
      problem: `QRCode draws nothing. ${(error as Error).message}`,
    };
  }
}

/**
 * Where the squares stand on a tile `size` wide, in the screen's own pixels,
 * `ratio` to one of the page's. Every square is as many whole pixels as fit
 * with four light squares round the code, and what is left over widens that
 * light edge. Only a tile with less than a pixel for a square has part of one.
 */
export function qrTile(across: number, size: number, ratio: number) {
  const pixels = size * ratio;
  const whole = Math.floor(pixels / (across + 8));
  const square = whole || pixels / (across + 8);
  const start = whole ? Math.floor((pixels - across * square) / 2) : 4 * square;
  return {
    viewBox: `0 0 ${pixels} ${pixels}`,
    transform: `translate(${start} ${start}) scale(${square})`,
    style: {
      flex: "none",
      // White in the dark theme and in forced colours: a scanner reads dark
      // squares on a light ground.
      background: "var(--primitives-colors-white)",
      forcedColorAdjust: "none",
      // Never so round that it reaches the code.
      borderRadius: `${Math.min(TILE_CORNER, start / ratio)}px`,
    } as const,
  };
}

/** Black in every theme, as the tile is white. */
export const QR_CODE_INK = "#000";
