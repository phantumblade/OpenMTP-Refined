/* eslint-disable no-param-reassign */
// (this module styles the dialog's paper and the pill it is handed, for the
// length of the morph, and puts the styles back afterwards)
import { SPRING, springTiming } from '../components/m3/transferHero/engine';

// Transfer dialog <-> background pill as one container that changes size
// (Material 3 "container transform"):
// - a plain surface changes size on the spatial spring while its colour and
//   shadow glide on a smooth non-overshooting effects curve (M3 Expressive);
// - outgoing and incoming content overlap slightly so the container never
//   sits empty mid-flight;
// - the hero and the pill icon cross-fade along the exact same flight path
//   so the light-blue hero never vanishes against the primary-blue pill.

const RADIUS = 28;
const PAPER_CORE = '[data-transfer-core]';
const PILL = '[data-transfer-pill]';
const PILL_ICON = '[data-transfer-pill-icon]';
// below the dialog (1300), above the app and the pill's usual layer (1200);
// the scrim fades out one layer below it
const SURFACE_Z = 1250;
const EFFECTS_EASE = 'cubic-bezier(0.2, 0, 0, 1)';

const rectOf = (node) => {
  const r = node.getBoundingClientRect();

  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

const box = (r) => ({
  left: `${r.left.toFixed(2)}px`,
  top: `${r.top.toFixed(2)}px`,
  width: `${r.width.toFixed(2)}px`,
  height: `${r.height.toFixed(2)}px`,
});

// the dialog's own clip, following the surface while it is inside the dialog
const clipFor = (r, d) => {
  const top = Math.max(0, r.top - d.top);
  const left = Math.max(0, r.left - d.left);
  const right = Math.max(0, d.left + d.width - (r.left + r.width));
  const bottom = Math.max(0, d.top + d.height - (r.top + r.height));

  return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(
    1
  )}px ${left.toFixed(1)}px round ${RADIUS}px)`;
};

const timing = () => {
  const base = springTiming(SPRING.defaultSpatial);

  return { ...base, duration: base.duration + 80 };
};

const linear = (t) => ({
  duration: t.duration,
  easing: 'linear',
  fill: 'both',
});

const effects = (t, ratio = 0.82) => ({
  duration: Math.max(120, Math.round(t.duration * ratio)),
  easing: EFFECTS_EASE,
  fill: 'both',
});

const fixedNode = (tag, zIndex) => {
  const node = document.createElement(tag);

  node.style.cssText = `position:fixed;left:0;top:0;margin:0;pointer-events:none;z-index:${zIndex}`;

  return node;
};

const makeSurface = (shadow) => {
  const surface = fixedNode('div', SURFACE_Z);

  surface.style.boxSizing = 'border-box';
  surface.style.borderRadius = `${RADIUS}px`;
  surface.style.boxShadow = shadow;
  surface.style.willChange = 'left, top, width, height, background-color';

  return surface;
};

const transformAt = (r, size) =>
  `translate(${(r.left + r.width / 2 - size / 2).toFixed(2)}px, ${(
    r.top +
    r.height / 2 -
    size / 2
  ).toFixed(2)}px) scale(${(r.width / size).toFixed(4)})`;

// Clone [source] and fly it evenly from [from] to [to] with custom opacity
// keyframes so the hero and pill icon can cross-fade smoothly in mid-air.
const flyClone = (source, from, to, t, opacityFrames, extraStyle = '') => {
  const ghost = source.cloneNode(true);
  const size = source.offsetWidth || from.width || 44;

  ghost.removeAttribute('data-morph-target');
  ghost.removeAttribute('data-transfer-core');
  ghost.removeAttribute('data-transfer-pill-icon');
  ghost.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;margin:0;pointer-events:none;z-index:1302;transform-origin:center;will-change:transform,opacity;${extraStyle}`;
  document.body.appendChild(ghost);

  let target = to;
  const move = ghost.animate(
    [
      { transform: transformAt(from, size) },
      { transform: transformAt(to, size) },
    ],
    t
  );
  const anims = [move, ghost.animate(opacityFrames, linear(t))];

  const retarget = (rect) => {
    if (
      Math.abs(rect.left - target.left) +
        Math.abs(rect.top - target.top) +
        Math.abs(rect.width - target.width) +
        Math.abs(rect.height - target.height) >
      0.25
    ) {
      target = rect;
      move.effect.setKeyframes([
        { transform: transformAt(from, size) },
        { transform: transformAt(target, size) },
      ]);
    }
  };

  return { node: ghost, anims, retarget };
};

const HAND_OVER_TO_PILL = [
  { opacity: 0 },
  { opacity: 0, offset: 0.56 },
  { opacity: 1, offset: 0.7 },
  { opacity: 1 },
];

const HAND_OVER_TO_HERO = [
  { opacity: 0 },
  { opacity: 0, offset: 0.54 },
  { opacity: 1, offset: 0.68 },
  { opacity: 1 },
];

/* ---------- dialog -> pill ---------- */

const waitForPill = async () => {
  for (let i = 0; i < 3; i += 1) {
    const pill = document.querySelector(PILL);

    if (pill) {
      return pill;
    }

    // eslint-disable-next-line no-await-in-loop
    await new Promise((resolve) => window.requestAnimationFrame(resolve));
  }

  return null;
};

// [paper]: the dialog's paper, as it starts to leave. Returns false when the
// morph can't run (the caller then uses the plain exit).
export const morphDialogToPill = (paper, backdrop) => {
  if (!paper || typeof paper.animate !== 'function') {
    return false;
  }

  const from = rectOf(paper);
  const paperStyle = getComputedStyle(paper);
  const paperColor = paperStyle.backgroundColor;
  const paperShadow = paperStyle.boxShadow;
  const surface = makeSurface(paperShadow);
  const core = paper.querySelector(PAPER_CORE);
  const coreRect = core ? rectOf(core) : null;
  const t = timing();
  const lin = linear(t);
  const anims = [];
  const nodes = [surface];

  surface.style.backgroundColor = paperColor;
  Object.assign(surface.style, box(from));
  document.body.appendChild(surface);

  // the paper lends its body to the surface and its content fades out smoothly
  paper.style.background = 'transparent';
  paper.style.boxShadow = 'none';
  Array.from(paper.children).forEach((child) =>
    anims.push(
      child.animate(
        [
          { opacity: 1, transform: 'none' },
          {
            opacity: 0,
            transform: 'scale(0.97)',
            offset: 0.24,
            easing: EFFECTS_EASE,
          },
          { opacity: 0, transform: 'scale(0.97)' },
        ],
        lin
      )
    )
  );

  // the dialog's own scrim lies above the surface and would dim it on its way
  // to the pill: a copy of it fades out behind the surface instead
  if (backdrop) {
    const { backgroundColor, opacity } = getComputedStyle(backdrop);
    const scrim = fixedNode('div', SURFACE_Z - 1);

    scrim.style.right = '0';
    scrim.style.bottom = '0';
    scrim.style.backgroundColor = backgroundColor;
    document.body.appendChild(scrim);
    nodes.push(scrim);
    anims.push(
      scrim.animate([{ opacity }, { opacity: 0 }], {
        duration: 180,
        easing: EFFECTS_EASE,
        fill: 'forwards',
      }),
      backdrop.animate([{ opacity: 0 }, { opacity: 0 }], {
        duration: 180,
        fill: 'forwards',
      })
    );
  }

  waitForPill()
    .then((pill) => {
      if (pill) {
        // measured at rest: its own entrance (it grows from 80%) would give
        // a smaller rect, and the surface would land short of it
        pill.style.animation = 'none';
        pill.style.transition = 'none';
        // eslint-disable-next-line no-void
        void pill.offsetWidth;
      }

      // no pill (e.g. the transfer ended meanwhile): just fade the surface
      let to = pill
        ? rectOf(pill)
        : {
            left: from.left + from.width / 2 - 150,
            top: window.innerHeight - 132,
            width: 300,
            height: 56,
          };
      const pillStyle = pill ? getComputedStyle(pill) : null;
      const pillColor = pillStyle ? pillStyle.backgroundColor : paperColor;
      const pillShadow = pillStyle ? pillStyle.boxShadow : paperShadow;
      const pillTextColor = pillStyle ? pillStyle.color : '';

      // Geometry rides the spatial spring; colour/shadow glide on a smooth
      // non-overshooting effects curve so the hue never snaps or bounces.
      const surfaceFrames = () => [box(from), box(to)];
      const clipFrames = () => [
        { clipPath: clipFor(from, from) },
        { clipPath: clipFor(to, from) },
      ];
      const surfaceAnim = surface.animate(surfaceFrames(), t);
      const clipAnim = paper.animate(clipFrames(), t);

      anims.push(
        surfaceAnim,
        surface.animate(
          [
            { backgroundColor: paperColor, boxShadow: paperShadow, opacity: 1 },
            {
              backgroundColor: pillColor,
              boxShadow: pillShadow,
              opacity: pill ? 1 : 0,
            },
          ],
          effects(t, 0.84)
        ),
        clipAnim
      );

      let heroGhost = null;
      let pillIconGhost = null;
      const icon = pill?.querySelector(PILL_ICON) || null;

      if (core && coreRect) {
        const target = icon
          ? rectOf(icon)
          : {
              left: to.left + 6,
              top: to.top + 6,
              width: 44,
              height: 44,
            };

        // Cross-fade the light-blue hero into the pill's dark-ink icon while
        // the background shifts from dark surface to primary blue.
        heroGhost = flyClone(core, coreRect, target, t, [
          { opacity: 1 },
          { opacity: 1, offset: 0.14 },
          { opacity: 0, offset: 0.48, easing: EFFECTS_EASE },
          { opacity: 0 },
        ]);

        nodes.push(heroGhost.node);
        anims.push(...heroGhost.anims);

        if (icon) {
          pillIconGhost = flyClone(
            icon,
            coreRect,
            target,
            t,
            [
              { opacity: 0 },
              { opacity: 0, offset: 0.16 },
              { opacity: 1, offset: 0.48, easing: EFFECTS_EASE },
              { opacity: 1, offset: 0.58 },
              { opacity: 0, offset: 0.7 },
              { opacity: 0 },
            ],
            pillTextColor ? `color:${pillTextColor};` : ''
          );

          nodes.push(pillIconGhost.node);
          anims.push(...pillIconGhost.anims);
        }
      }

      if (pill) {
        // the pill shows only its content, on top of the arriving surface
        pill.style.background = 'transparent';
        pill.style.boxShadow = 'none';
        pill.style.zIndex = String(SURFACE_Z + 1);
        Array.from(pill.children).forEach((child) =>
          anims.push(
            child.animate(
              child.matches(PILL_ICON)
                ? HAND_OVER_TO_PILL
                : [
                    { opacity: 0, transform: 'translateX(-4px)' },
                    { opacity: 0, transform: 'translateX(-4px)', offset: 0.22 },
                    {
                      opacity: 1,
                      transform: 'none',
                      offset: 0.62,
                      easing: EFFECTS_EASE,
                    },
                    { opacity: 1, transform: 'none' },
                  ],
              lin
            )
          )
        );
      }

      let finished = false;
      const done = () => {
        if (finished) {
          return;
        }

        finished = true;
        nodes.forEach((node) => node.remove());
        anims.forEach((anim) => anim.cancel());
        paper.style.background = '';
        paper.style.boxShadow = '';

        if (pill) {
          ['background', 'boxShadow', 'zIndex'].forEach((key) => {
            pill.style[key] = '';
          });
          // eslint-disable-next-line no-void
          void pill.offsetWidth;
          pill.style.transition = '';
        }
      };

      // The pill is centered with translateX(-50%) and can shift a few pixels
      // if its percentage or label changes mid-flight: track it every frame
      // so the surface and flying icon land on the exact pixel with zero snap.
      const followPill = () => {
        if (finished || !pill || !pill.isConnected) {
          return;
        }

        const now = rectOf(pill);
        const moved =
          Math.abs(now.top - to.top) +
            Math.abs(now.left - to.left) +
            Math.abs(now.width - to.width) +
            Math.abs(now.height - to.height) >
          0.25;

        if (moved) {
          to = now;
          surfaceAnim.effect.setKeyframes(surfaceFrames());
          clipAnim.effect.setKeyframes(clipFrames());
        }

        if (icon && icon.isConnected) {
          const iconNow = rectOf(icon);

          if (heroGhost) {
            heroGhost.retarget(iconNow);
          }

          if (pillIconGhost) {
            pillIconGhost.retarget(iconNow);
          }
        }

        window.requestAnimationFrame(followPill);
      };

      if (pill) {
        window.requestAnimationFrame(followPill);
      }

      surfaceAnim.finished.then(done).catch(done);
      setTimeout(done, t.duration + 400);

      return null;
    })
    .catch(() => {});

  return true;
};

/* ---------- pill -> dialog ---------- */

// What the pill leaves behind when it opens the dialog again: its place,
// colour and a copy of it (it is gone once the dialog renders).
export const pillSnapshot = (pill) => {
  if (!pill) {
    return null;
  }

  const icon = pill.querySelector(PILL_ICON);
  const pillStyle = getComputedStyle(pill);

  return {
    container: true,
    rect: rectOf(pill),
    color: pillStyle.backgroundColor,
    textColor: pillStyle.color,
    shadow: pillStyle.boxShadow,
    iconRect: icon ? rectOf(icon) : null,
    copy: pill.cloneNode(true),
  };
};

// [node]: the dialog's container (the paper's parent), as it starts to enter
export const morphPillToDialog = (node, origin) => {
  const paper = node?.firstElementChild;

  if (!paper || typeof paper.animate !== 'function' || !origin?.rect) {
    return false;
  }

  let to = rectOf(paper);
  const from = origin.rect;
  const paperStyle = getComputedStyle(paper);
  const paperColor = paperStyle.backgroundColor;
  const paperShadow = paperStyle.boxShadow;
  const t = timing();
  const lin = linear(t);
  const anims = [];
  // inside the dialog's container: above its backdrop, below its paper
  const surface = makeSurface(origin.shadow || paperShadow);
  const nodes = [surface];

  surface.style.zIndex = '0';
  surface.style.backgroundColor = origin.color;
  node.insertBefore(surface, paper);

  const surfaceFrames = () => [box(from), box(to)];
  const surfaceAnim = surface.animate(surfaceFrames(), t);

  anims.push(
    surfaceAnim,
    surface.animate(
      [
        {
          backgroundColor: origin.color,
          boxShadow: origin.shadow || paperShadow,
        },
        { backgroundColor: paperColor, boxShadow: paperShadow },
      ],
      effects(t, 0.84)
    )
  );

  // the old pill's content leaves cleanly while its icon cross-fades into
  // the flying hero
  const { copy } = origin;

  if (copy) {
    copy.removeAttribute('data-transfer-pill');
    copy.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;margin:0;transform:none;animation:none;background:transparent;box-shadow:none;pointer-events:none;z-index:1301`;
    document.body.appendChild(copy);
    nodes.push(copy);
    Array.from(copy.children).forEach((child) => {
      if (!child.matches(PILL_ICON)) {
        anims.push(
          child.animate(
            [
              { opacity: 1 },
              { opacity: 0, offset: 0.16, easing: EFFECTS_EASE },
              { opacity: 0 },
            ],
            lin
          )
        );
      }
    });
  }

  // the paper's content arrives clipped to the growing surface — starting
  // early enough that the expanded dialog never sits empty mid-flight
  paper.style.background = 'transparent';
  paper.style.boxShadow = 'none';
  const clipFrames = () => [
    { clipPath: clipFor(from, to) },
    { clipPath: clipFor(to, to) },
  ];
  const clipAnim = paper.animate(clipFrames(), t);

  anims.push(clipAnim);
  Array.from(paper.children).forEach((child) =>
    anims.push(
      child.animate(
        [
          { opacity: 0, transform: 'translateY(8px)' },
          { opacity: 0, transform: 'translateY(8px)', offset: 0.18 },
          {
            opacity: 1,
            transform: 'none',
            offset: 0.58,
            easing: EFFECTS_EASE,
          },
          { opacity: 1, transform: 'none' },
        ],
        lin
      )
    )
  );

  const core = paper.querySelector(PAPER_CORE);
  let heroGhost = null;
  let pillIconGhost = null;
  let ghostStart = null;

  if (core) {
    anims.push(core.animate(HAND_OVER_TO_HERO, lin));
    // one frame later the hero has drawn itself: fly both icons together and
    // cross-fade from the pill's dark-ink icon into the light-blue hero
    window.requestAnimationFrame(() => {
      if (finished) {
        return;
      }

      const start = origin.iconRect || {
        left: from.left + 6,
        top: from.top + 6,
        width: 44,
        height: 44,
      };
      const target = rectOf(core);
      const remaining = { ...t, duration: Math.max(1, t.duration - 16) };
      const sourcePillIcon = copy?.querySelector(PILL_ICON);

      ghostStart = start;

      if (sourcePillIcon) {
        pillIconGhost = flyClone(
          sourcePillIcon,
          start,
          target,
          remaining,
          [
            { opacity: 1 },
            { opacity: 1, offset: 0.08 },
            { opacity: 0, offset: 0.36, easing: EFFECTS_EASE },
            { opacity: 0 },
          ],
          origin.textColor ? `color:${origin.textColor};` : ''
        );

        nodes.push(pillIconGhost.node);
        anims.push(...pillIconGhost.anims);
        sourcePillIcon.style.setProperty('opacity', '0');
      }

      heroGhost = flyClone(core, start, target, remaining, [
        { opacity: sourcePillIcon ? 0 : 1 },
        { opacity: sourcePillIcon ? 0 : 1, offset: 0.1 },
        { opacity: 1, offset: 0.4, easing: EFFECTS_EASE },
        { opacity: 1, offset: 0.56 },
        { opacity: 0, offset: 0.68 },
        { opacity: 0 },
      ]);

      nodes.push(heroGhost.node);
      anims.push(...heroGhost.anims);
    });
  }

  let finished = false;
  const done = () => {
    if (finished) {
      return;
    }

    finished = true;
    nodes.forEach((n) => n.remove());
    anims.forEach((anim) => anim.cancel());
    paper.style.background = '';
    paper.style.boxShadow = '';
  };

  // The dialog can still settle a few pixels after it is measured (its
  // numbers and text finish their layout): the surface, the clip and the
  // flying shapes follow its real place until they land.
  const follow = () => {
    if (finished) {
      return;
    }

    const now = rectOf(paper);
    const moved =
      Math.abs(now.top - to.top) +
        Math.abs(now.left - to.left) +
        Math.abs(now.width - to.width) +
        Math.abs(now.height - to.height) >
      0.5;

    if (moved) {
      to = now;
      surfaceAnim.effect.setKeyframes(surfaceFrames());
      clipAnim.effect.setKeyframes(clipFrames());
    }

    if (core && ghostStart) {
      const coreNow = rectOf(core);

      if (heroGhost) {
        heroGhost.retarget(coreNow);
      }

      if (pillIconGhost) {
        pillIconGhost.retarget(coreNow);
      }
    }

    window.requestAnimationFrame(follow);
  };

  window.requestAnimationFrame(follow);
  surfaceAnim.finished.then(done).catch(done);
  setTimeout(done, t.duration + 400);

  return true;
};

export const isContainerOrigin = (origin) => Boolean(origin?.container);
