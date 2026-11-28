import { m3Motion } from '../../../styles/m3/tokens';

export const HERO_SIZE = 172;
export const RING_RADIUS = 74;

const reduced = '@media (prefers-reduced-motion: reduce)';

export const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    root: {
      position: 'relative',
      height: HERO_SIZE,
      transition: `margin-bottom ${m3Motion.defaultSpatial}`,
    },
    // room for the label sitting on the ring
    badged: {
      marginBottom: 14,
    },
    core: {
      position: 'absolute',
      left: '50%',
      top: 0,
      width: HERO_SIZE,
      height: HERO_SIZE,
      marginLeft: -HERO_SIZE / 2,
    },
    waves: {
      position: 'absolute',
      left: '50%',
      top: 0,
      width: HERO_SIZE,
      height: HERO_SIZE,
      marginLeft: -HERO_SIZE / 2,
      pointerEvents: 'none',
    },
    wave: {
      position: 'absolute',
      inset: 0,
      borderRadius: '50%',
      border: `4px solid ${m3.error}`,
      // a soft tinted band inside the ring (hex colour + alpha)
      background: `radial-gradient(circle, transparent 55%, ${m3.error}2e 72%, transparent 73%)`,
    },
    // in primary, for the finished copy
    waveSuccess: {
      borderColor: m3.primary,
      background: `radial-gradient(circle, transparent 55%, ${m3.primary}2e 72%, transparent 73%)`,
    },
    // a soft light behind the finished shape
    glow: {
      position: 'absolute',
      left: '50%',
      top: HERO_SIZE / 2,
      width: HERO_SIZE * 1.5,
      height: HERO_SIZE * 1.5,
      marginLeft: -HERO_SIZE * 0.75,
      marginTop: -HERO_SIZE * 0.75,
      borderRadius: '50%',
      pointerEvents: 'none',
      background: `radial-gradient(circle, ${m3.primary}47 0%, ${m3.primary}1f 38%, transparent 68%)`,
      opacity: 0,
      transform: 'scale(0.4)',
      transition: `opacity 600ms ease, transform 900ms ${'cubic-bezier(0.38, 1.21, 0.22, 1)'}`,
    },
    glowOn: {
      opacity: 1,
      transform: 'scale(1)',
      animation: '$glowBreath 4.2s ease-in-out 1s infinite',
      [reduced]: { animation: 'none' },
    },
    '@keyframes glowBreath': {
      '0%, 100%': { opacity: 1, transform: 'scale(1)' },
      '50%': { opacity: 0.7, transform: 'scale(0.94)' },
    },
    // three little shapes circling the finished one
    orbit: {
      position: 'absolute',
      left: '50%',
      top: HERO_SIZE / 2,
      width: 0,
      height: 0,
      pointerEvents: 'none',
      opacity: 0,
      transform: 'scale(0.3) rotate(-60deg)',
      transition: `opacity 400ms ease 350ms, transform 900ms cubic-bezier(0.38, 1.21, 0.22, 1) 350ms`,
    },
    orbitOn: {
      opacity: 1,
      transform: 'scale(1) rotate(0deg)',
      '& $orbitSpin': {
        animation: '$orbit 18s linear infinite',
        [reduced]: { animation: 'none' },
      },
    },
    orbitSpin: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
    },
    orbiter: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: 0,
      height: 0,
      display: 'grid',
      placeItems: 'center',
    },
    orbiterShape: {
      position: 'absolute',
      transform: 'translate(-50%, -50%)',
    },
    '@keyframes orbit': {
      from: { transform: 'rotate(0deg)' },
      to: { transform: 'rotate(360deg)' },
    },
    sparks: {
      position: 'absolute',
      inset: 0,
      overflow: 'visible',
      pointerEvents: 'none',
    },
    bit: {
      position: 'absolute',
      lineHeight: 0,
      willChange: 'transform, opacity',
    },
    bitLayer: {
      display: 'block',
      lineHeight: 0,
    },
    stopMark: {
      position: 'absolute',
      width: 16,
      height: 16,
      borderRadius: '50%',
      backgroundColor: m3.error,
      boxShadow: `0 0 0 3px ${m3.surfaceContainerHigh}`,
      '&::after': {
        content: '""',
        position: 'absolute',
        inset: -3,
        borderRadius: '50%',
        border: `2px solid ${m3.error}`,
        animation: '$stopPulse 1.8s cubic-bezier(0.2, 0.7, 0.3, 1) infinite',
        [reduced]: { animation: 'none' },
      },
    },
    '@keyframes stopPulse': {
      '0%': { transform: 'scale(0.8)', opacity: 0.9 },
      '70%, 100%': { transform: 'scale(2.1)', opacity: 0 },
    },
    shake: {
      animation: '$shake 520ms cubic-bezier(0.34, 0.8, 0.34, 1)',
      [reduced]: { animation: 'none' },
    },
    '@keyframes shake': {
      '0%, 100%': { transform: 'translateX(0)' },
      '15%': { transform: 'translateX(-7px) rotate(-3deg)' },
      '35%': { transform: 'translateX(6px) rotate(2deg)' },
      '55%': { transform: 'translateX(-4px) rotate(-1deg)' },
      '75%': { transform: 'translateX(2px)' },
    },
    // the label on the ring: the waiting and broken states in words
    badge: {
      position: 'absolute',
      left: '50%',
      top: HERO_SIZE - 22,
      zIndex: 2,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 7,
      height: 28,
      padding: '0 12px 0 10px',
      borderRadius: 14,
      fontSize: 12.5,
      fontWeight: 700,
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
      backgroundColor: m3.tertiary,
      color: m3.onTertiary,
      boxShadow: `0 0 0 4px ${m3.surfaceContainerHigh}`,
      opacity: 0,
      transform: 'translateX(-50%) translateY(6px) scale(0.6)',
      transition: `opacity ${m3Motion.defaultEffects}, transform ${m3Motion.fastSpatial}, background-color ${m3Motion.slowEffects}, color ${m3Motion.slowEffects}`,
    },
    badgeOn: {
      opacity: 1,
      transform: 'translateX(-50%) translateY(0) scale(1)',
      '& $bars i': {
        animation: '$barsBreath 1.6s ease-in-out infinite',
        [reduced]: { animation: 'none' },
      },
      '& $bars i:nth-child(2)': { animationDelay: '0.2s' },
    },
    badgeNeutral: {
      backgroundColor: m3.secondary,
      color: m3.onSecondary,
    },
    badgeError: {
      backgroundColor: m3.error,
      color: m3.onError,
    },
    bars: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 3,
      '& i': {
        width: 3.5,
        height: 11,
        borderRadius: 2,
        backgroundColor: 'currentColor',
      },
    },
    '@keyframes barsBreath': {
      '0%, 100%': { opacity: 1 },
      '50%': { opacity: 0.45 },
    },
  };
};
