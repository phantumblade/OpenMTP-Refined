import { m3Type, m3Shape, m3Motion } from '../../../styles/m3/tokens';
import { connectedButtonGroup } from '../../../styles/m3/connectedButtonGroup';
import { progressiveBlur } from '../../../styles/m3/progressiveBlur';

// "Sort by" as a Material 3 Expressive connected button group; the press
// (pinch, widen, spring back) is shared with the other connected groups.
const EMPHASIZED = 'cubic-bezier(0.2, 0, 0, 1)';
const SPRING = 'cubic-bezier(0.42, 1.67, 0.21, 0.9)';

export const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    // no band of its own: the bar floats over the files on a progressive
    // blur that fades out downwards, like the pane footer does upwards
    tableHeadCell: {
      border: `unset`,
      backgroundColor: 'transparent',
      position: 'sticky',
      top: 0,
      zIndex: 10,
      isolation: 'isolate',
      ...progressiveBlur(m3, { edge: 'top', fade: 24 }),
    },
    bar: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      minHeight: 56,
      padding: '0 16px',
    },
    // Both panes share the window equally. Keep the row height fixed so a
    // changing selection doesn't move the grid under the pointer.
    caption: {
      ...m3Type.labelLarge,
      color: m3.onSurfaceVariant,
      whiteSpace: 'nowrap',
      '@media (max-width: 1080px)': { display: 'none' },
    },
    ...connectedButtonGroup(m3),
    sortLabel: {},
    sortIcon: { display: 'none' },
    summary: {
      display: 'inline-flex',
      marginLeft: 'auto',
      gap: 2,
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
    },
    srOnly: {
      position: 'absolute',
      width: 1,
      height: 1,
      overflow: 'hidden',
      clipPath: 'inset(50%)',
    },
    chip: {
      ...m3Type.labelLargeEmphasized,
      display: 'inline-flex',
      alignItems: 'center',
      height: 34,
      gap: 5,
      padding: '0 12px',
      borderRadius: m3Shape.small,
      transition: `border-radius ${m3Motion.fastSpatial}, background-color ${m3Motion.defaultEffects}, color ${m3Motion.defaultEffects}`,
      '&:nth-child(2)': {
        borderTopLeftRadius: 'var(--selection-radius)',
        borderBottomLeftRadius: 'var(--selection-radius)',
      },
      '&:last-child': {
        borderTopRightRadius: 'var(--selection-radius)',
        borderBottomRightRadius: 'var(--selection-radius)',
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    quiet: {
      '--selection-radius': `${m3Shape.largeIncreased}px`,
      backgroundColor: m3.secondaryContainer,
      color: m3.onSecondaryContainer,
    },
    active: {
      '--selection-radius': `${m3Shape.large}px`,
      backgroundColor: m3.primaryContainer,
      color: m3.onPrimaryContainer,
    },
    warm: {
      '--selection-radius': `${m3Shape.medium}px`,
      backgroundColor: m3.tertiaryContainer,
      color: m3.onTertiaryContainer,
    },
    hot: {
      '--selection-radius': `${m3Shape.small}px`,
      backgroundColor: m3.tertiary,
      color: m3.onTertiary,
    },
    sizeIcon: {},
    unit: { fontWeight: 500 },
    hasSelection: {
      '@media (max-width: 1660px)': {
        '& $caption': { display: 'none' },
      },
      '@media (max-width: 1460px)': {
        gap: 6,
        padding: '0 8px',
        '& $chip': { padding: '0 8px' },
        '& $unit, & $sizeIcon': { display: 'none' },
      },
      '@media (max-width: 1280px)': {
        '& $sortLabel': { display: 'none' },
        '& $sortIcon': { display: 'inline-flex' },
      },
    },
    '@media (max-width: 1000px)': {
      bar: { gap: 4, padding: '0 6px' },
      hasSelection: {
        '& $chip': {
          ...m3Type.labelMedium,
          fontWeight: 700,
          padding: '0 6px',
          gap: 2,
        },
        '& $group $button': { padding: '0 7px' },
      },
    },
    '@media (max-width: 850px)': {
      sortLabel: { display: 'none' },
      sortIcon: { display: 'inline-flex' },
      bar: {
        '& $group $button': { padding: '0 5px' },
        '& $arrowShown': { marginLeft: 0 },
      },
    },
    arrow: {
      display: 'inline-flex',
      justifyContent: 'flex-end',
      width: 0,
      marginLeft: 0,
      overflow: 'hidden',
      opacity: 0,
      transform: 'scale(0.4)',
      transition: `width 250ms ${EMPHASIZED}, margin-left 250ms ${EMPHASIZED}, opacity 150ms linear, transform 300ms ${SPRING}`,
      '& > span': {
        transition: `transform 350ms ${SPRING}`,
      },
      '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
    },
    arrowShown: {
      width: 18,
      marginLeft: 6,
      opacity: 1,
      transform: 'none',
    },
    arrowDown: {
      '& > span': { transform: 'rotate(180deg)' },
    },
  };
};
