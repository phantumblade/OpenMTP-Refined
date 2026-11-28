/* eslint-disable no-param-reassign */
// (this module styles the dialog's paper and the pill it is handed, for the
// length of the morph, and puts the styles back afterwards)
import { SPRING, springTiming } from '../components/m3/transferHero/engine';

// Transfer dialog <-> background pill as one container that changes size
// (Material 3 "container transform"). Scaling the dialog into the pill
// stretched its text and icons and left both visible at the end; here:
// - a plain surface with the container's colour, corners and shadow really
//   changes size (left/top/width/height) between the two rects;
// - the content going away fades out within the first sixth, clipped to the
//   surface; the content arriving fades in after the middle;
// - the living shape flies on its own, scaled evenly, between the dialog's
//   hero and the pill's icon, and hands over to the real one at the end.

const RADIUS = 28;
const PAPER_CORE = '[data-transfer-core]';
const PILL = '[data-transfer-pill]';
const PILL_ICON = '[data-transfer-pill-icon]';
// below the dialog (1300), above the app and the pill's usual layer (1200)
const SURFACE_Z = 1250;

const rectOf = (node) => {
  const r = node.getBoundingClientRect();

  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

const box = (r) => ({
  left: `${r.left}px`,
  top: `${r.top}px`,
  width: `${r.width}px`,
  height: `${r.height}px`,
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

const fixedNode = (tag, zIndex) => {
  const node = document.createElement(tag);

  node.style.cssText = `position:fixed;left:0;top:0;margin:0;pointer-events:none;z-index:${zIndex}`;

  return node;
};

const makeSurface = (shadow) => {
  const surface = fixedNode('div', SURFACE_Z);

  surface.style.borderRadius = `${RADIUS}px`;
  surface.style.boxShadow = shadow;

  return surface;
};

// a copy of the hero's shape, flying from [from] to [to] (its size scales
// evenly with the width of the rects)
const flyCore = (core, from, to, t) => {
  const ghost = core.cloneNode(true);
  const size = core.offsetWidth || 172;
  const at = (r) =>
    `translate(${(r.left + r.width / 2 - size / 2).toFixed(1)}px, ${(
      r.top +
      r.height / 2 -
      size / 2
    ).toFixed(1)}px) scale(${(r.width / size).toFixed(4)})`;

  ghost.removeAttribute('data-morph-target');
  ghost.removeAttribute('data-transfer-core');
  ghost.style.cssText = `position:fixed;left:0;top:0;width:${size}px;height:${size}px;margin:0;pointer-events:none;z-index:1302;transform-origin:center`;
  document.body.appendChild(ghost);

  let target = to;
  const move = ghost.animate(
    [{ transform: at(from) }, { transform: at(to) }],
    t
  );
  const anims = [
    move,
    // it hands over to the real shape at the other end
    ghost.animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.84 },
        { opacity: 0, offset: 0.92 },
        { opacity: 0 },
      ],
      linear(t)
    ),
  ];

  // follow the real shape if it moves while the copy flies to it
  const retarget = (rect) => {
    if (
      Math.abs(rect.left - target.left) + Math.abs(rect.top - target.top) >
      0.5
    ) {
      target = rect;
      move.effect.setKeyframes([
        { transform: at(from) },
        { transform: at(target) },
      ]);
    }
  };

  return { node: ghost, anims, retarget };
};

const HAND_OVER = [
  { opacity: 0 },
  { opacity: 0, offset: 0.84 },
  { opacity: 1, offset: 0.92 },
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
  const surface = makeSurface(paperStyle.boxShadow);
  const core = paper.querySelector(PAPER_CORE);
  const coreRect = core ? rectOf(core) : null;
  const t = timing();
  const lin = linear(t);
  const anims = [];
  const nodes = [surface];

  surface.style.backgroundColor = paperColor;
  Object.assign(surface.style, box(from));
  document.body.appendChild(surface);

  // the paper lends its body to the surface and its content leaves at once
  paper.style.background = 'transparent';
  paper.style.boxShadow = 'none';
  Array.from(paper.children).forEach((child) =>
    anims.push(
      child.animate(
        [{ opacity: 1 }, { opacity: 0, offset: 0.16 }, { opacity: 0 }],
        lin
      )
    )
  );

  if (backdrop) {
    anims.push(
      backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 120,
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
      const to = pill
        ? rectOf(pill)
        : {
            left: from.left + from.width / 2 - 150,
            top: window.innerHeight - 132,
            width: 300,
            height: 56,
          };
      const pillColor = pill
        ? getComputedStyle(pill).backgroundColor
        : paperColor;

      anims.push(
        surface.animate(
          [
            { ...box(from), backgroundColor: paperColor, opacity: 1 },
            { ...box(to), backgroundColor: pillColor, opacity: pill ? 1 : 0 },
          ],
          t
        ),
        paper.animate(
          [{ clipPath: clipFor(from, from) }, { clipPath: clipFor(to, from) }],
          t
        )
      );

      if (core && coreRect) {
        const icon = pill?.querySelector(PILL_ICON);
        const target = icon
          ? rectOf(icon)
          : {
              left: to.left + 6,
              top: to.top + 6,
              width: 44,
              height: 44,
            };
        const ghost = flyCore(core, coreRect, target, t);

        nodes.push(ghost.node);
        anims.push(...ghost.anims);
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
                ? HAND_OVER
                : [
                    { opacity: 0, transform: 'translateX(-6px)' },
                    { opacity: 0, transform: 'translateX(-6px)', offset: 0.5 },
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

      anims[anims.length - 1].finished.then(done).catch(done);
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

  return {
    container: true,
    rect: rectOf(pill),
    color: getComputedStyle(pill).backgroundColor,
    shadow: getComputedStyle(pill).boxShadow,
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
  const paperColor = getComputedStyle(paper).backgroundColor;
  const t = timing();
  const lin = linear(t);
  const anims = [];
  // inside the dialog's container: above its backdrop, below its paper
  const surface = makeSurface(
    origin.shadow || getComputedStyle(paper).boxShadow
  );
  const nodes = [surface];

  surface.style.zIndex = '0';
  node.insertBefore(surface, paper);

  const surfaceFrames = () => [
    { ...box(from), backgroundColor: origin.color },
    { ...box(to), backgroundColor: paperColor },
  ];
  const surfaceAnim = surface.animate(surfaceFrames(), t);

  anims.push(surfaceAnim);

  // the old pill's content leaves at once (its icon becomes the flying shape)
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
            [{ opacity: 1 }, { opacity: 0, offset: 0.1 }, { opacity: 0 }],
            lin
          )
        );
      }
    });
  }

  // the paper's content arrives clipped to the growing surface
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
        [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }],
        lin
      )
    )
  );

  const core = paper.querySelector(PAPER_CORE);
  let ghost = null;
  let ghostStart = null;

  if (core) {
    anims.push(core.animate(HAND_OVER, lin));
    // one frame later the hero has drawn itself: fly a copy of it out of
    // the pill's icon
    window.requestAnimationFrame(() => {
      const start = origin.iconRect || {
        left: from.left + 6,
        top: from.top + 6,
        width: 44,
        height: 44,
      };

      ghostStart = start;
      ghost = flyCore(core, start, rectOf(core), {
        ...t,
        duration: Math.max(1, t.duration - 16),
      });

      nodes.push(ghost.node);
      anims.push(...ghost.anims);
      copy?.querySelector(PILL_ICON)?.style.setProperty('opacity', '0');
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
  // flying shape follow its real place until they land, instead of landing
  // where it was and jumping at the end.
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

    if (ghost && core && ghostStart) {
      ghost.retarget(rectOf(core));
    }

    window.requestAnimationFrame(follow);
  };

  window.requestAnimationFrame(follow);
  surfaceAnim.finished.then(done).catch(done);
  setTimeout(done, t.duration + 400);

  return true;
};

export const isContainerOrigin = (origin) => Boolean(origin?.container);
