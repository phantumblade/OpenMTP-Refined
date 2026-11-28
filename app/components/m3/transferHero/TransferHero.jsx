import React, { PureComponent } from 'react';
import classNames from 'classnames';
import { withStyles } from '@material-ui/core/styles';
import MaterialSymbol from '../MaterialSymbol';
import M3Shape from '../M3Shape';
import {
  BIT_FILLS,
  BIT_SHAPES,
  GlyphView,
  SPRING,
  ShapeView,
  Ticker,
  WavyRing,
  bitSvg,
  color,
  prefersReducedMotion,
  shapePath,
  springTiming,
} from './engine';
import { styles, HERO_SIZE, RING_RADIUS } from './styles';

// The transfer dialog's hero, "Forma viva" (Material 3 Expressive): one big
// Material shape inside a wavy circular progress ring. It changes figure,
// colour and symbol with every phase, spins with the copy's speed, breathes
// while the copy waits, leaves little Material shapes behind as the ring
// advances, bursts into a check when done and takes a hit when the copy
// breaks. A label sitting on the ring says the waiting states in words.
//
// phase: checking | conflict | preparing | transferring | completed | failed

const CENTER = HERO_SIZE / 2;
// a little shape comes off the ring every this much progress
const BIT_EVERY = 0.018;
// the little shapes that circle the finished one: [shape, colour, size, angle]
const ORBIT = [
  ['Clover4Leaf', 'tertiary', 22, 28],
  ['Gem', 'secondary', 15, 150],
  ['Sunny', 'primary', 18, 255],
];

class TransferHero extends PureComponent {
  constructor(props) {
    super(props);

    this.rootRef = React.createRef();
    this.coreRef = React.createRef();
    this.sparksRef = React.createRef();
    this.wavesRef = React.createRef();
    this.breath = 0;
    this.bitAt = null;
    this.timers = [];
  }

  componentDidMount() {
    const ticker = new Ticker();

    this.ticker = ticker;
    this.ring = new WavyRing(ticker, {
      size: HERO_SIZE,
      radius: RING_RADIUS,
      stroke: 8,
      waves: 12,
      amplitude: 3,
    });
    this.shape = new ShapeView(ticker, {
      size: 96,
      shape: 'Cookie9Sided',
      fill: color('primary-container'),
    });
    this.glyph = new GlyphView(ticker, { size: 40, stroke: 3 });
    this.coreRef.current.append(this.ring.svg, this.shape.svg, this.glyph.svg);
    ticker.add(this.frame);

    const { phase } = this.props;

    this.enter(phase, null, { instant: true });
  }

  componentDidUpdate(prev) {
    const { phase, stalled } = this.props;

    if (phase !== prev.phase) {
      this.enter(phase, prev.phase, { instant: false });
    } else if (stalled !== prev.stalled && phase === 'transferring') {
      this.setStall(stalled);
    }
  }

  componentWillUnmount() {
    this.timers.forEach(clearTimeout);
    this.ticker.stop();
  }

  later = (fn, ms) => {
    this.timers.push(setTimeout(fn, ms));
  };

  /* ---------- pieces ---------- */

  showGlyph(on, glyph, ink) {
    const node = this.glyph.svg;

    if (glyph) {
      this.glyph.set(glyph);
    }

    if (ink) {
      node.style.color = ink;
    }

    node.style.transition = prefersReducedMotion()
      ? 'none'
      : 'opacity 200ms cubic-bezier(0.34,0.8,0.34,1), transform 350ms cubic-bezier(0.42,1.67,0.21,0.9)';
    node.style.opacity = on ? 1 : 0;
    node.style.transform = `translate(-50%, -50%) scale(${on ? 1 : 0.3})`;
  }

  showRing(on) {
    const node = this.ring.svg;

    node.style.transition = prefersReducedMotion()
      ? 'none'
      : 'opacity 250ms ease, transform 500ms cubic-bezier(0.38,1.21,0.22,1)';
    node.style.opacity = on ? 1 : 0;
    node.style.transform = `translate(-50%, -50%) scale(${on ? 1 : 0.85})`;
  }

  bump(amount) {
    if (prefersReducedMotion()) {
      return;
    }

    this.coreRef.current.animate(
      [
        { transform: 'scale(1)' },
        { transform: `scale(${amount})` },
        { transform: 'scale(1)' },
      ],
      { duration: 380, easing: 'cubic-bezier(0.42,1.67,0.21,0.9)' }
    );
  }

  shake() {
    const { classes } = this.props;
    const core = this.coreRef.current;

    core.classList.remove(classes.shake);
    // restart the animation
    // eslint-disable-next-line no-void
    void core.offsetWidth;
    core.classList.add(classes.shake);
  }

  ringPoint(angle, radius = RING_RADIUS) {
    const width = this.rootRef.current?.clientWidth || HERO_SIZE;

    return {
      x: width / 2 + Math.sin(angle) * radius,
      y: CENTER - Math.cos(angle) * radius,
    };
  }

  // the arrow points where the files go: toward the Mac's pane (left) or
  // the phone's (right)
  arrow = () => {
    const { towardLeft } = this.props;

    return towardLeft ? 'arrowLeft' : 'arrowRight';
  };

  /* ---------- phases ---------- */

  enter(next, prev, { instant }) {
    const { ring, shape } = this;
    const { fraction = 0, stalled } = this.props;

    this.clearMark();
    ring.setTrack(color('secondary-container'));
    ring.setColor(color('primary'));
    shape.scale = 1;

    switch (next) {
      case 'checking':
      case 'preparing':
        shape.spin = 0;
        shape.setFill(color(next === 'checking' ? 'primary' : 'secondary'));
        shape.setLoading(true);
        this.showGlyph(false);
        this.showRing(true);
        ring.indeterminate = true;
        ring.flatten(false);
        break;
      case 'conflict':
        // the copy asks before it starts: the ring stays empty and flat,
        // the shape shows a question mark and breathes
        shape.spin = 0;
        shape.setShape('Cookie4Sided', { turn: 45 });
        shape.setFill(color('tertiary-container'));
        this.showGlyph(true, 'question', color('on-tertiary-container'));
        ring.indeterminate = false;
        ring.set(0, { instant: true });
        ring.flatten(true);
        ring.setTrack(color('tertiary-container'));
        this.showRing(true);

        if (!instant) {
          this.bump(1.12);
        }

        break;
      case 'transferring':
        ring.indeterminate = false;
        ring.flatten(false);
        ring.set(fraction, { instant: instant || prev === 'failed' });
        this.showRing(true);
        this.bitAt = null;
        this.setStall(stalled, { silent: true });
        break;
      case 'completed':
        this.complete(!instant && prev === 'transferring');
        break;
      case 'failed':
        this.fail(instant || prev !== 'transferring');
        break;
      case 'cancelled': {
        // stopped on purpose: calm, the ring stays where the copy got to
        const { fraction = 0 } = this.props;

        shape.spin = 0;
        shape.setLoading(false);
        shape.setShape('Cookie4Sided', { turn: 45 });
        shape.setFill(color('secondary-container'));
        this.showGlyph(true, 'close', color('on-secondary-container'));
        ring.indeterminate = false;
        ring.flatten(true);
        ring.set(fraction, { instant });
        ring.setColor(color('outline'));
        ring.setTrack(color('surface-container-highest'));
        this.showRing(true);

        if (!instant) {
          this.bump(1.08);
        }

        break;
      }

      default:
        break;
    }
  }

  setStall(on, { silent = false } = {}) {
    const { ring, shape } = this;

    ring.flatten(on);

    if (on) {
      shape.spin = 0;
      shape.setShape('Cookie12Sided', { turn: 15 });
      shape.setFill(color('tertiary-container'));
      this.showGlyph(true, 'pause', color('on-tertiary-container'));
      ring.setColor(color('tertiary'));
    } else {
      shape.setShape('Cookie9Sided', { cfg: SPRING.defaultSpatial });
      shape.setFill(color('primary-container'));
      this.showGlyph(true, this.arrow(), color('on-primary-container'));
      ring.setColor(color('primary'));
      shape.scale = 1;

      if (!silent) {
        this.bump(1.06);
      }
    }
  }

  complete(animated) {
    const { ring, shape } = this;

    shape.spin = 0;
    shape.setLoading(false);
    ring.indeterminate = false;
    ring.flatten(false);
    ring.set(1, { instant: !animated });

    const finish = () => {
      this.showRing(false);
      shape.setShape('SoftBurst', { turn: 45, cfg: SPRING.defaultSpatial });
      shape.setFill(color('primary'));
      this.showGlyph(true, 'check', color('on-primary'));
      this.pop();
      this.celebrate();
    };

    if (animated && !prefersReducedMotion()) {
      this.later(finish, 380);
    } else {
      this.showRing(false);
      shape.setShape('SoftBurst', { turn: 45 });
      shape.setFill(color('primary'));
      this.showGlyph(true, 'check', color('on-primary'));
      // after the dialog has opened
      this.later(() => this.celebrate(), 320);
    }
  }

  fail(instant) {
    const { classes, fraction = 0 } = this.props;
    const { ring, shape } = this;

    shape.spin = 0;
    shape.setLoading(false);
    shape.setShape('Burst');
    shape.setFill(color('error'));
    this.showGlyph(true, 'exclaim', color('on-error'));
    ring.indeterminate = false;
    ring.flatten(true);
    ring.setColor(color('error'));
    ring.setTrack(color('error-container'));
    // the ring keeps how far the copy got; a mark pulses where it broke
    ring.set(fraction, { instant: true });
    this.showRing(true);

    const angle = fraction * Math.PI * 2;
    const at = this.ringPoint(angle);
    const mark = document.createElement('span');

    mark.className = classes.stopMark;
    mark.style.left = `${at.x - 8}px`;
    mark.style.top = `${at.y - 8}px`;
    this.rootRef.current.appendChild(mark);
    this.mark = mark;

    const hit = () => {
      const { phase } = this.props;

      if (phase !== 'failed') {
        return;
      }

      this.shake();
      this.impact(angle);
    };

    if (instant && !prefersReducedMotion()) {
      this.later(hit, 360);
    } else {
      hit();
    }
  }

  clearMark() {
    this.mark?.remove();
    this.mark = null;
  }

  /* ---------- little shapes ---------- */

  // One shape, three nested layers so each has its own motion (Chromium
  // 100 has no separate rotate/scale animation properties): the outer one
  // drifts away with a soft ease and fades, the middle one turns and
  // shrinks, the inner one pops in with the fast spatial spring.
  bit(
    shape,
    fill,
    at,
    { dx, dy, size, spin = 120, delay = 0, duration = 1500, turn = 0 }
  ) {
    const { classes } = this.props;
    const node = document.createElement('span');
    const turner = document.createElement('span');

    node.className = classes.bit;
    turner.className = classes.bitLayer;
    turner.innerHTML = bitSvg(shape, fill, size, turn);
    node.appendChild(turner);
    node.style.left = `${(at.x - size / 2).toFixed(1)}px`;
    node.style.top = `${(at.y - size / 2).toFixed(1)}px`;
    this.sparksRef.current.appendChild(node);

    const drift = node.animate(
      [
        { transform: 'translate(0, 0)', opacity: 1 },
        {
          transform: `translate(${(dx * 0.6).toFixed(1)}px, ${(
            dy * 0.6
          ).toFixed(1)}px)`,
          opacity: 1,
          offset: 0.6,
        },
        {
          transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`,
          opacity: 0,
        },
      ],
      {
        duration,
        delay,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'both',
      }
    );

    turner.animate(
      [
        { transform: 'rotate(0deg) scale(1)' },
        { transform: `rotate(${spin}deg) scale(0.5)` },
      ],
      { duration, delay, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'both' }
    );
    turner.firstElementChild.animate(
      [
        { transform: 'scale(0) rotate(-90deg)' },
        { transform: 'scale(1) rotate(0deg)' },
      ],
      springTiming(SPRING.fastSpatial, { delay })
    );
    drift.finished.then(() => node.remove()).catch(() => node.remove());
  }

  // while the copy runs, a small shape comes off the tip of the ring and
  // drifts out, a little behind the moving tip
  emitBit() {
    const angle = this.ring.frontAngle();

    this.bitCount = (this.bitCount || 0) + 1;

    const k = this.bitCount;
    const tip = this.ringPoint(angle, RING_RADIUS + 1);
    const out = { x: Math.sin(angle), y: -Math.cos(angle) };
    const back = { x: -Math.cos(angle), y: -Math.sin(angle) };
    const side = k % 2 ? 1 : -1;
    const reach = 16 + (k % 3) * 6;
    const trail = 12 + side * 4;

    this.bit(
      BIT_SHAPES[k % BIT_SHAPES.length],
      BIT_FILLS[k % BIT_FILLS.length],
      tip,
      {
        dx: out.x * reach + back.x * trail,
        dy: out.y * reach + back.y * trail,
        size: 11 + (k % 3) * 2,
        spin: side * (90 + (k % 4) * 30),
        turn: (k * 37) % 90,
      }
    );
  }

  // the check lands: squash and stretch, then a long settle
  pop() {
    if (prefersReducedMotion()) {
      return;
    }

    this.coreRef.current.animate(
      [
        { transform: 'scale(0.86)' },
        { transform: 'scale(1.22, 1.16)', offset: 0.3 },
        { transform: 'scale(0.96, 1.02)', offset: 0.58 },
        { transform: 'scale(1)' },
      ],
      { duration: 720, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }
    );
  }

  // all done: rings of light from the shape and a fountain of little
  // Material shapes that fly out, turn and fall softly
  celebrate() {
    const { classes, phase } = this.props;

    if (prefersReducedMotion() || phase !== 'completed') {
      return;
    }

    [0, 160].forEach((delay, k) => {
      const wave = document.createElement('span');

      wave.className = classNames(classes.wave, classes.waveSuccess);
      this.wavesRef.current.appendChild(wave);
      wave
        .animate(
          [
            { transform: 'scale(0.5)', opacity: k ? 0.5 : 0.85 },
            { transform: 'scale(1.5)', opacity: 0 },
          ],
          {
            duration: 900,
            delay,
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            fill: 'both',
          }
        )
        .finished.then(() => wave.remove())
        .catch(() => wave.remove());
    });

    const center = this.ringPoint(0, 0);
    const count = 22;

    for (let k = 0; k < count; k += 1) {
      // a fan that opens upwards, a few going down the sides
      const angle = -Math.PI / 2 + ((k / (count - 1)) * 2 - 1) * Math.PI * 0.92;
      const speed = 70 + ((k * 37) % 5) * 14;
      const size = 9 + ((k * 7) % 4) * 3;
      const node = document.createElement('span');
      const frames = [];
      const turn = (k % 2 ? -1 : 1) * (160 + ((k * 53) % 4) * 60);

      node.className = classes.bit;
      node.innerHTML = bitSvg(
        BIT_SHAPES[(k * 5) % BIT_SHAPES.length],
        BIT_FILLS[k % BIT_FILLS.length],
        size,
        (k * 29) % 90
      );
      node.style.left = `${center.x - size / 2}px`;
      node.style.top = `${center.y - size / 2}px`;
      this.sparksRef.current.appendChild(node);

      for (let i = 0; i <= 14; i += 1) {
        const t = i / 14;
        const out = 1 - (1 - t) ** 3;
        const x = Math.cos(angle) * speed * out;
        const y = Math.sin(angle) * speed * out + 70 * t * t;

        frames.push({
          transform: `translate(${x.toFixed(1)}px, ${y.toFixed(
            1
          )}px) rotate(${Math.round(turn * t)}deg) scale(${(t < 0.12
            ? t / 0.12
            : 1 - (t - 0.12) * 0.35
          ).toFixed(2)})`,
          opacity: t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3,
        });
      }

      node
        .animate(frames, {
          duration: 1500 + ((k * 13) % 5) * 120,
          delay: 60 + (k % 6) * 25,
          easing: 'linear',
          fill: 'both',
        })
        .finished.then(() => node.remove())
        .catch(() => node.remove());
    }
  }

  // the copy broke: rings of impact from the shape, shards from where it
  // stopped, falling away
  impact(angle) {
    const { classes } = this.props;

    if (prefersReducedMotion()) {
      return;
    }

    [0, 140].forEach((delay, k) => {
      const wave = document.createElement('span');

      wave.className = classes.wave;
      this.wavesRef.current.appendChild(wave);
      wave
        .animate(
          [
            { transform: 'scale(0.55)', opacity: k ? 0.55 : 0.9 },
            { transform: 'scale(1.38)', opacity: 0 },
          ],
          {
            duration: 760,
            delay,
            easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
            fill: 'both',
          }
        )
        .finished.then(() => wave.remove())
        .catch(() => wave.remove());
    });

    const at = this.ringPoint(angle);
    const out = { x: Math.sin(angle), y: -Math.cos(angle) };

    for (let k = 0; k < 8; k += 1) {
      const spread = (k - 3.5) * 0.34;
      const dir = {
        x: out.x * Math.cos(spread) - out.y * Math.sin(spread),
        y: out.x * Math.sin(spread) + out.y * Math.cos(spread),
      };
      const reach = 26 + (k % 3) * 10;
      const size = k % 2 ? 6 : 10;
      const node = document.createElement('span');
      const frames = [];

      node.className = classes.bit;
      node.innerHTML = bitSvg(
        ['Gem', 'Triangle', 'Cookie4Sided', 'Pentagon'][k % 4],
        k % 3 ? 'error' : 'error-container',
        size,
        k * 40
      );
      node.style.left = `${at.x - size / 2}px`;
      node.style.top = `${at.y - size / 2}px`;
      this.sparksRef.current.appendChild(node);

      for (let i = 0; i <= 10; i += 1) {
        const t = i / 10;
        const eased = 1 - (1 - t) ** 2;

        frames.push({
          transform: `translate(${(dir.x * reach * eased).toFixed(1)}px, ${(
            dir.y * reach * eased +
            26 * t * t
          ).toFixed(1)}px) rotate(${Math.round(
            t * 220 * (k % 2 ? -1 : 1)
          )}deg) scale(${(t < 0.15 ? t / 0.15 : 1 - t * 0.5).toFixed(2)})`,
          opacity: t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4,
        });
      }

      node
        .animate(frames, {
          duration: 900,
          delay: 120 + k * 18,
          easing: 'linear',
          fill: 'both',
        })
        .finished.then(() => node.remove())
        .catch(() => node.remove());
    }
  }

  /* ---------- every frame ---------- */

  frame = (now, dt) => {
    const {
      phase,
      fraction = 0,
      stalled,
      speed = 0,
      paused,
      towardLeft,
    } = this.props;
    const { ring, shape } = this;
    const waiting =
      phase === 'conflict' || (phase === 'transferring' && stalled);

    if (phase === 'transferring') {
      ring.set(fraction);
    }

    if (waiting) {
      this.breath += dt;
      shape.scale = prefersReducedMotion()
        ? 1
        : 1 + 0.045 * Math.sin(this.breath / 420);
    } else if (phase === 'transferring') {
      shape.scale = 1;
      // it turns the way the files go
      shape.spin =
        Math.min(140, Math.max(20, speed * 1.4)) * (towardLeft ? -1 : 1);

      if (this.bitAt === null || fraction < this.bitAt) {
        this.bitAt = fraction;
      }

      if (fraction - this.bitAt >= BIT_EVERY) {
        this.bitAt = fraction;

        if (!prefersReducedMotion() && !paused && ring.shown > 0.02) {
          this.emitBit();
        }
      }
    } else if (phase === 'completed' && !prefersReducedMotion()) {
      // done, and alive: it turns slowly and breathes
      this.breath += dt;
      shape.spin = 9;
      // a little bigger than while copying: the moment it ends
      shape.scale = 1.12 + 0.03 * Math.sin(this.breath / 520);
    } else if (shape.scale !== 1) {
      shape.scale = 1;
    }
  };

  render() {
    const { classes, className, badge, phase } = this.props;

    // the label keeps its last words while it fades out
    if (badge) {
      this.lastBadge = badge;
    }

    const shown = badge || this.lastBadge;

    return (
      <div
        ref={this.rootRef}
        className={classNames(classes.root, className, {
          [classes.badged]: Boolean(badge),
        })}
      >
        <div
          className={classNames(classes.glow, {
            [classes.glowOn]: phase === 'completed',
          })}
        />
        <div
          className={classNames(classes.orbit, {
            [classes.orbitOn]: phase === 'completed',
          })}
          aria-hidden="true"
        >
          <div className={classes.orbitSpin}>
            {ORBIT.map(([shapeName, fill, size, angle]) => (
              <span
                key={shapeName}
                className={classes.orbiter}
                style={{
                  transform: `rotate(${angle}deg) translateY(-${
                    RING_RADIUS + 8
                  }px) rotate(${-angle}deg)`,
                }}
              >
                <M3Shape
                  shape={shapeName}
                  size={size}
                  color={color(fill)}
                  className={classes.orbiterShape}
                />
              </span>
            ))}
          </div>
        </div>
        <div ref={this.wavesRef} className={classes.waves} />
        <div
          ref={this.coreRef}
          className={classes.core}
          data-morph-target
          data-transfer-core
        />
        <div ref={this.sparksRef} className={classes.sparks} />
        <span
          className={classNames(classes.badge, {
            [classes.badgeOn]: Boolean(badge),
            [classes.badgeError]: shown?.tone === 'error',
            [classes.badgeNeutral]: shown?.tone === 'neutral',
          })}
          aria-hidden="true"
        >
          {shown?.icon ? (
            <MaterialSymbol name={shown.icon} size={16} weight={600} />
          ) : (
            <span className={classes.bars}>
              <i />
              <i />
            </span>
          )}
          {shown?.text}
        </span>
      </div>
    );
  }
}

export { shapePath };

export default withStyles(styles)(TransferHero);
