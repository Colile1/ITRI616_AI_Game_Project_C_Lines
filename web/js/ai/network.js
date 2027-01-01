// File: network.js
// Purpose: Run the trained residual network in plain JavaScript. The model file
//          is written by scripts/web_export_format.py.
// Author: Colile

const MAGIC = "CLN1";
const relu = (values) => { for (let n = 0; n < values.length; n++) if (values[n] < 0) values[n] = 0; return values; };

/**
 * Read a model file.
 * Input: buffer - ArrayBuffer of a .bin model.
 * Output: {boardSize, layers} with float weights, keyed by layer name.
 * Raises: Error when the file is not a C_lines model.
 */
export function parseModel(buffer) {
  const magic = String.fromCharCode(...new Uint8Array(buffer, 0, 4));
  if (magic !== MAGIC) throw new Error("This file is not a C_lines model");
  const headerBytes = new DataView(buffer).getUint32(4, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, headerBytes)));
  const base = 8 + headerBytes;
  const layers = {};
  for (const { name, shape, offset } of header.layers) {
    const outputs = shape[0];
    const perOutput = shape.slice(1).reduce((a, b) => a * b, 1);
    const scale = new Float32Array(buffer, base + offset, outputs);
    const bias = new Float32Array(buffer, base + offset + 4 * outputs, outputs);
    const ints = new Int8Array(buffer, base + offset + 8 * outputs, outputs * perOutput);
    const weight = new Float32Array(ints.length);
    for (let n = 0; n < ints.length; n++) weight[n] = ints[n] * scale[Math.floor(n / perOutput)];
    layers[name] = { shape, weight, bias };
  }
  return { boardSize: header.boardSize, layers };
}

/** How many input planes a network was trained with. */
export const inputPlanes = ({ layers }) => layers.stem.shape[1];

/** Copy planes into a grid with a one-cell zero border, so 3x3 filters need no edge checks. */
function pad(input, channels, size) {
  const wide = size + 2;
  const out = new Float32Array(channels * wide * wide);
  for (let ch = 0; ch < channels; ch++) {
    for (let row = 0; row < size; row++) {
      const from = (ch * size + row) * size;
      out.set(input.subarray(from, from + size), (ch * wide + row + 1) * wide + 1);
    }
  }
  return out;
}

/** 3x3 convolution with zero padding. Output: Float32Array of outputs * size * size. */
function conv3(input, { shape, weight, bias }, size) {
  const [outputs, inputs] = shape;
  const wide = size + 2, area = size * size;
  const padded = pad(input, inputs, size);
  // ReLU leaves many channels entirely zero; skipping them changes nothing.
  const active = [];
  for (let i = 0; i < inputs; i++) {
    if (input.subarray(i * area, (i + 1) * area).some((v) => v !== 0)) active.push(i);
  }
  const out = new Float32Array(outputs * area);
  for (let o = 0; o < outputs; o++) {
    const sum = out.subarray(o * area, (o + 1) * area).fill(bias[o]);
    for (const i of active) {
      const w = (o * inputs + i) * 9;
      const w0 = weight[w], w1 = weight[w + 1], w2 = weight[w + 2];
      const w3 = weight[w + 3], w4 = weight[w + 4], w5 = weight[w + 5];
      const w6 = weight[w + 6], w7 = weight[w + 7], w8 = weight[w + 8];
      for (let row = 0, cell = 0; row < size; row++) {
        let a = (i * wide + row) * wide, b = a + wide, c = b + wide;
        for (let col = 0; col < size; col++, a++, b++, c++, cell++) {
          sum[cell] += w0 * padded[a] + w1 * padded[a + 1] + w2 * padded[a + 2]
            + w3 * padded[b] + w4 * padded[b + 1] + w5 * padded[b + 2]
            + w6 * padded[c] + w7 * padded[c + 1] + w8 * padded[c + 2];
        }
      }
    }
  }
  return out;
}

/** 1x1 convolution: a weighted mix of channels at every cell. */
function conv1(input, { shape, weight, bias }, area) {
  const [outputs, inputs] = shape;
  const out = new Float32Array(outputs * area);
  for (let o = 0; o < outputs; o++) {
    const sum = out.subarray(o * area, (o + 1) * area).fill(bias[o]);
    for (let i = 0; i < inputs; i++) {
      const w = weight[o * inputs + i];
      for (let cell = 0; cell < area; cell++) sum[cell] += w * input[i * area + cell];
    }
  }
  return out;
}

/** Fully connected layer. */
function dense(input, { shape, weight, bias }) {
  const [outputs, inputs] = shape;
  const out = new Float32Array(outputs);
  for (let o = 0; o < outputs; o++) {
    let sum = bias[o];
    for (let i = 0, w = o * inputs; i < inputs; i++, w++) sum += weight[w] * input[i];
    out[o] = sum;
  }
  return out;
}

/**
 * Value of every move for the player to move.
 * Inputs: model from parseModel; planes from encode().
 * Output: Float32Array, one value per cell (occupied cells are not masked).
 */
export function forward({ boardSize, layers }, planes) {
  let x = relu(conv3(planes, layers.stem, boardSize));
  for (let n = 0; layers[`block${n}.a`]; n++) {
    const inner = relu(conv3(x, layers[`block${n}.a`], boardSize));
    const change = conv3(inner, layers[`block${n}.b`], boardSize);
    for (let k = 0; k < x.length; k++) change[k] += x[k];
    x = relu(change);
  }
  x = relu(conv1(x, layers["head.conv"], boardSize * boardSize));
  return dense(relu(dense(x, layers["head.fc1"])), layers["head.fc2"]);
}
