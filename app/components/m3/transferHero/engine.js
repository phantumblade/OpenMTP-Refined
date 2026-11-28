/* eslint-disable max-classes-per-file */
import { Morph, getShape, toPathD, toSvgPath } from 'shape-morph';

// The moving parts of the transfer dialog's "living shape" (Material 3
// Expressive): a Material shape that morphs and spins, a glyph drawn as two
// strokes so it can morph too, and a wavy circular progress ring. They are
// drawn imperatively, once per animation frame, by a small ticker; React only
// tells them which state to show.

const SVG_NS = 'http://www.w3.org/2000/svg';

export const color = (role) => `var(--md-sys-color-${role})`;

export const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

export const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);

  Object.entries(attrs).forEach(([key, value]) =>
    node.setAttribute(key, value)
  );

  return node;
};

/* ---------- springs (Compose MotionScheme.expressive) ---------- */

export const SPRING = {
  fastSpatial: { damping: 0.6, stiffness: 800 },
  defaultSpatial: { damping: 0.8, stiffness: 380 },
  // the loading indicator's own morph spring
  indicator: { damping: 0.6, stiffness: 200 },
};

// position of a spring released from 0 towards 1 after [t] seconds
export const springAt = (cfg, t) => {
  if (t <= 0) {
    return 0;
  }

  const w0 = Math.sqrt(cfg.stiffness);
  const z = cfg.damping;

  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);

    return (
      1 -
      Math.exp(-z * w0 * t) *
        (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t))
    );
  }

  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
};

const durations = new Map();

// seconds until the spring stays within 0.2% of its target
export const springDuration = (cfg) => {
  const key = `${cfg.damping}/${cfg.stiffness}`;

  if (!durations.has(key)) {
    let settledAt = 4;

    for (let t = 0.05; t < 4; t += 0.01) {
      let settled = true;

      for (let k = 0; k < 6; k += 1) {
        if (Math.abs(1 - springAt(cfg, t + k * 0.02)) > 0.002) {
          settled = false;
          break;
        }
      }

      if (settled) {
        settledAt = t;
        break;
      }
    }

    durations.set(key, settledAt);
  }

  return durations.get(key);
};

const timings = new Map();

// Web Animations timing for a spring: a linear() easing sampled from it
export const springTiming = (cfg, extra = {}) => {
  const key = `${cfg.damping}/${cfg.stiffness}`;

  if (!timings.has(key)) {
    const duration = springDuration(cfg);
    const samples = [];

    for (let i = 0; i <= 48; i += 1) {
      samples.push(springAt(cfg, (duration * i) / 48).toFixed(4));
    }

    const linearSupported =
      typeof CSS !== 'undefined' &&
      CSS.supports?.('transition-timing-function', 'linear(0, 1)');

    timings.set(key, {
      duration: Math.round(duration * 1000),
      easing: linearSupported
        ? `linear(${samples.join(', ')})`
        : 'cubic-bezier(0.38, 1.21, 0.22, 1)',
    });
  }

  if (prefersReducedMotion()) {
    return { duration: 1, easing: 'linear', fill: 'both', ...extra, delay: 0 };
  }

  return { ...timings.get(key), fill: 'both', ...extra };
};

/* ---------- one animation clock per hero ---------- */

export class Ticker {
  constructor() {
    this.parts = new Set();
    this.frameId = null;
    this.last = 0;
  }

  add(fn) {
    this.parts.add(fn);
    this.wake();

    return () => this.parts.delete(fn);
  }

  wake() {
    if (this.frameId !== null || this.stopped) {
      return;
    }

    this.last = performance.now();
    this.frameId = window.requestAnimationFrame(this.tick);
  }

  tick = (now) => {
    const dt = Math.min(64, Math.max(0, now - this.last));

    this.last = now;
    this.parts.forEach((fn) => fn(now, dt));
    this.frameId = window.requestAnimationFrame(this.tick);
  };

  stop() {
    this.stopped = true;
    window.cancelAnimationFrame(this.frameId);
    this.frameId = null;
    this.parts.clear();
  }
}

/* ---------- Material 3 shapes ---------- */

const polygons = new Map();
const morphs = new Map();
const svgPaths = new Map();

const polygon = (name) => {
  if (!polygons.has(name)) {
    polygons.set(name, getShape(name));
  }

  return polygons.get(name);
};

const morphBetween = (a, b) => {
  const key = `${a}>${b}`;

  if (!morphs.has(key)) {
    morphs.set(key, new Morph(polygon(a), polygon(b)));
  }

  return morphs.get(key);
};

// static SVG path of a shape in a 100x100 box
export const shapePath = (name) => {
  if (!svgPaths.has(name)) {
    svgPaths.set(name, toSvgPath(polygon(name), 100));
  }

  return svgPaths.get(name);
};

// the loading indicator's sequence (see M3LoadingIndicator)
const LOADING_SHAPES = [
  'SoftBurst',
  'Cookie9Sided',
  'Pentagon',
  'Pill',
  'Sunny',
  'Cookie4Sided',
  'Oval',
];
const LOADING_STEP_MS = 650;

// A shape that morphs into another with a spring, turns to its resting
// angle, can spin freely (spin, in degrees per second), breathe (scale) and
// cycle through the loading indicator's shapes.
export class ShapeView {
  constructor(ticker, { size = 80, shape = 'Circle', fill } = {}) {
    const box = size * 1.24;

    this.svg = svgEl('svg', {
      viewBox: '-12 -12 124 124',
      width: box,
      height: box,
      'aria-hidden': 'true',
    });
    this.svg.style.cssText = `position:absolute;left:50%;top:50%;width:${box}px;height:${box}px;transform:translate(-50%,-50%);overflow:visible;pointer-events:none`;
    this.g = svgEl('g');
    this.path = svgEl('path');
    this.path.style.transition = 'fill 300ms cubic-bezier(0.34, 0.8, 0.34, 1)';
    this.g.appendChild(this.path);
    this.svg.appendChild(this.g);
    this.from = shape;
    this.to = shape;
    this.progress = 1;
    this.morphStart = 0;
    this.cfg = SPRING.fastSpatial;
    this.rotation = 0;
    this.rotFrom = 0;
    this.rotTo = 0;
    this.spin = 0;
    this.spinAngle = 0;
    this.scale = 1;
    this.loading = false;
    this.loadIndex = 0;
    this.loadNext = 0;
    this.dirty = true;

    if (fill) {
      this.setFill(fill);
    }

    this.unsubscribe = ticker.add((now, dt) => this.frame(now, dt));
  }

  setFill(fill) {
    this.path.style.fill = fill;
  }

  setShape(name, { cfg = SPRING.fastSpatial, turn = 0 } = {}) {
    this.loading = false;

    // fold the free spin into the rotation, then settle on the resting
    // angle (modulo half a turn) the shortest way
    const total = this.rotation + this.spinAngle;
    const rotTo = turn + Math.round((total - turn) / 180) * 180;

    this.spinAngle = 0;
    this.rotation = total;

    if (name === this.to && Math.abs(rotTo - total) < 0.5) {
      return;
    }

    this.from = this.progress >= 0.6 ? this.to : this.from;
    this.to = name;
    this.progress = 0;
    this.morphStart = performance.now();
    this.cfg = cfg;
    this.rotFrom = total;
    this.rotTo = rotTo;
    this.dirty = true;

    if (prefersReducedMotion()) {
      this.progress = 1;
      this.from = name;
      this.rotation = rotTo;
    }
  }

  setLoading(on) {
    if (on === this.loading) {
      return;
    }

    if (on) {
      if (!LOADING_SHAPES.includes(this.to)) {
        this.setShape(LOADING_SHAPES[0], { cfg: SPRING.indicator });
      }

      this.loadIndex = Math.max(0, LOADING_SHAPES.indexOf(this.to));
      this.loadNext = performance.now() + LOADING_STEP_MS;
    }

    this.loading = on;
  }

  frame(now, dt) {
    const reduced = prefersReducedMotion();

    if (this.loading && !reduced && now >= this.loadNext) {
      this.loadIndex = (this.loadIndex + 1) % LOADING_SHAPES.length;
      this.from = this.to;
      this.to = LOADING_SHAPES[this.loadIndex];
      this.progress = 0;
      this.morphStart = now;
      this.cfg = SPRING.indicator;
      this.rotFrom = this.rotation;
      this.rotTo = this.rotation + 90;
      this.loadNext = now + LOADING_STEP_MS;
    }

    if (!reduced) {
      if (this.loading) {
        this.spinAngle += (360 / 4666) * dt;
      }

      if (this.spin) {
        this.spinAngle += (this.spin * dt) / 1000;
      }
    }

    if (this.progress < 1 || this.dirty) {
      const t = (now - this.morphStart) / 1000;
      const settle = springDuration(this.cfg);
      const v = t >= settle ? 1 : springAt(this.cfg, t);

      this.progress = t >= settle ? 1 : clamp(t / settle, 0, 0.999);
      this.path.setAttribute(
        'd',
        toPathD(
          morphBetween(this.from, this.to).asCubics(clamp(v, -0.15, 1.15)),
          100
        )
      );
      this.rotation = lerp(this.rotFrom, this.rotTo, v);

      if (this.progress >= 1) {
        this.from = this.to;
        this.rotation = this.rotTo;
      }

      this.dirty = false;
    }

    this.g.setAttribute(
      'transform',
      `rotate(${(this.rotation + this.spinAngle).toFixed(
        2
      )} 50 50) translate(50 50) scale(${this.scale.toFixed(
        4
      )}) translate(-50 -50)`
    );
  }

  destroy() {
    this.unsubscribe();
  }
}

/* ---------- glyphs drawn as two strokes, so they can morph ---------- */

const RAW_GLYPHS = {
  arrowRight: [
    [
      [12.5, 6],
      [18.5, 12],
      [12.5, 18],
    ],
    [
      [5, 12],
      [12, 12],
      [18.5, 12],
    ],
  ],
  check: [
    [
      [5, 12.5],
      [9.6, 17],
      [19, 7.5],
    ],
    [
      [9.6, 17],
      [9.6, 17],
      [9.6, 17],
    ],
  ],
  pause: [
    [
      [9, 6.5],
      [9, 12],
      [9, 17.5],
    ],
    [
      [15, 6.5],
      [15, 12],
      [15, 17.5],
    ],
  ],
  close: [
    [
      [7, 7],
      [12, 12],
      [17, 17],
    ],
    [
      [17, 7],
      [12, 12],
      [7, 17],
    ],
  ],
  exclaim: [
    [
      [12, 5.5],
      [12, 9.5],
      [12, 13.5],
    ],
    [
      [12, 18.4],
      [12, 18.4],
      [12, 18.4],
    ],
  ],
  // a choice to make: the hook of a question mark and its dot
  question: [
    [
      [8.4, 9],
      [9.1, 6.5],
      [11.4, 5.1],
      [14.2, 5.4],
      [15.7, 7.6],
      [15, 9.9],
      [12.4, 11.9],
      [12, 14.2],
    ],
    [
      [12, 18.6],
      [12, 18.6],
      [12, 18.6],
    ],
  ],
};

// the same arrow the other way: a copy toward the left pane
RAW_GLYPHS.arrowLeft = RAW_GLYPHS.arrowRight.map((line) =>
  line.map(([x, y]) => [24 - x, y])
);

// every stroke gets the same number of points (new ones go halfway along
// the longest piece, so the drawing doesn't change), so any glyph can
// morph into any other
const GLYPH_POINTS = Math.max(
  ...Object.values(RAW_GLYPHS).flatMap((lines) =>
    lines.map((line) => line.length)
  )
);

const spread = (line) => {
  const points = line.map((point) => [...point]);

  while (points.length < GLYPH_POINTS) {
    let longest = 0;
    let at = 0;

    for (let i = 0; i < points.length - 1; i += 1) {
      const length = Math.hypot(
        points[i + 1][0] - points[i][0],
        points[i + 1][1] - points[i][1]
      );

      if (length > longest) {
        longest = length;
        at = i;
      }
    }

    points.splice(at + 1, 0, [
      (points[at][0] + points[at + 1][0]) / 2,
      (points[at][1] + points[at + 1][1]) / 2,
    ]);
  }

  return points;
};

const GLYPHS = Object.fromEntries(
  Object.entries(RAW_GLYPHS).map(([name, lines]) => [name, lines.map(spread)])
);

export class GlyphView {
  constructor(ticker, { size = 32, glyph = 'arrowRight', stroke = 2.4 } = {}) {
    this.svg = svgEl('svg', {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      'aria-hidden': 'true',
    });
    this.svg.style.cssText = `position:absolute;left:50%;top:50%;width:${size}px;height:${size}px;transform:translate(-50%,-50%);overflow:visible;pointer-events:none`;
    this.paths = [0, 1].map(() => {
      const path = svgEl('path', {
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': stroke,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      });

      this.svg.appendChild(path);

      return path;
    });
    this.from = GLYPHS[glyph];
    this.to = GLYPHS[glyph];
    this.name = glyph;
    this.start = 0;
    this.progress = 1;
    this.turn = 0;
    this.draw(1);
    this.unsubscribe = ticker.add((now) => this.frame(now));
  }

  set(name, { turn = -90 } = {}) {
    if (name === this.name) {
      return;
    }

    this.from = this.lastPoints || this.to;
    this.to = GLYPHS[name];
    this.name = name;
    this.start = performance.now();
    this.progress = 0;
    this.turn = turn;

    if (prefersReducedMotion()) {
      this.progress = 1;
      this.draw(1);
    }
  }

  draw(v) {
    const points = this.from.map((line, i) =>
      line.map((point, j) => [
        lerp(point[0], this.to[i][j][0], v),
        lerp(point[1], this.to[i][j][1], v),
      ])
    );
    const turn = ((1 - v) * this.turn).toFixed(2);

    this.lastPoints = points;
    points.forEach((line, i) => {
      this.paths[i].setAttribute(
        'd',
        line
          .map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`)
          .join('')
      );
      this.paths[i].setAttribute('transform', `rotate(${turn} 12 12)`);
    });
  }

  frame(now) {
    if (this.progress >= 1) {
      return;
    }

    const t = (now - this.start) / 1000;

    if (t >= springDuration(SPRING.fastSpatial)) {
      this.progress = 1;
      this.draw(1);

      return;
    }

    this.draw(springAt(SPRING.fastSpatial, t));
  }

  destroy() {
    this.unsubscribe();
  }
}

/* ---------- wavy circular progress ---------- */

// Material 3 Expressive circular progress: a wavy active arc, a gap and the
// track. It can spin without a value (indeterminate) and flatten its wave
// (paused or stopped).
export class WavyRing {
  constructor(
    ticker,
    {
      size = 172,
      radius = 74,
      stroke = 8,
      waves = 12,
      amplitude = 3,
      arc = color('primary'),
      track = color('secondary-container'),
      trackOpacity = 1,
    } = {}
  ) {
    Object.assign(this, { size, radius, stroke, waves, amplitude });
    this.svg = svgEl('svg', {
      width: size,
      height: size,
      viewBox: `0 0 ${size} ${size}`,
      'aria-hidden': 'true',
    });
    this.svg.style.cssText =
      'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);overflow:visible;pointer-events:none';
    this.trackPath = svgEl('path', {
      fill: 'none',
      'stroke-width': stroke,
      'stroke-linecap': 'round',
      'stroke-opacity': trackOpacity,
    });
    this.arcPath = svgEl('path', {
      fill: 'none',
      'stroke-width': stroke,
      'stroke-linecap': 'round',
    });
    this.svg.append(this.trackPath, this.arcPath);
    this.setColor(arc);
    this.setTrack(track);
    this.value = 0;
    this.shown = 0;
    this.amp = 1;
    this.ampTarget = 1;
    this.phase = 0;
    this.indeterminate = false;
    this.rot = 0;
    this.unsubscribe = ticker.add((now, dt) => this.frame(now, dt));
  }

  setColor(value) {
    this.arcPath.style.stroke = value;
  }

  setTrack(value) {
    this.trackPath.style.stroke = value;
  }

  set(value, { instant = false } = {}) {
    this.value = clamp(value, 0, 1);

    if (instant) {
      this.shown = this.value;
    }
  }

  flatten(on) {
    this.ampTarget = on ? 0 : 1;
  }

  // the angle of the arc's moving end, clockwise from the top
  frontAngle() {
    return (
      this.shown * Math.PI * 2 +
      (this.indeterminate ? (this.rot * Math.PI) / 180 : 0)
    );
  }

  arc(a0, a1, amp) {
    const c = this.size / 2;
    const steps = Math.max(6, Math.ceil(((a1 - a0) / (Math.PI * 2)) * 160));
    let d = '';

    for (let i = 0; i <= steps; i += 1) {
      const a = a0 + ((a1 - a0) * i) / steps;
      const r = this.radius + amp * Math.sin(a * this.waves + this.phase);

      d += `${i ? 'L' : 'M'}${(c + r * Math.sin(a)).toFixed(2)} ${(
        c -
        r * Math.cos(a)
      ).toFixed(2)}`;
    }

    return d;
  }

  frame(now, dt) {
    const reduced = prefersReducedMotion();
    const gap = (this.stroke + 6) / this.radius;

    if (!reduced) {
      this.phase += (dt / 1000) * 3.2;
    }

    this.shown +=
      (this.value - this.shown) * (reduced ? 1 : 1 - Math.exp(-dt / 240));

    const target = reduced
      ? 0
      : this.ampTarget * (this.shown > 0.03 && this.shown < 0.985 ? 1 : 0);

    this.amp += (target - this.amp) * (1 - Math.exp(-dt / 180));

    if (this.indeterminate) {
      if (!reduced) {
        this.rot = (this.rot + dt * 0.33) % 360;
      }

      const base = (this.rot * Math.PI) / 180;
      const length = Math.PI * (0.55 + 0.35 * Math.sin(now / 520));

      this.arcPath.setAttribute(
        'd',
        this.arc(base, base + length, reduced ? 0 : this.amplitude)
      );
      this.trackPath.setAttribute(
        'd',
        this.arc(base + length + gap, base + Math.PI * 2 - gap, 0)
      );

      return;
    }

    const end = this.shown * Math.PI * 2;

    this.arcPath.setAttribute(
      'd',
      end > 0.02 ? this.arc(0, end, this.amp * this.amplitude) : ''
    );
    this.trackPath.setAttribute(
      'd',
      end + gap < Math.PI * 2 - gap
        ? this.arc(end + gap, Math.PI * 2 - gap, 0)
        : ''
    );
  }

  destroy() {
    this.unsubscribe();
  }
}

/* ---------- the little shapes the ring leaves behind ---------- */

export const BIT_SHAPES = [
  'Cookie4Sided',
  'Clover4Leaf',
  'Gem',
  'Sunny',
  'Pentagon',
  'Cookie6Sided',
  'Flower',
  'Pill',
  'Heart',
  'Clover8Leaf',
  'Puffy',
  'Triangle',
];

export const BIT_FILLS = [
  'primary',
  'tertiary',
  'secondary',
  'primary-container',
  'tertiary-container',
];

export const bitSvg = (shape, fill, size, turn = 0) =>
  `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="display:block;overflow:visible"><path d="${shapePath(
    shape
  )}" fill="${color(fill)}" transform="rotate(${turn} 50 50)"/></svg>`;
