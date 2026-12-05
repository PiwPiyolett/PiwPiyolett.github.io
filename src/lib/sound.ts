"use client";

import { create } from "zustand";

/**
 * Tiny synthesized sound kit (Web Audio, no audio files to download):
 *   hover  – a soft high tick
 *   click  – a two-tone blip
 *   ambient – a low, slowly breathing drone ("the network humming")
 * Off by default; the choice is remembered. Browsers only allow audio after a user gesture,
 * which the toggle click itself provides.
 */
const KEY = "ariqo:sound";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let drone: { stop: () => void } | null = null;
let lastHover = 0;
let lastStamp = 0;

function ensureCtx() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.7;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(freq: number, dur: number, gain: number, type: OscillatorType = "sine", at = 0) {
  const c = ensureCtx();
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function startDrone() {
  const c = ensureCtx();
  const out = c.createGain();
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.05, c.currentTime + 2.5);
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 380;
  filter.Q.value = 6;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.08;
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(filter.frequency);
  const oscs = [55, 55.4, 82.4].map((f) => {
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.value = f;
    o.connect(filter);
    o.start();
    return o;
  });
  filter.connect(out).connect(master!);
  lfo.start();
  return {
    stop: () => {
      const t = c.currentTime;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      out.gain.linearRampToValueAtTime(0, t + 0.8);
      setTimeout(() => {
        oscs.forEach((o) => o.stop());
        lfo.stop();
      }, 900);
    },
  };
}

type SoundState = { on: boolean; toggle: () => void; hydrate: () => void };

export const useSound = create<SoundState>((set, get) => ({
  on: false,
  toggle: () => {
    const on = !get().on;
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch {}
    if (on) {
      drone ??= startDrone();
      blip(880, 0.12, 0.08);
      blip(1320, 0.14, 0.06, "sine", 0.07);
    } else {
      drone?.stop();
      drone = null;
    }
    set({ on });
  },
  // remember the preference, but audio itself waits for the next user gesture
  hydrate: () => {
    let saved = false;
    try {
      saved = localStorage.getItem(KEY) === "1";
    } catch {}
    if (!saved) return;
    set({ on: true });
    const resume = () => {
      if (useSound.getState().on) drone ??= startDrone();
      window.removeEventListener("pointerdown", resume);
      window.removeEventListener("keydown", resume);
    };
    window.addEventListener("pointerdown", resume, { once: true });
    window.addEventListener("keydown", resume, { once: true });
  },
}));

/** A blade "shhk": a burst of noise swept down through a band-pass filter (+ a thump for the big one). */
function slashSound(big: boolean) {
  const c = ensureCtx();
  const t = c.currentTime;
  const dur = big ? 0.5 : 0.22;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(big ? 5200 : 7000, t);
  bp.frequency.exponentialRampToValueAtTime(big ? 500 : 1400, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(big ? 0.35 : 0.18, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp).connect(g).connect(master!);
  src.start(t);
  if (big) blip(90, 0.45, 0.25, "sine");
}

export const sfx = {
  slash(big: boolean) {
    if (!useSound.getState().on || !ctx) return;
    slashSound(big);
  },
  hover() {
    if (!useSound.getState().on || !ctx) return;
    const now = performance.now();
    if (now - lastHover < 70) return; // don't machine-gun when sweeping across a list
    lastHover = now;
    blip(1800, 0.05, 0.025, "triangle");
  },
  /** A rubber stamp landing: a low thud plus a short papery knock. */
  stamp() {
    if (!useSound.getState().on || !ctx) return;
    const now = performance.now();
    if (now - lastStamp < 60) return;
    lastStamp = now;
    blip(150, 0.16, 0.2, "sine");
    blip(520, 0.05, 0.05, "triangle", 0.005);
  },
  click() {
    if (!useSound.getState().on) return;
    blip(620, 0.09, 0.07, "square");
    blip(930, 0.11, 0.05, "sine", 0.05);
  },
};
