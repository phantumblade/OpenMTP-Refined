import React, { PureComponent } from 'react';
import { withStyles } from '@material-ui/core/styles';
import Dialog from '@material-ui/core/Dialog';
import DialogContent from '@material-ui/core/DialogContent';
import classNames from 'classnames';
import M3Button from '../../m3/M3Button';
import M3Shape from '../../m3/M3Shape';
import MaterialSymbol from '../../m3/MaterialSymbol';
import TransferHero from '../../m3/transferHero/TransferHero';
import SlotText from '../../SlotText';
import { styles } from '../styles/FileTransferDialog';
import {
  FILE_TRANSFER_PHASE,
  isTransferPhaseActive,
  transferStepStates,
} from '../../../helpers/fileTransfer';
import { baseName } from '../../../utils/files';
import { formatStorageSize } from '../../../helpers/diskSpace';
import { translate } from '../../../i18n';
import { handOffDragStack } from '../../../helpers/dragStack';
import { takeMorphOrigin } from '../../../helpers/sharedMorph';
import { answerTransferConfirmation } from '../../../helpers/transferConfirmation';
import { prefersReducedMotion } from '../../m3/transferHero/engine';
import { formatTimeLeft, transferEta } from '../../../helpers/transferEta';

// 54 s, 3 min 05 s, 1 h 12 min
export const formatDuration = (ms) => {
  const seconds = Math.round(ms / 1000);

  if (seconds < 60) {
    return `${seconds} s`;
  }

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes} min ${String(seconds % 60).padStart(2, '0')} s`;
  }

  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(
    2,
    '0'
  )} min`;
};

// the phone has said nothing for this long: the copy is waiting for it
const STALL_SECONDS = 5;

// the hero's state for a transfer phase
const HERO_PHASE = {
  [FILE_TRANSFER_PHASE.checking]: 'checking',
  [FILE_TRANSFER_PHASE.waitingForConfirmation]: 'conflict',
  [FILE_TRANSFER_PHASE.preparing]: 'preparing',
  [FILE_TRANSFER_PHASE.transferring]: 'transferring',
  [FILE_TRANSFER_PHASE.completed]: 'completed',
  [FILE_TRANSFER_PHASE.failed]: 'failed',
  [FILE_TRANSFER_PHASE.cancelled]: 'cancelled',
};

// "1,78 GB" -> ["1,78", "GB"]: the summary sets the unit smaller
const splitUnit = (text) => {
  const match = /^(.*\d)\s+(\S+)$/.exec(text);

  return match
    ? { value: match[1], unit: match[2] }
    : { value: text, unit: '' };
};

const SUMMARY_SHAPES = [
  ['Cookie6Sided', 'var(--md-sys-color-primary)'],
  ['Clover4Leaf', 'var(--md-sys-color-tertiary)'],
  ['Gem', 'var(--md-sys-color-secondary)'],
  ['Sunny', 'var(--md-sys-color-primary)'],
];

// File transfer dialog, Material 3 Expressive, "living shape": one big
// Material shape inside a wavy progress ring tells the phase at a glance
// (see TransferHero); under it the big number, the phases as a connected
// group, and what to do. Waiting for "replace existing items?" happens here
// too, with the copy shown as paused.
class FileTransferDialog extends PureComponent {
  constructor(props) {
    super(props);

    this.state = { now: Date.now(), countedUp: false };
  }

  componentDidMount() {
    this.syncActivityTimer();
    this.syncCountUp();
  }

  componentDidUpdate(previousProps) {
    const { trigger: previousTrigger, transfer: previousTransfer } =
      previousProps;
    const { trigger, transfer } = this.props;

    if (
      previousTrigger !== trigger ||
      previousTransfer.phase !== transfer.phase
    ) {
      this.syncActivityTimer();
      this.syncCountUp();
    }
  }

  componentWillUnmount() {
    this.stopActivityTimer();
    clearTimeout(this.countUpTimer);
  }

  // the summary's numbers roll up from zero once the tiles are out
  syncCountUp = () => {
    const { transfer } = this.props;
    const { countedUp } = this.state;
    const done = transfer.phase === FILE_TRANSFER_PHASE.completed;

    clearTimeout(this.countUpTimer);

    if (!done) {
      if (countedUp) {
        this.setState({ countedUp: false });
      }

      return;
    }

    this.countUpTimer = setTimeout(
      () => this.setState({ countedUp: true }),
      prefersReducedMotion() ? 0 : 420
    );
  };

  t = (key, values) => {
    const { appLanguage } = this.props;

    return translate(appLanguage, key, values);
  };

  syncActivityTimer = () => {
    const { transfer, trigger } = this.props;

    this.stopActivityTimer();

    if (trigger && isTransferPhaseActive(transfer.phase)) {
      this.activityTimer = setInterval(() => {
        this.setState({ now: Date.now() });
      }, 1000);
    }
  };

  stopActivityTimer = () => {
    if (this.activityTimer) {
      clearInterval(this.activityTimer);
      this.activityTimer = null;
    }
  };

  silentSeconds = () => {
    const { transfer } = this.props;
    const { now } = this.state;
    const lastActivityAt = transfer.lastActivityAt || transfer.startedAt;

    if (!lastActivityAt || !isTransferPhaseActive(transfer.phase)) {
      return 0;
    }

    return Math.max(0, Math.floor((now - lastActivityAt) / 1000));
  };

  isStalled = () => {
    const { transfer } = this.props;

    return (
      transfer.phase === FILE_TRANSFER_PHASE.transferring &&
      this.silentSeconds() >= STALL_SECONDS
    );
  };

  getTitle = () => {
    const { transfer } = this.props;

    if (this.isStalled()) {
      return this.t('Waiting for the device');
    }

    return this.t(
      {
        [FILE_TRANSFER_PHASE.checking]: 'Checking destination',
        [FILE_TRANSFER_PHASE.waitingForConfirmation]:
          'Some items are already here',
        [FILE_TRANSFER_PHASE.preparing]: 'Preparing transfer',
        [FILE_TRANSFER_PHASE.transferring]: 'Transfer in progress',
        [FILE_TRANSFER_PHASE.completed]: 'Transfer completed',
        [FILE_TRANSFER_PHASE.failed]: 'Transfer failed',
        [FILE_TRANSFER_PHASE.cancelled]: 'Transfer cancelled',
      }[transfer.phase] || 'File transfer'
    );
  };

  getActivityText = () => {
    const { transfer } = this.props;
    const seconds = this.silentSeconds();

    if (transfer.cancelling) {
      return this.t('Finishing the current file, then stopping…');
    }

    if (seconds < STALL_SECONDS) {
      return this.t('Operation active');
    }

    return this.t('Waiting for device response for {count}s', {
      count: seconds,
    });
  };

  // Opening: out of the background pill when coming back from it, else out
  // of the hero, where the dropped stack of files flies in
  getMorphOrigin = () => {
    const fromPill = takeMorphOrigin('transferDialog');

    if (fromPill) {
      return fromPill;
    }

    return { into: '[data-morph-target]', handOff: handOffDragStack };
  };

  // "Continue in the background": the dialog becomes the pill
  getMorphTarget = () => {
    const { transfer } = this.props;

    return transfer.minimized ? { container: true } : null;
  };

  progress = () => {
    const { transfer } = this.props;
    const value = Number.isFinite(transfer.totalFileProgress)
      ? transfer.totalFileProgress
      : transfer.activeFileProgress || 0;

    return Math.max(0, Math.min(100, value || 0));
  };

  countLabel = (count) => this.t(count === 1 ? 'item' : 'items');

  subtitle = () => {
    const { transfer, appLanguage } = this.props;
    const count = transfer.itemCount || transfer.totalFiles || 0;

    return [
      `${count} ${this.countLabel(count)}`,
      transfer.totalFileSize > 0 &&
        formatStorageSize(transfer.totalFileSize, appLanguage),
      `${transfer.sourceLabel || '—'} → ${transfer.destinationLabel || '—'}`,
    ]
      .filter(Boolean)
      .join(' · ');
  };

  // the big number under the hero and the line under it
  figure = (heroPhase) => {
    const { transfer, appLanguage } = this.props;
    const count = transfer.itemCount || transfer.totalFiles || 0;
    const percent = Math.floor(this.progress());
    const filesSent = transfer.filesSent || 0;
    const totalFiles = transfer.totalFiles || transfer.itemCount || 0;

    switch (heroPhase) {
      case 'checking':
        return {
          value: String(count),
          unit: this.countLabel(count),
          meta: transfer.destinationFolder
            ? this.t('Looking at “{folder}”', {
                folder: baseName(transfer.destinationFolder) || '/',
              })
            : null,
        };
      case 'preparing':
        return {
          value: String(totalFiles || count),
          unit: this.countLabel(totalFiles || count),
          meta: this.t('Listing the files and folders to copy'),
        };
      case 'transferring': {
        const eta = transferEta.read(transfer);
        const parts = [
          this.t('{sent} of {total} files', {
            sent: filesSent,
            total: totalFiles,
          }),
        ];

        if (this.isStalled()) {
          parts.push(this.t('paused'));
        } else {
          // the measured speed once there is one: the phone's own figure
          // swings from one chunk to the next
          const speed = eta ? eta.bytesPerSecond / 1e6 : Number(transfer.speed);

          if (speed > 0) {
            parts.push(
              `${new Intl.NumberFormat(appLanguage, {
                maximumFractionDigits: 1,
              }).format(speed)} MB/s`
            );
          }

          parts.push(
            eta
              ? this.t('{time} left', {
                  time: formatTimeLeft(eta.seconds, this.t),
                })
              : this.t('working out the time left')
          );
        }

        return { value: String(percent), unit: '%', meta: parts.join(' · ') };
      }

      case 'failed':
        return {
          value: String(percent),
          unit: '%',
          meta: [
            this.t('{sent} of {total} files copied', {
              sent: filesSent,
              total: totalFiles,
            }),
            transfer.totalFileSizeSent > 0 &&
              this.t('stopped at {size}', {
                size: formatStorageSize(
                  transfer.totalFileSizeSent,
                  appLanguage
                ),
              }),
          ]
            .filter(Boolean)
            .join(' · '),
          error: true,
        };
      case 'cancelled':
        return {
          value: String(filesSent),
          unit: this.t('of {total} files', { total: totalFiles }),
          meta: this.t('copied before stopping'),
        };
      default:
        return null;
    }
  };

  summary = () => {
    const { transfer, appLanguage } = this.props;
    const count = transfer.itemCount || transfer.totalFiles || 0;
    const endedAt = transfer.completedAt || transfer.lastActivityAt;
    const elapsedMs =
      transfer.startedAt && endedAt
        ? Math.max(0, endedAt - transfer.startedAt)
        : 0;

    return [
      { value: String(count), unit: '', label: this.countLabel(count) },
      transfer.totalFileSize > 0 && {
        ...splitUnit(formatStorageSize(transfer.totalFileSize, appLanguage)),
        label: this.t('copied'),
      },
      elapsedMs >= 1000 && {
        ...splitUnit(formatDuration(elapsedMs)),
        label: this.t('time taken'),
      },
      elapsedMs >= 1000 &&
        transfer.totalFileSize > 0 && {
          ...splitUnit(
            `${formatStorageSize(
              (transfer.totalFileSize / elapsedMs) * 1000,
              appLanguage
            )}/s`
          ),
          label: this.t('average speed'),
        },
    ].filter(Boolean);
  };

  badge = (heroPhase, stalled) => {
    const { transfer } = this.props;

    if (transfer.cancelling && heroPhase !== 'cancelled') {
      return { text: this.t('Stopping') };
    }

    if (heroPhase === 'cancelled') {
      return { tone: 'neutral', icon: 'block', text: this.t('Cancelled') };
    }

    if (heroPhase === 'conflict') {
      return { text: this.t('Copy paused') };
    }

    if (heroPhase === 'transferring' && stalled) {
      return { text: this.t('Waiting') };
    }

    if (heroPhase === 'failed') {
      return { tone: 'error', icon: 'error', text: this.t('Interrupted') };
    }

    return null;
  };

  renderSteps(heroPhase) {
    const { classes: styles, transfer } = this.props;
    const steps = transferStepStates(
      heroPhase === 'conflict' ? FILE_TRANSFER_PHASE.checking : transfer.phase
    );

    return (
      <ol className={styles.steps} aria-label={this.t('Transfer steps')}>
        {steps.map((item, index) => {
          const paused = heroPhase === 'conflict' && index === 0;

          return (
            <li
              key={item.step}
              className={classNames(styles.step, {
                [styles.stepActive]: item.active,
                [styles.stepDone]: item.complete,
                [styles.stepPaused]: paused,
              })}
            >
              <span className={styles.stepMark}>
                <span className={styles.stepNumber}>{index + 1}</span>
                <MaterialSymbol
                  name="check"
                  size={16}
                  weight={700}
                  className={styles.stepCheck}
                />
                <span className={styles.stepDots}>
                  <i />
                  <i />
                  <i />
                </span>
                <span className={styles.stepBars}>
                  <i />
                  <i />
                </span>
              </span>
              <span className={styles.stepLabel}>
                {this.t(
                  {
                    [FILE_TRANSFER_PHASE.checking]: 'Check',
                    [FILE_TRANSFER_PHASE.preparing]: 'Preparation',
                    [FILE_TRANSFER_PHASE.transferring]: 'Copy',
                  }[item.step]
                )}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  renderSummary() {
    const { classes: styles } = this.props;
    const { countedUp } = this.state;

    return (
      <dl className={styles.summary}>
        {this.summary().map(({ value, unit, label }, index) => (
          <div key={label} className={styles.summaryCell}>
            <M3Shape
              shape={SUMMARY_SHAPES[index % 4][0]}
              color={SUMMARY_SHAPES[index % 4][1]}
              size={26}
              rotation={index * 20}
              className={styles.summaryShape}
            />
            <dd className={styles.summaryValue}>
              <SlotText text={countedUp ? value : value.replace(/\d/g, '0')} />
              {unit && <small>{unit}</small>}
            </dd>
            <dt className={styles.summaryLabel}>{label}</dt>
          </div>
        ))}
      </dl>
    );
  }

  renderActions(heroPhase, active) {
    const {
      classes: styles,
      onCancel,
      onClose,
      onMinimize,
      onRetry,
      transfer,
    } = this.props;
    let buttons = null;

    if (heroPhase === 'conflict') {
      buttons = (
        <>
          <M3Button
            variant="text"
            onClick={() => {
              if (!answerTransferConfirmation(false)) {
                onClose();
              }
            }}
          >
            {this.t('Cancel')}
          </M3Button>
          <M3Button
            variant="filled"
            icon="swap_horiz"
            onClick={() => answerTransferConfirmation(true)}
          >
            {this.t('Replace and merge')}
          </M3Button>
        </>
      );
    } else if (active) {
      buttons = (
        <>
          {onCancel && (
            <M3Button
              variant="text"
              disabled={Boolean(transfer.cancelling)}
              onClick={onCancel}
            >
              {transfer.cancelling ? this.t('Stopping…') : this.t('Cancel')}
            </M3Button>
          )}
          {onMinimize && (
            <M3Button
              variant="text"
              icon="close_fullscreen"
              onClick={onMinimize}
            >
              {this.t('Continue in the background')}
            </M3Button>
          )}
        </>
      );
    } else {
      buttons = (
        <>
          {heroPhase === 'failed' && (
            <M3Button variant="tonal" icon="replay" onClick={onRetry}>
              {this.t('Try again')}
            </M3Button>
          )}
          {heroPhase === 'cancelled' && (
            <M3Button variant="tonal" icon="replay" onClick={onRetry}>
              {this.t('Start again')}
            </M3Button>
          )}
          <M3Button variant="filled" onClick={onClose}>
            {this.t('Close')}
          </M3Button>
        </>
      );
    }

    return (
      <div className={styles.actions}>
        <span className={styles.diagnosticId}>
          {this.t('Diagnostic ID')}: {transfer.sessionId || '—'}
        </span>
        <span className={styles.actionButtons}>{buttons}</span>
      </div>
    );
  }

  render() {
    const { classes: styles, transfer, trigger } = this.props;
    const active = isTransferPhaseActive(transfer.phase);
    const heroPhase = HERO_PHASE[transfer.phase] || 'checking';
    const stalled = this.isStalled();
    const figure = this.figure(heroPhase);
    const currentFileName = transfer.currentFile
      ? baseName(transfer.currentFile)
      : null;
    const showSteps = [
      'checking',
      'conflict',
      'preparing',
      'transferring',
    ].includes(heroPhase);

    return (
      <Dialog
        disableBackdropClick={active}
        disableEscapeKeyDown={active}
        className={styles.root}
        open={trigger}
        fullWidth
        maxWidth="sm"
        aria-labelledby="file-transfer-dialog-title"
        aria-describedby="file-transfer-dialog-status"
        TransitionProps={{
          getMorphOrigin: this.getMorphOrigin,
          getMorphTarget: this.getMorphTarget,
        }}
      >
        <div className={styles.header}>
          <h2 id="file-transfer-dialog-title" className={styles.title}>
            {this.getTitle()}
          </h2>
          <div className={styles.subtitle}>{this.subtitle()}</div>
        </div>

        <DialogContent className={styles.content}>
          <TransferHero
            phase={heroPhase}
            fraction={this.progress() / 100}
            stalled={stalled || Boolean(transfer.cancelling)}
            speed={Number(transfer.speed) || 0}
            badge={this.badge(heroPhase, stalled)}
          />

          {figure && (
            <div
              className={classNames(styles.figure, {
                [styles.figureError]: figure.error,
              })}
            >
              <span className={styles.figureValue}>
                <SlotText text={figure.value} />
              </span>
              <span className={styles.figureUnit}>{figure.unit}</span>
            </div>
          )}
          {figure?.meta && <div className={styles.meta}>{figure.meta}</div>}
          {(heroPhase === 'transferring' || heroPhase === 'preparing') && (
            <div className={styles.fileName}>{currentFileName || ' '}</div>
          )}

          {showSteps && this.renderSteps(heroPhase)}

          {active && heroPhase !== 'conflict' && (
            <div
              id="file-transfer-dialog-status"
              className={classNames(styles.status, {
                [styles.statusStalled]: stalled,
              })}
              aria-live="polite"
            >
              <span className={styles.statusDot} />
              {this.getActivityText()}
            </div>
          )}

          {heroPhase === 'conflict' && (
            <div className={styles.conflictBox} role="alert">
              <MaterialSymbol name="file_copy" size={22} fill={1} />
              <span>
                <b>
                  {this.t(
                    'Items with the same name are already in “{folder}”.',
                    {
                      folder: baseName(transfer.destinationFolder || '') || '/',
                    }
                  )}
                </b>{' '}
                {this.t(
                  'The copy waits for your choice: if you continue, files are replaced and folders merged.'
                )}
              </span>
            </div>
          )}

          {heroPhase === 'completed' && this.renderSummary()}

          {heroPhase === 'completed' && transfer.note && (
            <div className={styles.noteBox}>
              <MaterialSymbol name="info" size={22} />
              <span>{transfer.note}</span>
            </div>
          )}

          {heroPhase === 'cancelled' && (
            <div className={styles.noteBox}>
              <MaterialSymbol name="info" size={22} />
              <span>
                {this.t(
                  'The files already copied stay in “{folder}”. To finish the copy, press Start again: you will be asked whether to replace the ones already there.',
                  {
                    folder: baseName(transfer.destinationFolder || '') || '/',
                  }
                )}
              </span>
            </div>
          )}

          {heroPhase === 'failed' && (
            <div className={styles.errorBox} role="alert">
              <MaterialSymbol name="error" size={22} fill={1} />
              <span>
                {transfer.errorMessage
                  ? // the copy's own message, in the app's language
                    this.t(transfer.errorMessage)
                  : this.t('The transfer could not be completed.')}
              </span>
            </div>
          )}
        </DialogContent>

        {this.renderActions(heroPhase, active)}
      </Dialog>
    );
  }
}

export default withStyles(styles)(FileTransferDialog);
