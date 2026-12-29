import { m3Motion } from '../../../styles/m3/tokens';

// the search bar and the "Sort by" bar above the files
const PANE_SEARCH_HEIGHT = 64;

export const SORT_BAR_HEIGHT = 56;

// a folder that opens faster than this never shows the veil
export const VEIL_DELAY_MS = 120;
// how long the veil takes to clear, uncovering the files
export const VEIL_EXIT_MS = 200;

// The files themselves are blurred, not what is behind the veil: the rows
// scrolled under the sort bar blur too, and the bar stays sharp.
export const blurredFiles = {
  '& tbody': {
    transition: `filter ${m3Motion.defaultEffects}, opacity ${m3Motion.defaultEffects}`,
  },
};
export const blurredFilesActive = {
  '& tbody': {
    filter: 'blur(12px)',
    opacity: 0.5,
    transition: `filter ${m3Motion.defaultEffects} ${VEIL_DELAY_MS}ms, opacity ${m3Motion.defaultEffects} ${VEIL_DELAY_MS}ms`,
  },
};

export const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    // over the files only: the search, the sort bar and the footer (which
    // floats above, at 6) stay sharp and usable
    root: {
      position: 'absolute',
      top: PANE_SEARCH_HEIGHT + SORT_BAR_HEIGHT,
      left: 1,
      right: 0,
      bottom: 0,
      zIndex: 5,
      display: 'grid',
      placeItems: 'center',
      color: m3.primary,
      opacity: 0,
      visibility: 'hidden',
      transition: `opacity ${m3Motion.defaultEffects}, visibility 0ms linear ${VEIL_EXIT_MS}ms`,
    },
    shape: {
      transform: 'scale(0.9)',
      transition: `transform ${m3Motion.defaultEffects}`,
      '@media (prefers-reduced-motion: reduce)': {
        transform: 'none',
        transition: 'none',
      },
    },
    shown: {
      opacity: 1,
      visibility: 'visible',
      transition: `opacity ${m3Motion.defaultEffects} ${VEIL_DELAY_MS}ms, visibility 0ms`,
      '& $shape': {
        transform: 'none',
        transition: `transform ${m3Motion.defaultSpatial} ${VEIL_DELAY_MS}ms`,
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      },
    },
  };
};
