import {
  WebGLRenderer, Scene, PerspectiveCamera, InstancedBufferGeometry, InstancedBufferAttribute,
  BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, DataTexture, Texture, RGBAFormat, FloatType,
  NearestFilter, LinearFilter, LinearMipmapLinearFilter, Vector2, Vector3, Plane, Raycaster, Color, SRGBColorSpace,
} from 'three';
import { animate } from 'animejs';
import { TONES, rgb } from './tones';
import { MIN_H, MAX_H, encode, resolveForm, text } from './forms';
import { pinVertex, pinFragment, floorVertex, floorFragment } from './shaders';

const DEG = Math.PI / 180;
const STEP = 1 / 120;
const STIFFNESS = 150;
const DAMPING = 13.5; // a little under critical, so pins overshoot and settle
const WAVE = 620;
const WAVE_DAMPING = 2.4;
const PRESS = 400; // how hard a moving pointer pushes
const DELAY = 0.0085; // seconds per pin of distance as a new form spreads

const MAX_DPR = 2;

// Open-bottomed box: a top and four sides, 10 triangles.
const pinGeometry = () => {
  const p = [];
  const n = [];
  const quad = (a, b, c, d, normal) => {
    for (const v of [a, b, c, a, c, d]) {
      p.push(...v);
      n.push(...normal);
    }
  };
  const l = -0.5;
  const r = 0.5;
  quad([l, 1, r], [r, 1, r], [r, 1, l], [l, 1, l], [0, 1, 0]);
  quad([l, 0, r], [r, 0, r], [r, 1, r], [l, 1, r], [0, 0, 1]);
  quad([r, 0, l], [l, 0, l], [l, 1, l], [r, 1, l], [0, 0, -1]);
  quad([r, 0, r], [r, 0, l], [r, 1, l], [r, 1, r], [1, 0, 0]);
  quad([l, 0, l], [l, 0, r], [l, 1, r], [l, 1, l], [-1, 0, 0]);
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  return g;
};

const toneUniform = (name) => {
  const t = TONES[name];
  return {
    floor: new Vector3(...rgb(t.floor)),
    raised: new Vector3(...rgb(t.raised)),
    side: new Vector3(...rgb(t.side)),
    spot: new Vector3(...rgb(t.spot)),
    shadow: t.shadow,
  };
};

export default class World {
  constructor(canvas, { reduced = false, dark = false } = {}) {
    this.canvas = canvas;
    this.reduced = reduced;
    this.portrait = window.innerWidth / window.innerHeight < 0.85;
    // Phones get a tall field, everything else a wide one.
    [this.cols, this.rows] = this.portrait ? [84, 128] : [140, 92];

    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(24, 1, 1, 1200);

    this.toneName = dark ? 'ink' : 'paper';
    this.shared = {
      uFrom: { value: toneUniform(this.toneName) },
      uTo: { value: toneUniform(this.toneName) },
      uFloodAt: { value: new Vector2() },
      uFlood: { value: 9999 },
    };

    this.buildField();
    this.buildFloor();

    this.cam = { el: 58, az: 0, dist: 300, sx: 0, sy: 0 };
    this.camV = { el: 0, az: 0, dist: 0, sx: 0, sy: 0 };
    this.goal = { ...this.cam };
    this.lean = { x: 0, y: 0, tx: 0, ty: 0 };
    this.pointer = { x: 0, y: 0, cx: 1e4, cz: 1e4, force: 0 };
    this.ray = new Raycaster();
    this.plane = new Plane(new Vector3(0, 1, 0), -2);
    this.hit = new Vector3();

    this.time = 0;
    this.acc = 0;
    this.elapsed = 1e3;
    this.swell = 0;
    this.swellGoal = 0;
    this.form = resolveForm('flat');
    this.dirty = true;
    this.slow = 0;
    this.frames = 0;

    this.onMove = this.onMove.bind(this);
    this.onDown = this.onDown.bind(this);
    this.frame = this.frame.bind(this);
    if (!reduced) {
      window.addEventListener('pointermove', this.onMove, { passive: true });
      window.addEventListener('pointerdown', this.onDown, { passive: true });
    }
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // --- set-up ---------------------------------------------------------------

  buildField() {
    const { cols, rows } = this;
    const n = cols * rows;
    const make = () => new Float32Array(n);
    this.h = make(); this.hv = make(); // height spring
    this.s = make(); this.im = make(); // shade, image weight
    this.r = make(); this.rv = make(); // ripple on top of the height
    this.tH = make(); this.tS = make(); this.tI = make(); // where each pin is heading
    this.nH = make(); this.nS = make(); this.nI = make(); // the form being drawn
    this.delay = make();
    this.calm = make();
    this.blur = make(); this.tmp = make();
    this.state = new Float32Array(n * 4);

    this.tex = new DataTexture(this.state, cols, rows, RGBAFormat, FloatType);
    this.tex.minFilter = this.tex.magFilter = NearestFilter;
    this.tex.needsUpdate = true;

    const g = pinGeometry();
    const cells = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      cells[i * 2] = i % cols;
      cells[i * 2 + 1] = Math.floor(i / cols);
      // Movement dies out towards the border so the field never shows an edge.
      const ex = Math.min(i % cols, cols - 1 - (i % cols));
      const ez = Math.min(cells[i * 2 + 1], rows - 1 - cells[i * 2 + 1]);
      this.calm[i] = Math.min(1, Math.min(ex, ez) / 14);
    }
    g.setAttribute('aCell', new InstancedBufferAttribute(cells, 2));
    g.instanceCount = n;

    this.material = new ShaderMaterial({
      vertexShader: pinVertex,
      fragmentShader: pinFragment,
      defines: { STEPS: this.portrait ? 10 : 16, STEP_LEN: this.portrait ? '0.95' : '0.65' },
      uniforms: {
        ...this.shared,
        uState: { value: this.tex },
        uGrid: { value: new Vector2(cols, rows) },
        uImage: { value: null },
        uImageSize: { value: new Vector2(1, 1) },
        uGray: { value: 0 },
        uLight: { value: new Vector3(-0.62, 0.72, -0.5).normalize() },
      },
    });
    const mesh = new Mesh(g, this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);

    this.pad = document.createElement('canvas');
    this.pad.width = cols;
    this.pad.height = rows;
    this.ctx = this.pad.getContext('2d', { willReadFrequently: true });
    // Forms are drawn 3× larger and sampled at pin centres, so edges stay crisp.
    this.big = document.createElement('canvas');
    this.big.width = cols * 3;
    this.big.height = rows * 3;
    this.bigCtx = this.big.getContext('2d', { willReadFrequently: true });
  }

  buildFloor() {
    // Four panels around the field, never under it: pins can sink below the floor.
    const s = 900;
    const x = this.cols / 2;
    const z = this.rows / 2;
    const p = [];
    const panel = (x0, z0, x1, z1) => p.push(x0, 0, z1, x1, 0, z1, x1, 0, z0, x0, 0, z1, x1, 0, z0, x0, 0, z0);
    panel(-s, -s, s, -z);
    panel(-s, z, s, s);
    panel(-s, -z, -x, z);
    panel(x, -z, s, z);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    const mesh = new Mesh(g, new ShaderMaterial({ vertexShader: floorVertex, fragmentShader: floorFragment, uniforms: this.shared }));
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  // --- what to show ---------------------------------------------------------

  // shot: { form, view: { el, az, w, h, x, y, swell }, … }. w/h are the share of
  // the screen the form may fill; x/y place its centre (-1 … 1).
  async show(shot, tone, { from } = {}) {
    const token = (this.token = {});
    const form = resolveForm(shot.form);
    this.setTone(tone, from);
    if (form.load) {
      try {
        await form.load();
      } catch {
        return; // a missing picture leaves the field as it was
      }
      if (this.token !== token) return;
      this.useImage(form);
    }
    this.shot = shot;
    this.frameShot(form, shot.view);
    this.swellGoal = this.reduced ? 0 : shot.view?.swell ?? 0;
    this.setForm(form, from);
  }

  // Spell something in place of the current form; an empty string brings it back.
  write(str) {
    const base = resolveForm(this.shot?.form);
    const [width, height] = base.box;
    this.setForm(str ? text(str, { width, height }) : base);
  }

  // Lean in while a page change is on its way.
  dive() {
    this.goal.dist *= 0.78;
    this.splash(0, 0, 60, 6);
  }

  setForm(form, from) {
    if (form === this.form) return;
    // Freeze whatever each pin was heading for, then let the new form spread over it.
    this.form = form;
    this.formTime = 0;
    this.nextDraw = form.fps ? 1 / form.fps : Infinity;
    this.draw(0);
    const { cols, rows, delay } = this;
    const [ox, oz] = from ?? [0, 0];
    this.maxDelay = 0;
    for (let i = 0; i < delay.length; i++) {
      const x = (i % cols) - cols / 2 - ox;
      const z = Math.floor(i / cols) - rows / 2 - oz;
      delay[i] = Math.hypot(x, z) * DELAY;
      if (delay[i] > this.maxDelay) this.maxDelay = delay[i];
    }
    this.elapsed = 0;
    if (this.reduced) this.settle();
    this.dirty = true;
  }

  // Paint the current form on a small canvas and read it back as heights.
  draw(t) {
    const { ctx, bigCtx: c, cols, rows, nH, nS, nI, form } = this;
    this.dirty = true;
    if (form.fill) {
      nH.fill(0); nS.fill(0); nI.fill(0);
      form.fill({ height: nH, shade: nS, cols, rows });
      return;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cols * 3, rows * 3);
    c.setTransform(3, 0, 0, 3, (cols * 3) / 2, (rows * 3) / 2);
    c.save();
    const fit = this.fitOf(form);
    c.scale(fit, fit);
    form.paint(c, encode, t);
    c.restore();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cols, rows);
    ctx.drawImage(this.big, 0, 0, cols, rows);
    const px = ctx.getImageData(0, 0, cols, rows).data;
    for (let i = 0, j = 0; i < nH.length; i++, j += 4) {
      if (px[j + 3] < 128) {
        nH[i] = nS[i] = nI[i] = 0;
      } else {
        nH[i] = (px[j] / 255) * (MAX_H - MIN_H) + MIN_H;
        nS[i] = px[j + 1] / 127;
        nI[i] = px[j + 2] / 255;
      }
    }
    if (form.slope) this.slope(form.slope);
  }

  // On the narrow phone field, wide forms are scaled down to fit.
  fitOf(form) {
    return Math.min(1, (this.cols - 14) / form.box[0]);
  }

  // Raise the middle of a shape above its edges (two-pass distance transform).
  slope(k) {
    const { cols, rows, nH, nS, tmp } = this;
    const far = 1e3;
    let max = 1;
    const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 0 : tmp[y * cols + x]);
    for (let i = 0; i < tmp.length; i++) tmp[i] = nS[i] ? far : 0;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (tmp[i]) tmp[i] = Math.min(tmp[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.41, at(x + 1, y - 1) + 1.41);
    }
    for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
      const i = y * cols + x;
      if (!tmp[i]) continue;
      tmp[i] = Math.min(tmp[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.41, at(x - 1, y + 1) + 1.41);
      if (tmp[i] > max) max = tmp[i];
    }
    for (let i = 0; i < tmp.length; i++) if (tmp[i]) nH[i] *= 1 - k + (k * tmp[i]) / max;
  }

  useImage(form) {
    const u = this.material.uniforms;
    if (!form.tex) {
      const tex = new Texture(form.img);
      tex.minFilter = LinearMipmapLinearFilter;
      tex.magFilter = LinearFilter;
      tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      form.tex = tex;
    }
    u.uImage.value = form.tex;
    u.uGray.value = form.gray ? 1 : 0;
    const fit = this.fitOf(form);
    u.uImageSize.value.set(form.box[0] * fit, form.box[1] * fit);
  }

  setTone(name, from) {
    if (name === this.toneName) return;
    const { uFrom, uTo, uFlood, uFloodAt } = this.shared;
    this.flood?.pause();
    if (uFlood.value > 60) uFrom.value = uTo.value;
    uTo.value = toneUniform(name);
    this.toneName = name;
    uFloodAt.value.set(...(from ?? [0, 0]));
    if (this.reduced) {
      uFlood.value = 9999;
      this.dirty = true;
      return;
    }
    uFlood.value = 0;
    const r = { v: 0 };
    this.flood = animate(r, {
      v: 420,
      duration: 1700,
      ease: 'in(2.2)',
      onUpdate: () => {
        uFlood.value = r.v;
        this.dirty = true;
      },
      onComplete: () => {
        uFlood.value = 9999;
      },
    });
  }

  // --- camera ---------------------------------------------------------------

  placeCamera({ el, az, dist, sx, sy }) {
    const e = el * DEG;
    const a = az * DEG;
    const c = this.camera;
    c.position.set(Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist);
    c.up.set(0, 1, 0);
    c.lookAt(0, 0, 0);
    c.updateMatrixWorld();
    c.updateProjectionMatrix();
    // Slide the picture without turning the camera, so forms sit beside the text undistorted.
    c.projectionMatrix.elements[8] = -sx;
    c.projectionMatrix.elements[9] = -sy;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  // Find the distance at which the form fills its share of the screen.
  frameShot(form, view = {}) {
    const p = this.portrait || window.innerWidth < 768;
    const v = { el: 56, az: -14, w: 0.5, h: 0.62, x: 0, y: 0, ...view, ...(p ? { w: 0.86, h: 0.4, x: 0, y: 0.36, ...view.phone } : null) };
    const fit = this.fitOf(form);
    const [bw, bh] = form.box;
    const corners = [];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [0, 5]) {
      corners.push(new Vector3((x * bw * fit) / 2, y, (z * bh * fit) / 2));
    }
    const q = new Vector3();
    const measure = (dist) => {
      this.placeCamera({ el: v.el, az: v.az, dist, sx: 0, sy: 0 });
      let [x0, x1, y0, y1] = [9, -9, 9, -9];
      for (const c of corners) {
        q.copy(c).project(this.camera);
        x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x);
        y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y);
      }
      return { over: Math.max((x1 - x0) / 2 / v.w, (y1 - y0) / 2 / v.h), cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
    };
    let lo = 40;
    let hi = 900;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (measure(mid).over > 1) lo = mid;
      else hi = mid;
    }
    const m = measure(hi);
    this.goal = { el: v.el, az: v.az, dist: hi, sx: v.x - m.cx, sy: v.y - m.cy };
    this.leanK = v.lean ?? 1;
    if (this.reduced || !this.started) {
      this.cam = { ...this.goal };
      if (!this.reduced) this.cam.dist *= 1.18;
      this.started = true;
    }
    this.dirty = true;
  }

  moveCamera(dt) {
    // Critically damped, so the camera glides and never bounces.
    const w = 3.4;
    let moving = false;
    for (const k in this.goal) {
      const x = this.cam[k] - this.goal[k];
      const v = this.camV[k];
      const e = Math.exp(-w * dt);
      const tmp = (v + w * x) * dt;
      this.cam[k] = this.goal[k] + (x + tmp) * e;
      this.camV[k] = (v - w * tmp) * e;
      if (Math.abs(x) > 0.0008 * (k === 'dist' ? 100 : 1)) moving = true;
    }
    const l = this.lean;
    const f = 1 - Math.exp(-4 * dt);
    const dx = l.tx - l.x;
    const dy = l.ty - l.y;
    l.x += dx * f;
    l.y += dy * f;
    if (Math.abs(dx) + Math.abs(dy) > 0.002) moving = true;
    return moving;
  }

  // --- pointer --------------------------------------------------------------

  toField(x, y) {
    this.ray.setFromCamera(new Vector2((x / this.width) * 2 - 1, 1 - (y / this.height) * 2), this.camera);
    return this.ray.ray.intersectPlane(this.plane, this.hit) ? [this.hit.x, this.hit.z] : null;
  }

  // Screen position to the current form's own units, (0, 0) in its middle.
  toForm(x, y) {
    const at = this.toField(x, y);
    const fit = this.fitOf(this.form);
    return at && [at[0] / fit, at[1] / fit];
  }

  onMove(e) {
    const p = this.pointer;
    if (e.pointerType === 'mouse') {
      this.lean.tx = (e.clientX / window.innerWidth) * 2 - 1;
      this.lean.ty = (e.clientY / window.innerHeight) * 2 - 1;
    }
    const at = this.toField(e.clientX, e.clientY);
    if (!at) return;
    const d = Math.hypot(at[0] - p.cx, at[1] - p.cz);
    [p.cx, p.cz] = at;
    if (d < 60) p.force = Math.min(1, p.force + d * 0.07);
  }

  onDown(e) {
    const at = this.toField(e.clientX, e.clientY);
    if (at) this.splash(...at);
  }

  splash(x, z, amount = 46, radius = 3.4) {
    if (this.reduced) return;
    this.push(x, z, -amount, radius);
    this.dirty = true;
  }

  push(px, pz, amount, radius) {
    const { cols, rows, rv } = this;
    const cx = px + cols / 2 - 0.5;
    const cz = pz + rows / 2 - 0.5;
    const R = radius * 2.4;
    for (let y = Math.max(0, Math.ceil(cz - R)); y <= Math.min(rows - 1, cz + R); y++) {
      for (let x = Math.max(0, Math.ceil(cx - R)); x <= Math.min(cols - 1, cx + R); x++) {
        const d2 = (x - cx) ** 2 + (y - cz) ** 2;
        rv[y * cols + x] += amount * Math.exp(-d2 / (radius * radius));
      }
    }
    this.rippling = true;
  }

  // --- simulation -----------------------------------------------------------

  settle() {
    this.h.set(this.nH); this.s.set(this.nS); this.im.set(this.nI);
    this.tH.set(this.nH); this.tS.set(this.nS); this.tI.set(this.nI);
    this.hv.fill(0);
    this.elapsed = 1e3;
  }

  step(dt) {
    const { cols, rows, h, hv, s, im, r, rv, tH, tS, tI, nH, nS, nI, delay } = this;
    const n = h.length;
    this.elapsed += dt;
    const el = this.elapsed;
    const spreading = el < this.maxDelay + 0.1;
    const arriving = spreading || this.form.fps;
    const kd = Math.exp(-DAMPING * dt);
    const ks = 1 - Math.exp(-11 * dt);
    let busy = 0;

    for (let i = 0; i < n; i++) {
      if (arriving && el > delay[i]) {
        tH[i] = nH[i]; tS[i] = nS[i]; tI[i] = nI[i];
      }
      const x = tH[i] - h[i];
      hv[i] = (hv[i] + x * STIFFNESS * dt) * kd;
      h[i] += hv[i] * dt;
      s[i] += (tS[i] - s[i]) * ks;
      im[i] += (tI[i] - im[i]) * ks;
      const e = Math.abs(x) + Math.abs(hv[i]) * 0.1;
      if (e > busy) busy = e;
    }

    if (this.pointer.force > 0.01) {
      this.push(this.pointer.cx, this.pointer.cz, -this.pointer.force * PRESS * dt, 2.6);
      this.pointer.force *= Math.exp(-9 * dt);
    }

    if (this.rippling) {
      const wd = Math.exp(-WAVE_DAMPING * dt);
      let most = 0;
      for (let y = 0; y < rows; y++) {
        const up = y > 0 ? -cols : 0;
        const dn = y < rows - 1 ? cols : 0;
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          const lap = r[i + up] + r[i + dn] + r[x > 0 ? i - 1 : i] + r[x < cols - 1 ? i + 1 : i] - 4 * r[i];
          rv[i] = (rv[i] + (lap * WAVE - r[i] * 14) * dt) * wd;
        }
      }
      for (let i = 0; i < n; i++) {
        r[i] += rv[i] * dt;
        const a = Math.abs(r[i]);
        if (a > most) most = a;
      }
      this.rippling = most > 0.004 || this.pointer.force > 0.01;
      if (!this.rippling) { r.fill(0); rv.fill(0); }
    }
    return spreading || busy > 0.004 || this.rippling;
  }

  // Box blur of the heights, for broad shading in the hollows between tall pins.
  blurHeights(total) {
    const { cols, rows, tmp, blur } = this;
    const R = 4;
    const k = 1 / (2 * R + 1);
    for (let y = 0; y < rows; y++) {
      let sum = 0;
      const o = y * cols;
      for (let x = -R; x < cols; x++) {
        if (x + R < cols) sum += total[o + x + R];
        if (x - R - 1 >= 0) sum -= total[o + x - R - 1];
        if (x >= 0) tmp[o + x] = sum * k;
      }
    }
    for (let x = 0; x < cols; x++) {
      let sum = 0;
      for (let y = -R; y < rows; y++) {
        if (y + R < rows) sum += tmp[(y + R) * cols + x];
        if (y - R - 1 >= 0) sum -= tmp[(y - R - 1) * cols + x];
        if (y >= 0) blur[y * cols + x] = sum * k;
      }
    }
  }

  upload() {
    const { cols, h, s, im, r, blur, calm, state, time, swell } = this;
    const total = (this.total ??= new Float32Array(h.length));
    for (let i = 0; i < h.length; i++) {
      let y = h[i] + r[i] * calm[i];
      if (swell > 0.01) {
        const x = i % cols;
        const z = (i / cols) | 0;
        y += swell * calm[i] * (Math.sin(x * 0.11 + time * 0.7) + Math.sin(z * 0.13 - time * 0.55 + x * 0.04)) * 0.5;
      }
      total[i] = y;
    }
    this.blurHeights(total);
    for (let i = 0, j = 0; i < h.length; i++, j += 4) {
      state[j] = total[i];
      state[j + 1] = s[i];
      state[j + 2] = im[i];
      state[j + 3] = blur[i];
    }
    this.tex.needsUpdate = true;
  }

  // --- loop -----------------------------------------------------------------

  frame(now) {
    this.raf = requestAnimationFrame(this.frame);
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(raw, 0.05);
    let live = this.dirty;
    this.dirty = false;

    if (!this.reduced) {
      this.time += dt;
      if (this.form.fps) {
        this.formTime += dt;
        if (this.formTime >= this.nextDraw) {
          this.nextDraw = this.formTime + 1 / this.form.fps;
          this.draw(this.formTime);
        }
      }
      this.acc = Math.min(this.acc + dt, STEP * 6);
      let moving = false;
      while (this.acc >= STEP) {
        moving = this.step(STEP) || moving;
        this.acc -= STEP;
      }
      const ds = this.swellGoal - this.swell;
      this.swell += ds * (1 - Math.exp(-2 * dt));
      const camera = this.moveCamera(dt);
      live = live || moving || camera || this.swell > 0.01;
    } else {
      this.cam = { ...this.goal };
      // Things the visitor drives (a game, the clock) still update, without the motion between.
      if (this.form.live) {
        this.formTime += dt;
        if (this.formTime >= this.nextDraw) {
          this.nextDraw = this.formTime + 1 / this.form.fps;
          this.draw(this.formTime);
          this.settle();
          live = true;
        }
      }
    }
    if (!live) return;

    this.upload();
    const c = this.cam;
    const k = this.leanK ?? 1;
    this.placeCamera({ ...c, el: Math.min(89.5, c.el - this.lean.y * 3 * k), az: c.az + this.lean.x * 5 * k });
    this.renderer.setClearColor(new Color().setRGB(...rgb(TONES[this.toneName].floor), SRGBColorSpace));
    this.renderer.render(this.scene, this.camera);
    this.watchSpeed(raw);
  }

  // If the device can't keep up, trade sharpness for smoothness.
  watchSpeed(dt) {
    if (this.pinned || dt > 0.25) return;
    this.frames++;
    if (dt > 0.021) this.slow++;
    if (this.frames < 50) return;
    if (this.slow > 25) {
      if (this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.35);
        this.resize();
      } else if (this.material.defines.STEPS > 7) {
        this.material.defines.STEPS = 7;
        this.material.defines.STEP_LEN = '1.2';
        this.material.needsUpdate = true;
      }
    }
    this.frames = this.slow = 0;
  }

  resize() {
    const w = window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    if (this.shot) this.frameShot(resolveForm(this.shot.form), this.shot.view);
    this.dirty = true;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onDown);
    this.flood?.pause();
    this.renderer.dispose();
    this.tex.dispose();
    this.material.dispose();
  }
}
