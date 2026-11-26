import {
  m3Elevation,
  m3Motion,
  m3Shape,
  m3State,
  m3Type,
} from '../../styles/m3/tokens';
import { connectedButtonGroup } from '../../styles/m3/connectedButtonGroup';

// Developer tools: a Material 3 side sheet like the Transfers one, made of
// cards; choices are connected button groups (the same as "Sort by") and
// actions are filter/assist chips.
export const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    sheet: {
      width: 440,
      maxWidth: '94vw',
      borderRadius: `${m3Shape.large}px 0 0 ${m3Shape.large}px`,
      backgroundColor: m3.surfaceContainerLow,
      color: m3.onSurface,
      boxShadow: m3Elevation.level1,
    },
    header: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      padding: '24px 16px 8px 20px',
    },
    headerShape: {
      color: m3.tertiaryContainer,
      '& $headerIcon': { color: m3.onTertiaryContainer },
    },
    headerIcon: {},
    headerText: {
      flex: 1,
      minWidth: 0,
      display: 'flex',
      flexDirection: 'column',
    },
    title: {
      ...m3Type.headlineSmall,
      margin: 0,
      fontWeight: 600,
    },
    subtitle: {
      ...m3Type.bodySmall,
      color: m3.onSurfaceVariant,
    },
    iconButton: {
      display: 'grid',
      placeItems: 'center',
      width: 40,
      height: 40,
      border: 'none',
      borderRadius: 20,
      backgroundColor: 'transparent',
      color: m3.onSurfaceVariant,
      cursor: 'pointer',
      transition: `background-color ${m3Motion.fastEffects}, border-radius ${m3Motion.fastSpatial}`,
      '&:hover': { backgroundColor: `${m3.onSurface}14` },
      '&:active': { borderRadius: m3Shape.medium },
    },
    body: {
      flex: 1,
      overflowY: 'auto',
      padding: '4px 12px 24px',
    },

    /* one card per topic */
    card: {
      marginTop: 12,
      padding: '16px 16px 18px',
      borderRadius: m3Shape.extraLarge,
      backgroundColor: m3.surfaceContainerHigh,
    },
    cardHeader: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      marginBottom: 4,
    },
    cardShape: {
      color: m3.primaryContainer,
      '& $cardIcon': { color: m3.onPrimaryContainer },
    },
    cardIcon: {},
    cardTitle: {
      ...m3Type.titleMedium,
      margin: 0,
      fontWeight: 650,
    },
    cardText: {
      ...m3Type.bodySmall,
      margin: '2px 0 0',
      color: m3.onSurfaceVariant,
    },
    cardTop: {
      flex: 1,
      minWidth: 0,
    },
    field: {
      marginTop: 14,
    },
    fieldLabel: {
      ...m3Type.labelMedium,
      display: 'block',
      margin: '0 4px 6px',
      color: m3.onSurfaceVariant,
    },
    note: {
      ...m3Type.bodySmall,
      display: 'flex',
      gap: 8,
      alignItems: 'flex-start',
      marginTop: 14,
      padding: '10px 12px',
      borderRadius: m3Shape.medium,
      backgroundColor: m3.surfaceContainerHighest,
      color: m3.onSurfaceVariant,
    },

    /* choices: connected button groups */
    ...connectedButtonGroup(m3, {
      names: { group: 'group', button: 'groupButton', active: 'groupActive' },
      height: 36,
      paddingX: 12,
      narrowPaddingX: 10,
      count: 3,
    }),

    /* actions: chips that wrap */
    chips: {
      display: 'flex',
      flexWrap: 'wrap',
      gap: 8,
    },
    chip: {
      ...m3Type.labelLarge,
      position: 'relative',
      isolation: 'isolate',
      overflow: 'hidden',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: 32,
      padding: '0 14px 0 10px',
      border: `1px solid ${m3.outlineVariant}`,
      borderRadius: m3Shape.small,
      backgroundColor: 'transparent',
      color: m3.onSurfaceVariant,
      fontFamily: 'inherit',
      fontWeight: 600,
      cursor: 'pointer',
      outline: 'none',
      transition: `border-radius ${m3Motion.fastSpatial}, background-color ${m3Motion.defaultEffects}, color ${m3Motion.defaultEffects}, border-color ${m3Motion.defaultEffects}`,
      '&::before': {
        content: '""',
        position: 'absolute',
        inset: 0,
        zIndex: -1,
        backgroundColor: 'currentColor',
        opacity: 0,
        transition: `opacity ${m3Motion.fastEffects}`,
      },
      '&:hover::before': { opacity: m3State.hover },
      '&:active': { borderRadius: m3Shape.large },
      '&:active::before': { opacity: m3State.pressed },
      '&:focus-visible': {
        outline: `3px solid ${m3.secondary}`,
        outlineOffset: 2,
      },
    },
    chipActive: {
      borderColor: 'transparent',
      borderRadius: m3Shape.large,
      backgroundColor: m3.secondaryContainer,
      color: m3.onSecondaryContainer,
    },
    chipStrong: {
      borderColor: 'transparent',
      backgroundColor: m3.primary,
      color: m3.onPrimary,
    },
    chipError: {
      color: m3.error,
    },

    /* the fake phone's on/off row */
    switchRow: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    },
    switchLabel: {
      ...m3Type.bodyMedium,
      flex: 1,
    },
    phoneStatus: {
      ...m3Type.labelMedium,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      marginTop: 10,
      padding: '4px 10px 4px 8px',
      borderRadius: 12,
      backgroundColor: m3.tertiaryContainer,
      color: m3.onTertiaryContainer,
    },

    footer: {
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      margin: '20px 8px 0',
    },
    footerText: {
      ...m3Type.bodySmall,
      flex: 1,
      color: m3.onSurfaceVariant,
    },
  };
};
