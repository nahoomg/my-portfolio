// Forms are what the pins can become.
//
// Each form is painted with ordinary 2D-canvas calls, where one unit is one pin
// and (0, 0) is the middle of the field. Instead of a colour, `ink(height, shade)`
// picks how far the pins rise and what their tops look like:
//   height  -4 (pressed in) … 12 (tall)
//   shade    0 floor colour · 1 raised colour · 2 the third colour
//
// A project can use any of these three ways:
//   form: 'star'                      a built-in from FORMS below
//   form: { icon: 'M12 2L3 22h18z' }  any 24×24 SVG icon path
//   form: { text: 'AI' }              letters

export const MIN_H = -4;
export const MAX_H = 12;

const TAU = Math.PI * 2;

const ADDIS = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Addis_Ababa', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export const addisTime = () => ADDIS.format(new Date()).split(':');

export const encode = (height, shade = 1, img = 0) => {
  const r = Math.round(((height - MIN_H) / (MAX_H - MIN_H)) * 255);
  return `rgb(${r},${Math.round(shade * 127)},${Math.round(img * 255)})`;
};

const box = (c, x, y, w, h, r = 0) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};

const poly = (c, points) => {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};

const starPoints = (r, inner = 0.42, cx = 0, cy = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * inner : r;
    return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
  });

const wrap = (t, period) => (t % period) / period;
const clamp01 = (v) => Math.min(1, Math.max(0, v));

export const text = (str, { width = 112, height = 30, h = 6, shade = 1, fps, ripple } = {}) => ({
  box: [width, height],
  fps,
  ripple,
  paint(c, ink) {
    c.fillStyle = ink(h, shade);
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = "900 expanded 100px 'Archivo Variable', Arial, sans-serif";
    const m = c.measureText(str);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    if (!w || !tall) return;
    const s = Math.min(width / w, height / tall);
    const sx = Math.min(width / w, s * 1.25); // allow a little extra stretch to fill the line
    c.scale(sx, s);
    c.fillText(str, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - tall / 2);
  },
});

export const icon = (d, { size = 46, viewBox = 24, h = 6, shade = 1, slope = 0.5 } = {}) => ({
  box: [size, size],
  slope,
  paint(c, ink) {
    c.fillStyle = ink(h, shade);
    c.scale(size / viewBox, size / viewBox);
    c.translate(-viewBox / 2, -viewBox / 2);
    c.fill(new Path2D(d), 'evenodd');
  },
});

// "ሰላም" (selam, hello), traced from Noto Sans Ethiopic Black so no font has to load.
const SELAM =
  'M24 -55V-76H42V-55ZM8 0V-35Q8 -42 10 -48Q13 -53 19 -56Q25 -59 34 -59Q46 -59 53 -53Q59 -47 59 -35V0H41V-33Q41 -39 39 -41Q38 -44 34 -44Q29 -44 27 -41Q26 -39 26 -33V0ZM112 0 99 -44Q96 -43 94 -40Q91 -37 90 -32Q88 -27 87 -18H70Q72 -27 74 -34Q76 -41 79 -45Q82 -50 86 -53Q90 -55 95 -57L90 -71H109L131 0ZM157 -24Q147 -24 141 -29Q135 -35 135 -45Q135 -53 138 -59Q142 -65 149 -68Q156 -71 166 -71H212Q220 -71 225 -69Q230 -67 233 -63Q235 -58 235 -53Q235 -48 233 -43Q231 -39 227 -36Q222 -34 215 -34H191V-58H183V-34Q178 -30 172 -27Q165 -24 157 -24ZM148 0 165 -34H183L168 0ZM160 -38Q161 -38 163 -38Q164 -39 165 -39V-58H165Q159 -58 156 -55Q153 -52 153 -46Q153 -42 155 -40Q157 -38 160 -38ZM209 -47H211Q214 -47 215 -48Q217 -49 217 -50Q218 -52 218 -53Q218 -54 217 -55Q217 -56 215 -57Q214 -58 211 -58H209Z';

export const FORMS = {
  flat: { box: [60, 40], paint() {} },

  selam: {
    box: [92, 31],
    paint(c, ink) {
      c.fillStyle = ink(6, 1);
      const s = 92 / 228;
      c.scale(s, s);
      c.translate(-121.5, 38);
      c.fill(new Path2D(SELAM), 'evenodd');
    },
  },

  // The time in Addis Ababa, one block of digits per glance.
  clock: {
    box: [104, 32],
    fps: 1,
    live: true,
    paint(c, ink) {
      const [hh, mm] = addisTime();
      c.font = "900 expanded 42px 'Archivo Variable', Arial, sans-serif";
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      c.fillStyle = ink(6, 1);
      [...hh, ...mm].forEach((d, i) => {
        const w = c.measureText(d).width;
        c.save();
        c.translate([-40, -17, 17, 40][i], 15);
        c.scale(Math.min(1, 22 / w), 1);
        c.fillText(d, 0, 0);
        c.restore();
      });
      c.fillStyle = ink(new Date().getSeconds() % 2 ? 2.5 : 8, 2);
      box(c, -2.5, -9, 5, 5);
      box(c, -2.5, 5, 5, 5);
    },
  },

  smile: {
    box: [54, 54],
    paint(c, ink) {
      c.fillStyle = ink(4, 1);
      c.beginPath();
      c.arc(0, 0, 26, 0, TAU);
      c.fill();
      c.fillStyle = ink(9, 2);
      box(c, -12, -11, 6, 9);
      box(c, 6, -11, 6, 9);
      c.strokeStyle = ink(9, 2);
      c.lineWidth = 5;
      c.beginPath();
      c.arc(0, 2, 14, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    },
  },

  // --- objects -------------------------------------------------------------
  play: {
    box: [58, 42],
    paint(c, ink) {
      c.fillStyle = ink(4, 1);
      box(c, -29, -21, 58, 42, 11);
      c.fillStyle = ink(9, 2);
      poly(c, [[-8, -11.5], [13, 0], [-8, 11.5]]);
    },
  },

  star: {
    box: [54, 52],
    slope: 0.85,
    paint(c, ink) {
      c.fillStyle = ink(11, 1);
      poly(c, starPoints(28, 0.44, 0, 2));
    },
  },

  plane: {
    box: [56, 46],
    paint(c, ink) {
      // three folds of a paper plane, each at its own height
      c.fillStyle = ink(3, 1);
      poly(c, [[-28, -1], [28, -23], [-8, 7]]);
      c.fillStyle = ink(9, 1);
      poly(c, [[-8, 7], [28, -23], [15, 22]]);
      c.fillStyle = ink(6, 2);
      poly(c, [[-13, 5.5], [28, -23], [-7, 9], [-9, 22]]);
    },
  },

  search: {
    box: [46, 46],
    paint(c, ink) {
      c.fillStyle = ink(2, 1);
      c.beginPath();
      c.arc(-5, -5, 13, 0, TAU);
      c.fill();
      c.strokeStyle = ink(8, 1);
      c.lineWidth = 6;
      c.beginPath();
      c.arc(-5, -5, 15, 0, TAU);
      c.stroke();
      c.strokeStyle = ink(8, 2);
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(8.5, 8.5);
      c.lineTo(20, 20);
      c.stroke();
    },
  },

  lock: {
    box: [40, 50],
    paint(c, ink) {
      c.strokeStyle = ink(5, 1);
      c.lineWidth = 6;
      c.beginPath();
      c.arc(0, -10, 11, Math.PI, 0);
      c.lineTo(11, 4);
      c.moveTo(-11, -10);
      c.lineTo(-11, 4);
      c.stroke();
      c.fillStyle = ink(9, 1);
      box(c, -19, -2, 38, 27, 5);
      c.fillStyle = ink(3, 2);
      c.beginPath();
      c.arc(0, 8, 4, 0, TAU);
      c.fill();
      box(c, -1.6, 8, 3.2, 10);
    },
  },

  cart: {
    box: [54, 46],
    paint(c, ink) {
      c.strokeStyle = ink(6, 1);
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-27, -19);
      c.lineTo(-19, -19);
      c.lineTo(-11, 11);
      c.lineTo(19, 11);
      c.stroke();
      c.fillStyle = ink(9, 1);
      poly(c, [[-16, -13], [26, -13], [20, 6], [-11, 6]]);
      c.fillStyle = ink(6, 2);
      for (const x of [-7, 15]) {
        c.beginPath();
        c.arc(x, 19, 4, 0, TAU);
        c.fill();
      }
    },
  },

  card: {
    box: [62, 40],
    paint(c, ink) {
      c.fillStyle = ink(5, 1);
      box(c, -31, -20, 62, 40, 5);
      c.fillStyle = ink(2, 2);
      c.fillRect(-31, -12, 62, 7);
      c.fillStyle = ink(8, 2);
      box(c, -25, 6, 12, 8, 1);
    },
  },

  // --- things that keep moving --------------------------------------------
  // `fps` is how often the drawing is refreshed; the pins' springs fill in the rest.
  lines: {
    box: [62, 44],
    fps: 20,
    paint(c, ink, t) {
      const rows = [0.92, 0.7, 1, 0.55, 0.84];
      const total = rows.reduce((a, b) => a + b);
      let typed = Math.min(1, wrap(t + 1.6, 7) * 1.35) * total;
      rows.forEach((len, i) => {
        const done = Math.min(len, Math.max(0, typed));
        typed -= len;
        const y = -20 + i * 9;
        const w = done * 60;
        if (w > 0.5) {
          c.fillStyle = ink(5, 1);
          c.fillRect(-31, y, w, 5);
        }
        if (done > 0 && done < len) {
          c.fillStyle = ink(9, 2);
          c.fillRect(-31 + w, y - 1, 3, 7);
        }
      });
    },
  },

  wave: {
    box: [70, 40],
    fps: 24,
    paint(c, ink, t) {
      for (let i = 0; i < 18; i++) {
        const x = -35 + i * 4;
        const env = Math.sin(((i + 0.5) / 18) * Math.PI);
        const a = Math.abs(Math.sin(t * 2.1 + i * 0.9) * 0.6 + Math.sin(t * 3.7 - i * 1.7) * 0.4);
        const k = env * (0.22 + 0.78 * a);
        c.fillStyle = ink(2 + k * 9, i === 9 ? 2 : 1);
        c.fillRect(x, -k * 20, 2, k * 40);
      }
    },
  },

  picture: {
    box: [62, 44],
    paint(c, ink) {
      c.fillStyle = ink(2, 1);
      box(c, -31, -22, 62, 44, 4);
      c.fillStyle = ink(8, 2);
      c.beginPath();
      c.arc(15, -9, 5.5, 0, TAU);
      c.fill();
      // two peaks, one standing in front of the other
      c.fillStyle = ink(5, 1);
      poly(c, [[-4, 19], [11, -1], [27, 19]]);
      c.fillStyle = ink(9, 1);
      poly(c, [[-27, 19], [-9, -13], [9, 19]]);
    },
  },

  timeline: {
    box: [78, 40],
    fps: 24,
    paint(c, ink, t) {
      const tracks = [
        [[0, 18], [20, 30], [52, 26]],
        [[6, 24], [32, 14], [48, 22]],
        [[0, 40], [42, 36]],
      ];
      const head = -39 + wrap(t, 9) * 78;
      tracks.forEach((clips, row) => {
        clips.forEach(([start, len]) => {
          const x = -39 + start;
          const live = head >= x && head <= x + len;
          c.fillStyle = ink(live ? 7 : 3, 1);
          box(c, x, -18 + row * 13, len, 10, 1.5);
        });
      });
      c.fillStyle = ink(11, 2);
      c.fillRect(Math.round(head) - 1, -20, 2, 40);
    },
  },

  posters: {
    box: [66, 44],
    fps: 12,
    paint(c, ink, t) {
      const pick = Math.floor(t / 1.1) * 7;
      for (let i = 0; i < 10; i++) {
        const x = -33 + (i % 5) * 13.5;
        const y = -21 + Math.floor(i / 5) * 22;
        const on = pick % 10 === i;
        c.fillStyle = ink(on ? 9 : 3, on ? 2 : 1);
        box(c, x, y, 12, 20, 1);
      }
    },
  },

  stars: {
    box: [84, 18],
    slope: 0.5,
    fps: 12,
    paint(c, ink, t) {
      const filled = Math.min(5, Math.floor(wrap(t, 6) * 8));
      for (let i = 0; i < 5; i++) {
        c.fillStyle = i < filled ? ink(8, 2) : ink(3, 1);
        poly(c, starPoints(9.5, 0.46, -34 + i * 17, 0.6));
      }
    },
  },

  chat: {
    box: [62, 46],
    fps: 24,
    paint(c, ink, t) {
      c.fillStyle = ink(4, 1);
      box(c, -31, -23, 42, 19, 6);
      poly(c, [[-27, -8], [-19, -5], [-29, 2]]);
      c.fillStyle = ink(6, 1);
      box(c, -9, 1, 40, 19, 6);
      poly(c, [[19, 17], [27, 14], [30, 25]]);
      for (let i = 0; i < 3; i++) {
        const k = clamp01(Math.sin(t * 4 - i * 0.9));
        c.fillStyle = ink(5 + k * 7, 2);
        box(c, 0 + i * 9.5, 8, 5, 5, 2.5);
      }
    },
  },
};

// A picture projected onto the pin tops at full resolution. `relief` raises each
// pin by brightness, so a photo becomes a sculpture of itself.
export const image = (src, { width = 88, relief = 0, gray = false, lift = 1.5 } = {}) => ({
  key: `image:${src}:${relief}`,
  box: [width, width],
  gray,
  async load() {
    if (this.img) return;
    const img = new Image();
    img.src = src;
    await img.decode();
    // Rasterise first: SVGs can't be uploaded as textures directly.
    const nw = img.naturalWidth || 1024;
    const nh = img.naturalHeight || nw;
    const k = Math.min(relief ? 1024 / nw : 1, 2048 / nw, 2048 / nh);
    this.img = document.createElement('canvas');
    this.img.width = Math.round(nw * k);
    this.img.height = Math.round(nh * k);
    this.img.getContext('2d').drawImage(img, 0, 0, this.img.width, this.img.height);
    const ratio = nh / nw;
    // Keep tall pictures inside the field.
    const w = Math.min(width, 64 / ratio);
    this.box = [Math.round(w / 2) * 2, Math.round((w * ratio) / 2) * 2];
    if (relief) {
      const [bw, bh] = this.box;
      const cv = document.createElement('canvas');
      cv.width = bw;
      cv.height = bh;
      const c = cv.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0, bw, bh);
      this.pixels = c.getImageData(0, 0, bw, bh).data;
    }
  },
  paint(c, ink) {
    if (!this.img) return;
    const [w, h] = this.box;
    if (!relief) {
      c.fillStyle = ink(lift, 1, 1);
      c.fillRect(-w / 2, -h / 2, w, h);
      return;
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const [r, g, b, a] = this.pixels.subarray(i, i + 4);
        if (a < 90) continue;
        const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
        c.fillStyle = ink(1 + lum * relief, 1, 1);
        c.fillRect(x - w / 2, y - h / 2, 1, 1);
      }
    }
  },
});

const cache = new Map();

export const resolveForm = (spec) => {
  if (!spec) return FORMS.flat;
  if (typeof spec === 'string') return FORMS[spec] ?? FORMS.flat;
  if (spec.paint || spec.fill) return spec;
  const key = JSON.stringify(spec);
  if (!cache.has(key)) {
    let form = FORMS.flat;
    if (spec.icon) form = icon(spec.icon, spec);
    else if (spec.text) form = text(spec.text, { width: 70, height: 40, ...spec });
    else if (spec.image) form = image(spec.image, spec);
    cache.set(key, form);
  }
  return cache.get(key);
};
