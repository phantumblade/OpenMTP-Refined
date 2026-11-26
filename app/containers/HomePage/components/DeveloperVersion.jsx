import React, { PureComponent } from 'react';
import { connect } from 'react-redux';
import { bindActionCreators } from 'redux';
import classNames from 'classnames';
import { withStyles } from '@material-ui/core/styles';
import MaterialSymbol from '../../../components/m3/MaterialSymbol';
import { APP_VERSION } from '../../../constants/meta';
import { translate } from '../../../i18n';
import { setCommonSettings } from '../../Settings/actions';
import { makeAppLanguage, makeDeveloperMode } from '../../Settings/selectors';
import {
  DEV_UNLOCK_PRESSES,
  createUnlockCounter,
  requestDevPreview,
} from '../../../helpers/devMode';
import {
  BIT_FILLS,
  BIT_SHAPES,
  SPRING,
  bitSvg,
  prefersReducedMotion,
  springTiming,
} from '../../../components/m3/transferHero/engine';
import { m3Motion, m3Type } from '../../../styles/m3/tokens';

// The version in the side menu. Pressed seven times in a row it unlocks the
// developer mode, like Android's build number: every press squeezes it and
// fills it a step, from the third one a label says how many are left, the
// seventh bursts into little Material shapes and opens the developer
// tools. Once unlocked it shows a </> mark and opens them with one press.

const HINT_MS = 1800;

const styles = (theme) => {
  const { m3 } = theme.palette;

  return {
    root: {
      position: 'relative',
      display: 'inline-flex',
    },
    chip: {
      ...m3Type.labelMedium,
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 3,
      height: 22,
      padding: '0 7px',
      overflow: 'hidden',
      border: 'none',
      borderRadius: 11,
      backgroundColor: 'transparent',
      color: m3.primary,
      fontFamily: 'inherit',
      fontVariantNumeric: 'tabular-nums',
      cursor: 'pointer',
      outline: 'none',
      transition: `background-color ${m3Motion.defaultEffects}, color ${m3Motion.defaultEffects}`,
      '&:hover': { backgroundColor: `${m3.primary}14` },
      '&:focus-visible': { boxShadow: `0 0 0 2px ${m3.secondary}` },
    },
    // the presses so far, as a fill from the left
    fill: {
      position: 'absolute',
      inset: 0,
      backgroundColor: m3.primaryContainer,
      transformOrigin: 'left center',
      transform: 'scaleX(0)',
      transition: `transform ${m3Motion.fastSpatial}`,
    },
    label: {
      position: 'relative',
      display: 'inline-flex',
      alignItems: 'center',
      gap: 3,
    },
    // unlocked
    developer: {
      backgroundColor: m3.tertiaryContainer,
      color: m3.onTertiaryContainer,
      '&:hover': { backgroundColor: m3.tertiaryContainer },
    },
    unlocking: {
      backgroundColor: m3.primary,
      color: m3.onPrimary,
      '& $fill': { opacity: 0 },
    },
    // "3 more presses", above the version
    hint: {
      ...m3Type.labelMedium,
      position: 'absolute',
      left: '50%',
      bottom: 'calc(100% + 8px)',
      zIndex: 5,
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      height: 28,
      padding: '0 12px',
      borderRadius: 14,
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
      backgroundColor: m3.inverseSurface,
      color: m3.inverseOnSurface,
      fontWeight: 650,
      opacity: 0,
      transform: 'translateX(-50%) translateY(6px) scale(0.8)',
      transition: `opacity ${m3Motion.defaultEffects}, transform ${m3Motion.fastSpatial}`,
    },
    hintOn: {
      opacity: 1,
      transform: 'translateX(-50%) translateY(0) scale(1)',
    },
    hintDone: {
      backgroundColor: m3.primary,
      color: m3.onPrimary,
    },
    // the seven steps, under the hint text
    dots: {
      display: 'inline-flex',
      gap: 3,
      '& i': {
        width: 5,
        height: 5,
        borderRadius: '50%',
        backgroundColor: 'currentColor',
        opacity: 0.3,
        transition: `opacity ${m3Motion.fastEffects}, transform ${m3Motion.fastSpatial}`,
      },
    },
    dotOn: {
      opacity: '1 !important',
      transform: 'scale(1.25)',
    },
    burst: {
      position: 'absolute',
      left: '50%',
      top: '50%',
      width: 0,
      height: 0,
      pointerEvents: 'none',
      zIndex: 4,
    },
    bit: {
      position: 'absolute',
      lineHeight: 0,
    },
  };
};

class DeveloperVersion extends PureComponent {
  constructor(props) {
    super(props);

    this.chipRef = React.createRef();
    this.burstRef = React.createRef();
    this.counter = createUnlockCounter();
    this.state = { count: 0, hint: null, unlocking: false };
  }

  componentWillUnmount() {
    clearTimeout(this.resetTimer);
    clearTimeout(this.doneTimer);
  }

  t = (key, values) => {
    const { appLanguage } = this.props;

    return translate(appLanguage, key, values);
  };

  squeeze(amount) {
    const chip = this.chipRef.current;

    if (!chip || prefersReducedMotion()) {
      return;
    }

    chip.animate(
      [
        { transform: 'scale(1)' },
        { transform: `scale(${amount}, ${amount - 0.04})`, offset: 0.25 },
        { transform: 'scale(1)' },
      ],
      { ...springTiming(SPRING.fastSpatial), fill: 'none' }
    );
  }

  burst() {
    const { classes } = this.props;
    const layer = this.burstRef.current;

    if (!layer || prefersReducedMotion()) {
      return;
    }

    for (let k = 0; k < 10; k += 1) {
      const angle = (k / 10) * Math.PI * 2 + 0.2;
      const reach = k % 2 ? 26 : 38;
      const size = k % 2 ? 8 : 11;
      const node = document.createElement('span');

      node.className = classes.bit;
      node.innerHTML = bitSvg(
        BIT_SHAPES[(k * 5) % BIT_SHAPES.length],
        BIT_FILLS[k % 3],
        size,
        k * 30
      );
      node.style.left = `${-size / 2}px`;
      node.style.top = `${-size / 2}px`;
      layer.appendChild(node);
      node
        .animate(
          [
            { transform: 'translate(0, 0) scale(0)', opacity: 1 },
            {
              transform: `translate(${(Math.cos(angle) * reach * 0.7).toFixed(
                1
              )}px, ${(Math.sin(angle) * reach * 0.7).toFixed(1)}px) scale(1)`,
              opacity: 1,
              offset: 0.4,
            },
            {
              transform: `translate(${(Math.cos(angle) * reach).toFixed(
                1
              )}px, ${(Math.sin(angle) * reach).toFixed(
                1
              )}px) scale(0.4) rotate(${(k % 2 ? -1 : 1) * 120}deg)`,
              opacity: 0,
            },
          ],
          {
            duration: 900,
            delay: k * 15,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'both',
          }
        )
        .finished.then(() => node.remove())
        .catch(() => node.remove());
    }
  }

  onPress = () => {
    const { developerMode, actionSetCommonSettings } = this.props;

    if (developerMode) {
      this.squeeze(0.9);
      requestDevPreview('panel');

      return;
    }

    const step = this.counter.press();

    clearTimeout(this.resetTimer);
    this.squeeze(0.86);

    if (step.unlocked) {
      this.setState({ count: DEV_UNLOCK_PRESSES, hint: 0, unlocking: true });
      this.burst();
      actionSetCommonSettings({ key: 'developerMode', value: true });
      this.doneTimer = setTimeout(() => {
        this.setState({ count: 0, hint: null, unlocking: false });
        requestDevPreview('panel');
      }, 1100);

      return;
    }

    this.setState({ count: step.count, hint: step.hint });
    // a pause too long starts over: the fill empties again
    this.resetTimer = setTimeout(() => {
      this.counter.reset();
      this.setState({ count: 0, hint: null });
    }, HINT_MS);
  };

  hintText() {
    const { hint } = this.state;

    if (hint === 0) {
      return this.t('You are now a developer');
    }

    return this.t(hint === 1 ? '1 more press' : '{count} more presses', {
      count: hint,
    });
  }

  render() {
    const { classes, developerMode } = this.props;
    const { count, hint, unlocking } = this.state;
    const showHint = hint !== null;

    return (
      <span className={classes.root}>
        <span
          className={classNames(classes.hint, {
            [classes.hintOn]: showHint,
            [classes.hintDone]: hint === 0,
          })}
          role="status"
          aria-live="polite"
        >
          {hint === 0 ? (
            <MaterialSymbol name="code" size={16} weight={600} />
          ) : (
            <span className={classes.dots} aria-hidden="true">
              {Array.from({ length: DEV_UNLOCK_PRESSES }, (_, i) => (
                // eslint-disable-next-line react/no-array-index-key
                <i
                  key={i}
                  className={classNames({ [classes.dotOn]: i < count })}
                />
              ))}
            </span>
          )}
          {showHint && this.hintText()}
        </span>
        <button
          ref={this.chipRef}
          type="button"
          className={classNames(classes.chip, {
            [classes.developer]: developerMode && !unlocking,
            [classes.unlocking]: unlocking,
          })}
          onClick={this.onPress}
          title={developerMode ? this.t('Open the developer tools') : undefined}
          aria-label={
            developerMode
              ? this.t('Open the developer tools')
              : `${this.t('Version')} ${APP_VERSION}`
          }
        >
          <span
            className={classes.fill}
            style={{
              transform: `scaleX(${
                developerMode ? 0 : count / DEV_UNLOCK_PRESSES
              })`,
            }}
          />
          <span className={classes.label}>
            {(developerMode || unlocking) && (
              <MaterialSymbol name="code" size={14} weight={600} />
            )}
            {`v${APP_VERSION}`}
          </span>
        </button>
        <span ref={this.burstRef} className={classes.burst} />
      </span>
    );
  }
}

const mapStateToProps = (state) => ({
  appLanguage: makeAppLanguage(state),
  developerMode: makeDeveloperMode(state),
});

const mapDispatchToProps = (dispatch) =>
  bindActionCreators(
    {
      actionSetCommonSettings:
        ({ key, value }) =>
        (_, getState) => {
          dispatch(setCommonSettings({ key, value }, null, getState));
        },
    },
    dispatch
  );

export default connect(
  mapStateToProps,
  mapDispatchToProps
)(withStyles(styles)(DeveloperVersion));
