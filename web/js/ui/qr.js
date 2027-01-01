// File: qr.js
// Purpose: Turn text into a QR code, following ISO/IEC 18004. Text is stored as
//          bytes, with the lowest level of error correction, because the code is
//          read from a clean screen.
// Author: Colile

const MAX_VERSION = 25; // 1273 bytes; denser codes are hard for a phone to read
const EC_BYTES = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26]; // per block
const BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];
const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
  (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0,
  (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0,
];

const bit = (number, n) => ((number >>> n) & 1) === 1;

/** Where the small squares go along one side. Output: array of positions. */
function alignment(version) {
  if (version === 1) return [];
  const count = Math.floor(version / 7) + 2;
  const step = Math.ceil((version * 4 + 4) / (count * 2 - 2)) * 2;
  const rest = Array.from({ length: count - 1 }, (_, n) => version * 4 + 10 - n * step);
  return [6, ...rest.reverse()];
}

/** How many bytes fit in a version, error correction included. */
function rawBytes(version) {
  const count = version === 1 ? 0 : Math.floor(version / 7) + 2;
  const squares = count ? (25 * count - 10) * count - 55 : 0;
  return Math.floor(((16 * version + 128) * version + 64 - squares - (version >= 7 ? 36 : 0)) / 8);
}

const dataBytes = (version) => rawBytes(version) - EC_BYTES[version] * BLOCKS[version];

/** Multiply in the field the code uses. */
function multiply(a, b) {
  let out = 0;
  for (let n = 7; n >= 0; n--) out = (out << 1) ^ ((out >>> 7) * 0x11d) ^ (bit(b, n) ? a : 0);
  return out;
}

/** Error correction bytes for one block. */
function correction(block, length) {
  const divisor = new Array(length).fill(0);
  divisor[length - 1] = 1;
  let root = 1;
  for (let n = 0; n < length; n++) {
    for (let k = 0; k < length; k++) divisor[k] = multiply(divisor[k], root) ^ (divisor[k + 1] ?? 0);
    root = multiply(root, 2);
  }
  const out = new Array(length).fill(0);
  for (const byte of block) {
    const factor = byte ^ out.shift();
    out.push(0);
    divisor.forEach((value, k) => { out[k] ^= multiply(value, factor); });
  }
  return out;
}

/** The text as bytes, padded to fill the version. */
function pad(text, version) {
  const wide = version >= 10;
  const bits = [0, 1, 0, 0]; // "bytes follow"
  const push = (number, size) => { for (let n = size - 1; n >= 0; n--) bits.push(Number(bit(number, n))); };
  push(text.length, wide ? 16 : 8);
  text.forEach((byte) => push(byte, 8));
  const capacity = dataBytes(version) * 8;
  for (let n = 0; n < 4 && bits.length < capacity; n++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const out = [];
  for (let n = 0; n < bits.length; n += 8) out.push(Number.parseInt(bits.slice(n, n + 8).join(""), 2));
  for (let n = 0; out.length < capacity / 8; n++) out.push(n % 2 ? 0x11 : 0xec);
  return out;
}

/** Split into blocks, add error correction and weave the blocks together. */
function weave(data, version) {
  const blocks = BLOCKS[version], ec = EC_BYTES[version], raw = rawBytes(version);
  const short = blocks - (raw % blocks), size = Math.floor(raw / blocks) - ec;
  const parts = [], checks = [];
  for (let n = 0, from = 0; n < blocks; n++) {
    const part = data.slice(from, from += size + (n < short ? 0 : 1));
    parts.push(part);
    checks.push(correction(part, ec));
  }
  const out = [];
  for (const group of [parts, checks]) {
    for (let k = 0; k <= Math.max(size, ec); k++) group.forEach((part) => { if (k < part.length) out.push(part[k]); });
  }
  return out;
}

/** How hard a pattern is to read; lower is better. Input: rows of booleans. */
function penalty(rows) {
  const size = rows.length;
  const lines = [...rows, ...rows.map((_, x) => rows.map((row) => row[x]))].map((line) => line.map(Number).join(""));
  let total = 0;
  for (const line of lines) {
    for (const run of line.match(/0{5,}|1{5,}/g) ?? []) total += run.length - 2;
    total += 40 * ((line.match(/(?=10111010000)/g)?.length ?? 0) + (line.match(/(?=00001011101)/g)?.length ?? 0));
  }
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      if (rows[y][x] === rows[y - 1][x] && rows[y][x] === rows[y][x - 1] && rows[y][x] === rows[y - 1][x - 1]) total += 3;
    }
  }
  const dark = rows.flat().filter(Boolean).length / (size * size);
  return total + 10 * Math.floor(Math.abs(dark - 0.5) * 20);
}

/** The fixed parts of a version. Output: {rows, fixed}, both size x size. */
function frame(version) {
  const size = version * 4 + 17;
  const rows = Array.from({ length: size }, () => new Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    rows[y][x] = dark;
    fixed[y][x] = true;
  };
  for (let n = 0; n < size; n++) { set(6, n, n % 2 === 0); set(n, 6, n % 2 === 0); }
  const square = (cx, cy, reach, light) => {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  };
  const places = alignment(version), last = places.length - 1;
  places.forEach((x, i) => places.forEach((y, k) => {
    if (!((i === 0 && (k === 0 || k === last)) || (i === last && k === 0))) square(x, y, 2, [1]);
  }));
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4, [2, 4]);
  if (version >= 7) {
    let rest = version;
    for (let n = 0; n < 12; n++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25);
    const code = (version << 12) | rest;
    for (let n = 0; n < 18; n++) {
      const a = size - 11 + (n % 3), b = Math.floor(n / 3);
      set(a, b, bit(code, n));
      set(b, a, bit(code, n));
    }
  }
  return { rows, fixed, set, size };
}

/** Write which mask was used, twice, as the standard asks. */
function writeFormat(set, size, mask) {
  const data = (1 << 3) | mask; // 1 is the lowest level of error correction
  let rest = data;
  for (let n = 0; n < 10; n++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const code = ((data << 10) | rest) ^ 0x5412;
  for (let n = 0; n < 15; n++) {
    const dark = bit(code, n);
    if (n < 6) set(8, n, dark); else if (n < 8) set(8, n + 1, dark); else if (n === 8) set(7, 8, dark); else set(14 - n, 8, dark);
    if (n < 8) set(size - 1 - n, 8, dark); else set(8, size - 15 + n, dark);
  }
  set(8, size - 8, true);
}

/**
 * Make a QR code.
 * Inputs: text; forced - a mask number, only for tests.
 * Output: rows of booleans, true for dark, or null when the text is too long.
 */
export function makeQr(text, forced = null) {
  const bytes = [...new TextEncoder().encode(text)];
  let version = 1;
  while (version <= MAX_VERSION && dataBytes(version) * 8 < 4 + (version >= 10 ? 16 : 8) + bytes.length * 8) version++;
  if (version > MAX_VERSION) return null;
  const code = weave(pad(bytes, version), version);
  const { rows, fixed, set, size } = frame(version);
  writeFormat(set, size, 0); // reserves the places; the real one follows
  let n = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // the timing column is skipped
    for (let step = 0; step < size; step++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (!fixed[y][x] && n < code.length * 8) { rows[y][x] = bit(code[n >>> 3], 7 - (n & 7)); n++; }
      }
    }
  }
  const masked = (mask) => {
    writeFormat(set, size, mask);
    return rows.map((row, y) => row.map((dark, x) => (fixed[y][x] ? dark : dark !== MASKS[mask](x, y))));
  };
  if (forced !== null) return masked(forced);
  return MASKS.map((_, mask) => masked(mask)).reduce((a, b) => (penalty(b) < penalty(a) ? b : a));
}

/** Path for an SVG with one unit per square and the blank edge of four. Output: {path, size}. */
export function qrPath(rows) {
  const path = rows.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join("");
  return { path, size: rows.length + 8 };
}
