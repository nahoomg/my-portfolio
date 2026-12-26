import { resolveTone, TONES } from './tones';

// The director knows every shot on the page and which one the reader is at. It
// sets the page tone and tells the 3D field what to become. It works without
// WebGL too: the page still changes tone, just without the pins.

const shots = new Set();
let world = null;
let dark = false;
let active = null;

const start = (s) => {
  const lead = s.kind === 'stage' ? 0.4 : 0.55;
  return s.el.getBoundingClientRect().top - window.innerHeight * lead;
};

const apply = (from) => {
  if (!active) return;
  const tone = resolveTone(active.shot.tone, dark);
  document.documentElement.dataset.tone = tone;
  document.documentElement.dataset.shot = active.kind;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', TONES[tone].floor);
  world?.show(active.shot, tone, { from });
};

export const update = () => {
  let best = null;
  let bestTop = -Infinity;
  let first = null;
  let firstTop = Infinity;
  for (const s of shots) {
    const top = start(s);
    if (top <= 0 && top > bestTop) [best, bestTop] = [s, top];
    if (top < firstTop) [first, firstTop] = [s, top];
  }
  const next = best ?? first;
  if (!next || next === active) return;
  active?.onChange?.(false);
  active = next;
  active.onChange?.(true);
  apply();
};

export const register = (entry) => {
  shots.add(entry);
  return () => {
    shots.delete(entry);
    if (active === entry) active = null;
  };
};

export const setWorld = (w) => {
  world = w;
  if (w) apply();
};

export const getWorld = () => world;

export const setDark = (value, from) => {
  dark = value;
  apply(from);
};
