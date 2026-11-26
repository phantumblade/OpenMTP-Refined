import { m3Motion, m3Shape, m3Type } from '../../../styles/m3/tokens';

// File transfer dialog, Material 3 Expressive, "living shape". The dialog
// container itself (surfaceContainerHigh, 28px corners) comes from the
// global M3 overrides.
const reduced = '@media (prefers-reduced-motion: reduce)';
const SPATIAL_FAST = 'cubic-bezier(0.42, 1.67, 0.21, 0.9)';
// height of a phase in the connected group, and its outer corner
const STEP_HEIGHT = 34;

export const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    root: {
      '& .MuiDialog-paper': {
        overflow: 'hidden',
      },
    },
    header: {
      padding: '22px 24px 4px',
      textAlign: 'center',
    },
    title: {
      ...m3Type.headlineSmall,
      margin: 0,
      fontWeight: 600,
      color: m3.onSurface,
    },
    subtitle: {
      ...m3Type.bodyMedium,
      marginTop: 2,
      color: m3.onSurfaceVariant,
    },
    content: {
      paddingTop: 12,
      overflow: 'visible',
    },

    /* the big number under the hero */
    figure: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'baseline',
      gap: 4,
      marginTop: 8,
      lineHeight: 1,
      color: m3.onSurface,
    },
    figureValue: {
      fontSize: 46,
      fontWeight: 780,
      fontStretch: '122%',
      letterSpacing: '-0.03em',
      fontVariantNumeric: 'tabular-nums',
      // the rolling digits fade out at the top and the bottom instead of
      // being cut by an edge: each cell gets room above and below its
      // digit, masked with a soft gradient
      '& .char-slot': {
        padding: '0.24em 0',
        margin: '-0.24em 0',
        WebkitMaskImage:
          'linear-gradient(to bottom, transparent 0, #000 0.36em, #000 calc(100% - 0.36em), transparent 100%)',
      },
    },
    figureUnit: {
      ...m3Type.titleMedium,
      fontSize: 18,
      fontWeight: 700,
      color: m3.onSurfaceVariant,
    },
    figureError: {
      '& $figureValue': { color: m3.error },
    },
    meta: {
      ...m3Type.bodyMedium,
      marginTop: 6,
      textAlign: 'center',
      color: m3.onSurfaceVariant,
      fontVariantNumeric: 'tabular-nums',
    },
    fileName: {
      ...m3Type.labelLarge,
      minHeight: 20,
      marginTop: 2,
      overflow: 'hidden',
      textAlign: 'center',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: m3.onSurface,
    },

    /* the phases, as a connected button group */
    steps: {
      display: 'flex',
      justifyContent: 'center',
      gap: 2,
      margin: '14px 0 0',
      padding: 0,
      listStyle: 'none',
    },
    step: {
      ...m3Type.labelLarge,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      height: STEP_HEIGHT,
      padding: '0 12px 0 6px',
      borderRadius: m3Shape.small,
      backgroundColor: m3.surfaceContainerHighest,
      color: m3.onSurfaceVariant,
      fontWeight: 600,
      transition: `background-color ${m3Motion.slowEffects}, color ${m3Motion.slowEffects}, padding ${m3Motion.defaultSpatial}, border-radius ${m3Motion.defaultSpatial}`,
      '&:first-child': {
        borderRadius: `${STEP_HEIGHT / 2}px ${m3Shape.small}px ${
          m3Shape.small
        }px ${STEP_HEIGHT / 2}px`,
      },
      '&:last-child': {
        borderRadius: `${m3Shape.small}px ${STEP_HEIGHT / 2}px ${
          STEP_HEIGHT / 2
        }px ${m3Shape.small}px`,
      },
    },
    stepMark: {
      position: 'relative',
      display: 'grid',
      placeItems: 'center',
      width: 22,
      height: 22,
      borderRadius: '50%',
      backgroundColor: 'rgba(127, 127, 127, 0.16)',
      fontSize: 12,
      fontWeight: 750,
      '& > *': {
        gridArea: '1 / 1',
        transition: `opacity 200ms ease, transform 350ms ${SPATIAL_FAST}`,
      },
    },
    stepNumber: {},
    stepCheck: {
      opacity: 0,
      transform: 'scale(0.3)',
    },
    stepDots: {
      display: 'inline-flex',
      gap: 2,
      opacity: 0,
      transform: 'scale(0.3)',
      '& i': {
        width: 3,
        height: 3,
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        animation: '$dot 1s ease-in-out infinite',
        [reduced]: { animation: 'none' },
      },
      '& i:nth-child(2)': { animationDelay: '0.15s' },
      '& i:nth-child(3)': { animationDelay: '0.3s' },
    },
    '@keyframes dot': {
      '0%, 100%': { transform: 'translateY(0)' },
      '50%': { transform: 'translateY(-3px)' },
    },
    stepBars: {
      display: 'inline-flex',
      gap: 2,
      opacity: 0,
      transform: 'scale(0.3)',
      '& i': {
        width: 2.5,
        height: 9,
        borderRadius: 2,
        backgroundColor: 'currentColor',
      },
    },
    stepLabel: {
      whiteSpace: 'nowrap',
    },
    stepActive: {
      borderRadius: `${STEP_HEIGHT / 2}px !important`,
      paddingRight: 16,
      backgroundColor: m3.primary,
      color: m3.onPrimary,
      '& $stepNumber': { opacity: 0, transform: 'scale(0.3)' },
      '& $stepDots': { opacity: 1, transform: 'none' },
    },
    stepDone: {
      backgroundColor: m3.secondaryContainer,
      color: m3.onSecondaryContainer,
      '& $stepNumber': { opacity: 0, transform: 'scale(0.3)' },
      '& $stepCheck': { opacity: 1, transform: 'none' },
    },
    // waiting for "replace existing items?": the phase shows a pause
    stepPaused: {
      backgroundColor: m3.tertiaryContainer,
      color: m3.onTertiaryContainer,
      '& $stepDots': { opacity: 0, transform: 'scale(0.3)' },
      '& $stepBars': { opacity: 1, transform: 'none' },
    },

    status: {
      ...m3Type.bodyMedium,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 22,
      marginTop: 10,
      color: m3.onSurfaceVariant,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: '50%',
      backgroundColor: m3.primary,
      animation: '$pulse 1.6s cubic-bezier(0.34, 0.8, 0.34, 1) infinite',
      [reduced]: { animation: 'none' },
    },
    '@keyframes pulse': {
      '0%, 100%': { opacity: 1, transform: 'scale(1)' },
      '50%': { opacity: 0.35, transform: 'scale(0.7)' },
    },
    statusStalled: {
      color: m3.tertiary,
      fontWeight: 600,
      '& $statusDot': { backgroundColor: m3.tertiary },
    },

    conflictBox: {
      ...m3Type.bodyMedium,
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
      marginTop: 14,
      padding: '12px 16px',
      borderRadius: m3Shape.large,
      backgroundColor: m3.tertiaryContainer,
      color: m3.onTertiaryContainer,
      animation: `$cardIn 500ms ${SPATIAL_FAST} both`,
      '& b': { fontWeight: 650 },
      [reduced]: { animation: 'none' },
    },
    '@keyframes cardIn': {
      from: { opacity: 0, transform: 'translateY(12px)' },
      to: { opacity: 1, transform: 'none' },
    },

    // completed: four connected tiles (outer corners 20, inner 8, 2px
    // apart), each with its own small shape; they come out of the hero
    summary: {
      display: 'flex',
      gap: 2,
      margin: '16px 0 0',
    },
    summaryCell: {
      flex: '1 1 0',
      minWidth: 0,
      display: 'grid',
      justifyItems: 'center',
      alignContent: 'start',
      gap: 3,
      padding: '14px 6px 12px',
      borderRadius: m3Shape.small,
      backgroundColor: m3.surfaceContainerHighest,
      animation: '$tileOut 560ms cubic-bezier(0.38, 1.21, 0.22, 1) both',
      '&:first-child': {
        borderRadius: `${m3Shape.largeIncreased}px ${m3Shape.small}px ${m3Shape.small}px ${m3Shape.largeIncreased}px`,
      },
      '&:last-child': {
        borderRadius: `${m3Shape.small}px ${m3Shape.largeIncreased}px ${m3Shape.largeIncreased}px ${m3Shape.small}px`,
      },
      '&:only-child': { borderRadius: m3Shape.largeIncreased },
      '&:nth-child(1)': { animationDelay: '120ms' },
      '&:nth-child(2)': { animationDelay: '180ms' },
      '&:nth-child(3)': { animationDelay: '240ms' },
      '&:nth-child(4)': { animationDelay: '300ms' },
      [reduced]: { animation: 'none' },
    },
    '@keyframes tileOut': {
      from: { opacity: 0, transform: 'translateY(-60px) scale(0.4)' },
      to: { opacity: 1, transform: 'none' },
    },
    summaryShape: {
      marginBottom: 5,
      animation: `$shapeIn 420ms ${SPATIAL_FAST} both`,
      animationDelay: '300ms',
      [reduced]: { animation: 'none' },
    },
    '@keyframes shapeIn': {
      from: { transform: 'scale(0) rotate(-120deg)' },
      to: { transform: 'none' },
    },
    summaryValue: {
      margin: 0,
      fontSize: 22,
      lineHeight: 1.15,
      fontWeight: 760,
      fontStretch: '112%',
      letterSpacing: '-0.01em',
      whiteSpace: 'nowrap',
      fontVariantNumeric: 'tabular-nums',
      color: m3.onSurface,
      '& small': {
        marginLeft: 3,
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: 0,
        color: m3.onSurfaceVariant,
      },
    },
    summaryLabel: {
      ...m3Type.labelMedium,
      color: m3.onSurfaceVariant,
    },
    noteBox: {
      ...m3Type.bodyMedium,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginTop: 12,
      padding: '12px 16px',
      borderRadius: m3Shape.large,
      backgroundColor: m3.secondaryContainer,
      color: m3.onSecondaryContainer,
    },
    errorBox: {
      ...m3Type.bodyMedium,
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
      marginTop: 14,
      padding: '12px 16px',
      borderRadius: m3Shape.large,
      backgroundColor: m3.errorContainer,
      color: m3.onErrorContainer,
      animation: `$cardIn 500ms ${SPATIAL_FAST} both`,
      [reduced]: { animation: 'none' },
    },
    actions: {
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '18px 24px 22px',
    },
    diagnosticId: {
      ...m3Type.labelSmall,
      flex: 1,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      color: m3.onSurfaceVariant,
      opacity: 0.7,
      fontVariantNumeric: 'tabular-nums',
    },
    actionButtons: {
      display: 'inline-flex',
      gap: 8,
      flexShrink: 0,
    },
  };
};
