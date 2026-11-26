import React, { PureComponent } from 'react';
import { connect } from 'react-redux';
import classNames from 'classnames';
import Drawer from '@material-ui/core/Drawer';
import Switch from '@material-ui/core/Switch';
import { withStyles } from '@material-ui/core/styles';
import M3Shape from '../../components/m3/M3Shape';
import MaterialSymbol from '../../components/m3/MaterialSymbol';
import PhotoBackupGuide from '../HomePage/components/PhotoBackupGuide';
import { styles } from './styles';
import { translate } from '../../i18n';
import { APP_VERSION } from '../../constants/meta';
import { DEVICES_DEFAULT_PATH } from '../../constants';
import {
  APP_ACCENT_COLOR_TYPE,
  APP_COLOR_STYLE_TYPE,
  APP_FONT_FAMILY_TYPE,
  APP_THEME_MODE_TYPE,
  DEVICE_TYPE,
} from '../../enums';
import { setCommonSettings } from '../Settings/actions';
import {
  makeAppAccentColor,
  makeAppColorStyle,
  makeAppFontFamily,
  makeAppLanguage,
  makeAppThemeMode,
  makeAppUiScale,
  makeHideHiddenFiles,
} from '../Settings/selectors';
import {
  initializeMtp,
  resetMtpSession,
  setFolderAccessRequest,
} from '../HomePage/actions';
import { makeMtpDevice } from '../HomePage/selectors';
import { throwAlert } from '../Alerts/actions';
import {
  FAKE_PHONE_CONNECTIONS,
  FAKE_PHONE_MODELS,
  FAKE_TRANSFER_PROBLEMS,
  getDevOptions,
  onDevPreview,
  requestDevPreview,
  setDevOptions,
  subscribeToDevOptions,
} from '../../helpers/devMode';
import { resetFakePhone } from '../../helpers/devPhone';
import {
  playDevTransferScene,
  stopDevTransfer,
} from '../../helpers/devTransferSim';
import { simulateAppUpdateStatus } from '../../helpers/appUpdateStatus';
import { UI_SCALE_STEPS } from '../../helpers/uiScale';

// Developer tools (developer mode): every state of the app on demand, with
// the app's own screens. Opened from the version in the side menu once the
// developer mode is unlocked (see DeveloperVersion).

const TRANSFER_SCENES = [
  ['checking', 'Check', 'search'],
  ['conflict', 'Conflict', 'file_copy'],
  ['preparing', 'Preparation', 'inventory_2'],
  ['transferring', 'Copy', 'sync'],
  ['stall', 'Phone stopped', 'hourglass_top'],
  ['background', 'In the background', 'close_fullscreen'],
  ['completed', 'Completed', 'check_circle'],
  ['note', 'With a note', 'info'],
  ['failed', 'Error', 'error'],
];

const CONNECTION_LABELS = {
  ok: ['Connected', 'smartphone'],
  ErrorMtpDetectFailed: ['No phone', 'mobile_off'],
  ErrorDeviceLocked: ['Locked', 'lock'],
  ErrorAllowStorageAccess: ['Allow access', 'touch_app'],
  ErrorDeviceSetup: ['USB mode', 'usb'],
  ErrorMultipleDevice: ['Two phones', 'devices'],
  ErrorNoStorage: ['No storage', 'sd_card_alert'],
};

const PROBLEM_LABELS = {
  none: 'None',
  stall: 'Stops for a while',
  fail: 'Breaks at 60%',
  storageFull: 'Storage full',
};

const WHATS_NEW_FROM = ['4.0.0', '4.1.2', '4.1.7'];

const ACCENT_LABELS = {
  system: 'Like macOS',
  blue: 'Blue',
  purple: 'Purple',
  pink: 'Pink',
  red: 'Red',
  orange: 'Orange',
  yellow: 'Yellow',
  green: 'Green',
};

const FONT_LABELS = {
  googleSansFlex: 'Google Sans Flex',
  system: 'System',
  facultyGlyphic: 'Faculty Glyphic',
  allo: 'Allo',
};

// the next version, for a preview of the What's new panel to come
const nextPatch = (version) => {
  const [major, minor, patch] = version.split('.').map(Number);

  return `${major}.${minor}.${patch + 1}`;
};

class DevPanel extends PureComponent {
  constructor(props) {
    super(props);

    this.state = {
      open: false,
      options: getDevOptions(),
      toPhone: false,
      scene: null,
      guideOpen: false,
    };
  }

  componentDidMount() {
    this.unsubscribePanel = onDevPreview('panel', () =>
      this.setState({ open: true })
    );
    this.unsubscribeOptions = subscribeToDevOptions((options) =>
      this.setState({ options })
    );
  }

  componentWillUnmount() {
    this.unsubscribePanel();
    this.unsubscribeOptions();
  }

  t = (key, values) => {
    const { appLanguage } = this.props;

    return translate(appLanguage, key, values);
  };

  close = () => this.setState({ open: false });

  // the panel steps aside so what it shows can be seen
  showAndClose = (fn) => {
    this.close();
    setTimeout(fn, 220);
  };

  /* ---------- transfer dialog ---------- */

  playScene = (scene) => {
    const { dispatch } = this.props;
    const { toPhone } = this.state;

    this.setState({ scene });
    this.showAndClose(() => playDevTransferScene(dispatch, scene, { toPhone }));
  };

  /* ---------- fake phone ---------- */

  reconnect = () => {
    const { dispatch, hideHiddenFiles } = this.props;

    dispatch(resetMtpSession());
    dispatch((_, getState) =>
      dispatch(
        initializeMtp(
          {
            filePath: DEVICES_DEFAULT_PATH[DEVICE_TYPE.mtp],
            ignoreHidden: Boolean(hideHiddenFiles?.[DEVICE_TYPE.mtp]),
            changeLegacyMtpStorageOnlyOnDeviceChange: false,
            deviceType: DEVICE_TYPE.mtp,
          },
          getState
        )
      )
    );
  };

  // [reconnect]: the change is seen only when the phone connects again
  setOption = (patch, { reconnect = false } = {}) => {
    setDevOptions(patch);

    if (reconnect) {
      this.reconnect();
    }
  };

  /* ---------- screens ---------- */

  alert = (variant, message) => {
    const { dispatch } = this.props;

    dispatch(throwAlert({ message, variant, autoHideDuration: 6000 }));
  };

  setting = (key, value) => {
    const { dispatch } = this.props;

    dispatch((_, getState) =>
      dispatch(setCommonSettings({ key, value }, null, getState))
    );
  };

  turnOff = () => {
    stopDevTransfer();
    simulateAppUpdateStatus(null);

    if (getDevOptions().fakePhone) {
      this.setOption({ fakePhone: false }, { reconnect: true });
    }

    this.setting('developerMode', false);
    this.close();
  };

  /* ---------- building blocks ---------- */

  renderCard({ shape, icon, title, text, children }) {
    const { classes } = this.props;

    return (
      <section className={classes.card}>
        <div className={classes.cardHeader}>
          <M3Shape
            shape={shape}
            size={40}
            color="currentColor"
            className={classes.cardShape}
          >
            <MaterialSymbol
              name={icon}
              size={22}
              fill={1}
              className={classes.cardIcon}
            />
          </M3Shape>
          <div className={classes.cardTop}>
            <h3 className={classes.cardTitle}>{title}</h3>
            {text && <p className={classes.cardText}>{text}</p>}
          </div>
        </div>
        {children}
      </section>
    );
  }

  renderField(label, children) {
    const { classes } = this.props;

    return (
      <div className={classes.field}>
        {label && <span className={classes.fieldLabel}>{label}</span>}
        {children}
      </div>
    );
  }

  // a connected button group: one choice out of a few
  renderGroup(options, value, onChange, label) {
    const { classes } = this.props;

    return (
      <div className={classes.group} role="group" aria-label={label}>
        {options.map(([optionValue, optionLabel]) => (
          <button
            key={String(optionValue)}
            type="button"
            aria-pressed={optionValue === value}
            className={classNames(classes.groupButton, {
              [classes.groupActive]: optionValue === value,
            })}
            onClick={() => onChange(optionValue)}
          >
            {optionLabel}
          </button>
        ))}
      </div>
    );
  }

  renderChip({ key, label, icon, onClick, active, strong, danger }) {
    const { classes } = this.props;

    return (
      <button
        key={key}
        type="button"
        className={classNames(classes.chip, {
          [classes.chipActive]: active,
          [classes.chipStrong]: strong,
          [classes.chipError]: danger,
        })}
        aria-pressed={active === undefined ? undefined : Boolean(active)}
        onClick={onClick}
      >
        {(icon || active) && (
          <MaterialSymbol
            name={active ? 'check' : icon}
            size={18}
            weight={600}
          />
        )}
        {label}
      </button>
    );
  }

  /* ---------- sections ---------- */

  renderTransfer() {
    const { classes } = this.props;
    const { toPhone, scene } = this.state;

    return this.renderCard({
      shape: 'Cookie9Sided',
      icon: 'sync',
      title: this.t('Transfer window'),
      text: this.t(
        'The real dialog and pill with a made-up copy: no phone needed.'
      ),
      children: (
        <>
          {this.renderField(
            this.t('Direction'),
            this.renderGroup(
              [
                [false, this.t('Phone → Mac')],
                [true, this.t('Mac → Phone')],
              ],
              toPhone,
              (value) => this.setState({ toPhone: value }),
              this.t('Direction')
            )
          )}
          {this.renderField(
            this.t('Show a state'),
            <div className={classes.chips}>
              {TRANSFER_SCENES.map(([id, label, icon]) =>
                this.renderChip({
                  key: id,
                  label: this.t(label),
                  icon,
                  active: scene === id ? true : undefined,
                  onClick: () => this.playScene(id),
                })
              )}
            </div>
          )}
          {this.renderField(
            null,
            <div className={classes.chips}>
              {this.renderChip({
                key: 'all',
                label: this.t('Play the whole copy'),
                icon: 'play_arrow',
                strong: true,
                onClick: () => this.playScene('all'),
              })}
              {this.renderChip({
                key: 'stop',
                label: this.t('Close the copy'),
                icon: 'stop',
                onClick: () => {
                  this.setState({ scene: null });
                  stopDevTransfer();
                },
              })}
            </div>
          )}
        </>
      ),
    });
  }

  renderPhone() {
    const { classes, mtpDevice } = this.props;
    const { options } = this.state;
    const on = options.fakePhone;

    return this.renderCard({
      shape: 'Pill',
      icon: 'smartphone',
      title: this.t('Fake phone'),
      text: this.t(
        'A phone with photos, videos and folders that answers like a real one: browse, select, drag and copy with everything the app does.'
      ),
      children: (
        <>
          {this.renderField(
            null,
            <div className={classes.switchRow}>
              <span className={classes.switchLabel}>
                {this.t('Use the fake phone instead of the USB one')}
              </span>
              <Switch
                checked={on}
                onChange={(event) =>
                  this.setOption(
                    { fakePhone: event.target.checked },
                    { reconnect: true }
                  )
                }
                inputProps={{ 'aria-label': this.t('Fake phone') }}
              />
            </div>
          )}

          {on && (
            <>
              {mtpDevice?.isAvailable && (
                <span className={classes.phoneStatus}>
                  <MaterialSymbol name="check_circle" size={16} fill={1} />
                  {this.t('Connected')}
                </span>
              )}
              {this.renderField(
                this.t('Model'),
                this.renderGroup(
                  FAKE_PHONE_MODELS.map(({ id, manufacturer, model }) => [
                    id,
                    id === 'pixel'
                      ? model
                      : `${
                          manufacturer === 'samsung' ? 'Galaxy' : manufacturer
                        } ${id === 'galaxy' ? 'S24' : '13T'}`,
                  ]),
                  options.fakePhoneModel,
                  (value) =>
                    this.setOption(
                      { fakePhoneModel: value },
                      { reconnect: true }
                    ),
                  this.t('Model')
                )
              )}
              {this.renderField(
                this.t('SD card'),
                this.renderGroup(
                  [
                    [true, this.t('With SD card')],
                    [false, this.t('Internal memory only')],
                  ],
                  options.fakePhoneCard,
                  (value) =>
                    this.setOption(
                      { fakePhoneCard: value },
                      { reconnect: true }
                    ),
                  this.t('SD card')
                )
              )}
              {this.renderField(
                this.t('When it connects'),
                <div className={classes.chips}>
                  {FAKE_PHONE_CONNECTIONS.map((id) =>
                    this.renderChip({
                      key: id,
                      label: this.t(CONNECTION_LABELS[id][0]),
                      icon: CONNECTION_LABELS[id][1],
                      active:
                        options.fakePhoneConnection === id ? true : undefined,
                      onClick: () =>
                        this.setOption(
                          { fakePhoneConnection: id },
                          { reconnect: true }
                        ),
                    })
                  )}
                </div>
              )}
              {this.renderField(
                this.t('During the next copies'),
                <div className={classes.chips}>
                  {FAKE_TRANSFER_PROBLEMS.map((id) =>
                    this.renderChip({
                      key: id,
                      label: this.t(PROBLEM_LABELS[id]),
                      active:
                        options.fakeTransferProblem === id ? true : undefined,
                      onClick: () =>
                        this.setOption({ fakeTransferProblem: id }),
                    })
                  )}
                </div>
              )}
              {this.renderField(
                this.t('Copy speed'),
                this.renderGroup(
                  [
                    ['slow', this.t('Slow')],
                    ['normal', this.t('Normal')],
                    ['fast', this.t('Fast')],
                  ],
                  options.fakeTransferSpeed,
                  (value) => this.setOption({ fakeTransferSpeed: value }),
                  this.t('Copy speed')
                )
              )}
              {this.renderField(
                null,
                <div className={classes.chips}>
                  {this.renderChip({
                    key: 'reconnect',
                    label: this.t('Connect again'),
                    icon: 'usb',
                    onClick: this.reconnect,
                  })}
                  {this.renderChip({
                    key: 'reset',
                    label: this.t('Restore its files'),
                    icon: 'restart_alt',
                    onClick: () => {
                      resetFakePhone();
                      this.reconnect();
                    },
                  })}
                </div>
              )}
              <div className={classes.note}>
                <MaterialSymbol name="info" size={18} />
                <span>
                  {this.t(
                    'Copies from the fake phone write small test pictures on the Mac, in the folder you paste into; copies to it stay in memory until the app is closed.'
                  )}
                </span>
              </div>
            </>
          )}
        </>
      ),
    });
  }

  renderScreens() {
    const { classes, dispatch } = this.props;
    const next = nextPatch(APP_VERSION);

    return this.renderCard({
      shape: 'Sunny',
      icon: 'web_stories',
      title: this.t('Screens and messages'),
      text: this.t('Open the app’s panels and messages as users see them.'),
      children: (
        <>
          {this.renderField(
            this.t('What’s new'),
            <div className={classes.chips}>
              {this.renderChip({
                key: 'welcome',
                label: this.t('First launch'),
                icon: 'waving_hand',
                onClick: () =>
                  this.showAndClose(() =>
                    requestDevPreview('whatsNew', { from: null })
                  ),
              })}
              {WHATS_NEW_FROM.map((from) =>
                this.renderChip({
                  key: from,
                  label: this.t('Updating from {version}', { version: from }),
                  icon: 'update',
                  onClick: () =>
                    this.showAndClose(() =>
                      requestDevPreview('whatsNew', { from })
                    ),
                })
              )}
              {this.renderChip({
                key: 'next',
                label: this.t('Next version ({version})', { version: next }),
                icon: 'new_releases',
                onClick: () =>
                  this.showAndClose(() =>
                    requestDevPreview('whatsNew', {
                      from: APP_VERSION,
                      to: next,
                    })
                  ),
              })}
            </div>
          )}
          {this.renderField(
            this.t('App update in the side menu'),
            <div className={classes.chips}>
              {[
                ['available', 'Available', 'download'],
                ['downloading', 'Downloading', 'downloading'],
                ['ready', 'Ready to install', 'upgrade'],
              ].map(([state, label, icon]) =>
                this.renderChip({
                  key: state,
                  label: this.t(label),
                  icon,
                  onClick: () =>
                    this.showAndClose(() =>
                      simulateAppUpdateStatus({
                        state,
                        version: next,
                        percent: state === 'downloading' ? 42 : 0,
                      })
                    ),
                })
              )}
              {this.renderChip({
                key: 'real',
                label: this.t('Back to the real one'),
                icon: 'undo',
                onClick: () => simulateAppUpdateStatus(null),
              })}
            </div>
          )}
          {this.renderField(
            this.t('Dialogs'),
            <div className={classes.chips}>
              {this.renderChip({
                key: 'guide',
                label: this.t('Photo backup guide'),
                icon: 'add_photo_alternate',
                onClick: () => this.setState({ guideOpen: true }),
              })}
              {this.renderChip({
                key: 'folder',
                label: this.t('Access to a protected folder'),
                icon: 'folder_managed',
                onClick: () =>
                  this.showAndClose(() =>
                    dispatch(
                      setFolderAccessRequest({
                        folderId: 'documents',
                        filePath: `${process.env.HOME || ''}/Documents`,
                        ignoreHidden: true,
                        status: null,
                      })
                    )
                  ),
              })}
            </div>
          )}
          {this.renderField(
            this.t('Messages at the bottom'),
            <div className={classes.chips}>
              {this.renderChip({
                key: 'success',
                label: this.t('Success'),
                icon: 'check_circle',
                onClick: () =>
                  this.alert('success', this.t('Test message: all went well.')),
              })}
              {this.renderChip({
                key: 'info',
                label: this.t('Information'),
                icon: 'info',
                onClick: () =>
                  this.alert(
                    'info',
                    this.t('Test message: something to know.')
                  ),
              })}
              {this.renderChip({
                key: 'error',
                label: this.t('Error'),
                icon: 'error',
                onClick: () =>
                  this.alert(
                    'error',
                    this.t('Test message: something went wrong.')
                  ),
              })}
            </div>
          )}
        </>
      ),
    });
  }

  renderLook() {
    const {
      appThemeMode,
      appColorStyle,
      appAccentColor,
      appFontFamily,
      appUiScale,
      classes,
    } = this.props;

    return this.renderCard({
      shape: 'Flower',
      icon: 'palette',
      title: this.t('Look'),
      text: this.t('Switch quickly to check every screen in every look.'),
      children: (
        <>
          {this.renderField(
            this.t('Theme'),
            this.renderGroup(
              [
                [APP_THEME_MODE_TYPE.auto, this.t('Auto')],
                [APP_THEME_MODE_TYPE.light, this.t('Light')],
                [APP_THEME_MODE_TYPE.dark, this.t('Dark')],
              ],
              appThemeMode,
              (value) => this.setting('appThemeMode', value),
              this.t('Theme')
            )
          )}
          {this.renderField(
            this.t('Style'),
            this.renderGroup(
              [
                [APP_COLOR_STYLE_TYPE.classic, this.t('Classic')],
                [APP_COLOR_STYLE_TYPE.vibrant, 'Expressive'],
              ],
              appColorStyle,
              (value) => this.setting('appColorStyle', value),
              this.t('Style')
            )
          )}
          {this.renderField(
            this.t('Colour'),
            <div className={classes.chips}>
              {Object.values(APP_ACCENT_COLOR_TYPE).map((accent) =>
                this.renderChip({
                  key: accent,
                  label: this.t(ACCENT_LABELS[accent]),
                  active: appAccentColor === accent ? true : undefined,
                  onClick: () => this.setting('appAccentColor', accent),
                })
              )}
            </div>
          )}
          {this.renderField(
            this.t('Typeface'),
            <div className={classes.chips}>
              {Object.values(APP_FONT_FAMILY_TYPE).map((font) =>
                this.renderChip({
                  key: font,
                  label:
                    font === 'system'
                      ? this.t(FONT_LABELS[font])
                      : FONT_LABELS[font],
                  active: appFontFamily === font ? true : undefined,
                  onClick: () => this.setting('appFontFamily', font),
                })
              )}
            </div>
          )}
          {this.renderField(
            this.t('Interface size'),
            <div className={classes.chips}>
              {UI_SCALE_STEPS.map((step) =>
                this.renderChip({
                  key: step,
                  label: `${step}%`,
                  active: appUiScale === step ? true : undefined,
                  onClick: () => this.setting('appUiScale', step),
                })
              )}
            </div>
          )}
        </>
      ),
    });
  }

  render() {
    const { classes, appLanguage } = this.props;
    const { open, guideOpen } = this.state;

    return (
      <>
        <Drawer
          anchor="right"
          open={open}
          onClose={this.close}
          classes={{ paper: classes.sheet }}
        >
          <header className={classes.header}>
            <M3Shape
              shape="Cookie6Sided"
              size={44}
              color="currentColor"
              className={classes.headerShape}
            >
              <MaterialSymbol
                name="code"
                size={24}
                weight={600}
                className={classes.headerIcon}
              />
            </M3Shape>
            <div className={classes.headerText}>
              <h2 className={classes.title}>{this.t('Developer tools')}</h2>
              <span className={classes.subtitle}>
                {this.t('Version {version} · only on this Mac', {
                  version: APP_VERSION,
                })}
              </span>
            </div>
            <button
              type="button"
              className={classes.iconButton}
              aria-label={this.t('Close')}
              onClick={this.close}
            >
              <MaterialSymbol name="close" size={22} />
            </button>
          </header>
          <div className={classes.body}>
            {this.renderTransfer()}
            {this.renderPhone()}
            {this.renderScreens()}
            {this.renderLook()}
            <div className={classes.footer}>
              <span className={classes.footerText}>
                {this.t(
                  'To open these tools again, press the version in the side menu.'
                )}
              </span>
              {this.renderChip({
                key: 'off',
                label: this.t('Turn off'),
                icon: 'power_settings_new',
                danger: true,
                onClick: this.turnOff,
              })}
            </div>
          </div>
        </Drawer>
        <PhotoBackupGuide
          open={guideOpen}
          appLanguage={appLanguage}
          canStart={false}
          onClose={() => this.setState({ guideOpen: false })}
          onStart={() => this.setState({ guideOpen: false })}
        />
      </>
    );
  }
}

const mapStateToProps = (state) => ({
  appLanguage: makeAppLanguage(state),
  appThemeMode: makeAppThemeMode(state),
  appColorStyle: makeAppColorStyle(state),
  appAccentColor: makeAppAccentColor(state),
  appFontFamily: makeAppFontFamily(state),
  appUiScale: makeAppUiScale(state),
  hideHiddenFiles: makeHideHiddenFiles(state),
  mtpDevice: makeMtpDevice(state),
});

export default connect(mapStateToProps)(withStyles(styles)(DevPanel));
