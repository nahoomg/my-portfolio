import { getWorld } from '../world/director';

// A step sequencer. Raised blocks are notes; the bar that sweeps across plays them.
// Notes follow a five-note scale used in Ethiopian music (tizita, in its minor form).
const SCALE = [0, 2, 3, 7, 8];
const ROOT = 220; // A3
const NOTES = 8;
const STEP = 60 / 104 / 2; // seconds, eighth notes at 104 bpm

const frequency = (row) => {
  const up = NOTES - 1 - row;
  return ROOT * 2 ** (Math.floor(up / SCALE.length) + SCALE[up % SCALE.length] / 12);
};

const freshPattern = (steps) => {
  const on = new Set();
  let row = 4;
  for (let s = 0; s < steps; s++) {
    if (s % 4 && Math.random() < 0.35) continue; // leave gaps, but keep the beat
    row = Math.min(NOTES - 1, Math.max(0, row + Math.round(Math.random() * 4 - 2)));
    on.add(`${s},${row}`);
    if (s % 8 === 0) on.add(`${s},${NOTES - 1}`);
  }
  return on;
};

export default function createMusic({ tall, onChange }) {
  const steps = tall ? 8 : 16;
  const size = tall ? 8 : 7;
  const W = steps * size;
  const H = NOTES * size;
  let on = freshPattern(steps);
  let ctx = null;
  let out = null;
  let timer = 0;
  let next = 0; // next step to schedule, and when
  let nextAt = 0;
  let heard = []; // steps already scheduled: [time, step]
  let brush = null;

  const pluck = (row, at) => {
    const f = frequency(row);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.22, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, at + 0.9);
    gain.connect(out);
    for (const [type, ratio, level] of [['triangle', 1, 1], ['sine', 2, 0.35]]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = f * ratio;
      g.gain.value = level;
      osc.connect(g).connect(gain);
      osc.start(at);
      osc.stop(at + 1);
    }
  };

  const schedule = () => {
    // Queue notes slightly early on the audio clock, so timing never depends on frames.
    while (nextAt < ctx.currentTime + 0.12) {
      for (let row = 0; row < NOTES; row++) if (on.has(`${next},${row}`)) pluck(row, nextAt);
      heard.push([nextAt, next]);
      next = (next + 1) % steps;
      nextAt += STEP;
    }
    heard = heard.slice(-4);
  };

  const current = () => {
    if (!timer) return -1;
    let s = -1;
    for (const [at, step] of heard) if (at <= ctx.currentTime) s = step;
    return s;
  };

  const stop = () => {
    clearInterval(timer);
    timer = 0;
    heard = [];
    onChange({ playing: false });
  };

  const play = async () => {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      const echo = ctx.createDelay();
      const back = ctx.createGain();
      echo.delayTime.value = STEP * 1.5;
      back.gain.value = 0.28;
      out.connect(ctx.destination);
      out.connect(echo).connect(back).connect(echo);
      back.connect(ctx.destination);
    }
    await ctx.resume();
    if (timer) return;
    next = 0;
    nextAt = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 30);
    schedule();
    onChange({ playing: true });
  };

  const at = (e) => {
    const p = getWorld()?.toForm(e.clientX, e.clientY);
    if (!p) return null;
    const s = Math.floor((p[0] + W / 2) / size);
    const row = Math.floor((p[1] + H / 2) / size);
    return s >= 0 && s < steps && row >= 0 && row < NOTES ? `${s},${row}` : null;
  };

  return {
    form: {
      box: [W, H],
      fps: 30,
      live: true,
      paint(c, ink) {
        const now = current();
        for (let s = 0; s < steps; s++) {
          for (let row = 0; row < NOTES; row++) {
            const note = on.has(`${s},${row}`);
            const lit = s === now;
            c.fillStyle = ink(note ? (lit ? 11 : 5) : lit ? 2.6 : 1.2, note ? 2 : 1);
            c.fillRect(-W / 2 + s * size + 1, -H / 2 + row * size + 1, size - 1, size - 1);
          }
        }
      },
    },
    down(e) {
      const cell = at(e);
      if (!cell) return;
      brush = !on.has(cell); // dragging keeps doing whatever the first block did
      this.move(e);
    },
    move(e) {
      if (brush === null) return;
      const cell = at(e);
      if (!cell || on.has(cell) === brush) return;
      if (brush) on.add(cell);
      else on.delete(cell);
      if (brush && ctx && !timer) pluck(Number(cell.split(',')[1]), ctx.currentTime);
    },
    up() {
      brush = null;
    },
    toggle: () => (timer ? stop() : play()),
    shuffle() {
      on = freshPattern(steps);
    },
    clear() {
      on = new Set();
    },
    hide() {
      stop();
      ctx?.close();
      ctx = null;
    },
  };
}
