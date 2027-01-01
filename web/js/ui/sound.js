// File: sound.js
// Purpose: Short, quiet tones made by the browser itself, so there are no sound
//          files. Silent until a player switches sounds on.
// Author: Colile

import { loadSound, openStore } from "./storage.js";

const LOUDNESS = 0.08; // 1 is full volume
const TUNES = { // [pitch in hertz, length in seconds] for each note
  move: [[262, 0.06]],
  score: [[523, 0.07], [784, 0.12]],
  won: [[523, 0.1], [659, 0.1], [784, 0.22]],
  lost: [[392, 0.14], [294, 0.24]],
  drew: [[392, 0.12], [392, 0.2]],
};
const store = openStore();
let player = null;

/** Play a tune when sounds are on. Input: kind - a name in TUNES. */
export function playSound(kind) {
  if (!loadSound(store) || !window.AudioContext) return;
  player ??= new AudioContext();
  player.resume().catch(() => {}); // a phone pauses it in the background
  let at = player.currentTime;
  for (const [pitch, length] of TUNES[kind]) {
    const note = player.createOscillator(), volume = player.createGain();
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(LOUDNESS, at);
    volume.gain.exponentialRampToValueAtTime(0.0001, at + length); // fades, so it does not click
    note.connect(volume).connect(player.destination);
    note.start(at);
    note.stop(at + length);
    at += length;
  }
}
