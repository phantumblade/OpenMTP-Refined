import React, { PureComponent, useCallback, useState } from 'react';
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
  initialFileTransferProgress,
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
import {
  CONFLICT_CHOICE,
  keepBothName,
} from '../../../helpers/transferConflicts';
import { getFileCategory } from '../../../helpers/fileExplorerIcons';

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
// group, and what to do. When items are already at the destination, it
// asks here what to do with each one (replace, keep both, skip).

const CATEGORY_SYMBOL = {
  folders: 'folder',
  images: 'image',
  videos: 'movie',
  audio: 'music_note',
  documents: 'description',
  archives: 'folder_zip',
  code: 'code',
};

const CHOICE_ORDER = [
  CONFLICT_CHOICE.replace,
  CONFLICT_CHOICE.keepBoth,
  CONFLICT_CHOICE.skip,
];

class FileTransferDialog extends PureComponent {
  constructor(props) {
    super(props);

    // [choices]: what to do with each item already there, for [choicesFor]
    // (the copy that asks)
    this.state = {
      now: Date.now(),
      countedUp: false,
      choices: {},
      choicesFor: null,
    };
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
      return { icon: 'help', text: this.t('Your choice') };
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
          const asking = heroPhase === 'conflict' && index === 0;

          return (
            <li
              key={item.step}
              className={classNames(styles.step, {
                [styles.stepActive]: item.active,
                [styles.stepDone]: item.complete,
                [styles.stepAsking]: asking,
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
                <MaterialSymbol
                  name="question_mark"
                  size={15}
                  weight={700}
                  className={styles.stepAsk}
                />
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

  /* ---------- items already there ---------- */

  conflicts = () => {
    const { transfer } = this.props;

    return Array.isArray(transfer.conflicts) ? transfer.conflicts : [];
  };

  choiceOf = (conflict) => {
    const { transfer } = this.props;
    const { choices, choicesFor } = this.state;
    const picked =
      choicesFor === transfer.sessionId ? choices[conflict.source] : null;

    return picked || conflict.suggested || CONFLICT_CHOICE.replace;
  };

  currentChoices = () =>
    Object.fromEntries(
      this.conflicts().map((conflict) => [
        conflict.source,
        this.choiceOf(conflict),
      ])
    );

  choose = (sources, choice) => {
    const { transfer } = this.props;

    this.setState(({ choices, choicesFor }) => ({
      choicesFor: transfer.sessionId,
      choices: {
        ...(choicesFor === transfer.sessionId ? choices : {}),
        ...Object.fromEntries(sources.map((source) => [source, choice])),
      },
    }));
  };

  // what the copy will do: new items, replaced, kept both, skipped
  conflictPlan = () => {
    const { transfer } = this.props;
    const conflicts = this.conflicts();
    const count = (choice) =>
      conflicts.filter((conflict) => this.choiceOf(conflict) === choice).length;
    const total = transfer.itemCount || 0;
    const fresh = Math.max(0, total - conflicts.length);
    const skipped = count(CONFLICT_CHOICE.skip);

    return {
      fresh,
      replaced: count(CONFLICT_CHOICE.replace),
      keptBoth: count(CONFLICT_CHOICE.keepBoth),
      skipped,
      copies: total - skipped,
    };
  };

  choiceLabel = (choice, isFolder) =>
    this.t(
      {
        [CONFLICT_CHOICE.replace]: isFolder ? 'Merge' : 'Replace',
        [CONFLICT_CHOICE.keepBoth]: 'Keep both',
        [CONFLICT_CHOICE.skip]: 'Skip',
      }[choice]
    );

  choiceIcon = (choice) =>
    ({
      [CONFLICT_CHOICE.replace]: 'swap_horiz',
      [CONFLICT_CHOICE.keepBoth]: 'library_add',
      [CONFLICT_CHOICE.skip]: 'block',
    }[choice]);

  // a row's second line: how the two compare, then what will happen
  conflictLine = (conflict, choice) => {
    const { appLanguage, transfer } = this.props;
    const size = (bytes) => formatStorageSize(bytes, appLanguage);
    let about = null;

    if (conflict.isFolder) {
      about = this.t('Folder');
    } else if (conflict.same) {
      about = this.t('Same size ({size}): probably already copied', {
        size: size(conflict.existingSize),
      });
    } else if (
      Number.isFinite(conflict.existingSize) &&
      Number.isFinite(conflict.sourceSize)
    ) {
      about = this.t('Here {there}, new {new}', {
        there: size(conflict.existingSize),
        new: size(conflict.sourceSize),
      });
    }

    const outcome = {
      [CONFLICT_CHOICE.replace]: conflict.isFolder
        ? this.t('the two folders are merged')
        : this.t('the one in “{folder}” is replaced', {
            folder: baseName(transfer.destinationFolder || '') || '/',
          }),
      [CONFLICT_CHOICE.keepBoth]: this.t('the new one is copied as “{name}”', {
        name: keepBothName(conflict.name, 1, conflict.isFolder),
      }),
      [CONFLICT_CHOICE.skip]: this.t('it stays as it is'),
    }[choice];

    return [about, outcome].filter(Boolean).join(' · ');
  };

  renderChoiceGroup({ value, onChange, isFolder, canKeepBoth, label, mixed }) {
    const { classes: styles } = this.props;

    return (
      <span className={styles.choiceGroup} role="radiogroup" aria-label={label}>
        {CHOICE_ORDER.filter(
          (choice) => canKeepBoth || choice !== CONFLICT_CHOICE.keepBoth
        ).map((choice) => {
          const selected = !mixed && value === choice;

          return (
            <button
              key={choice}
              type="button"
              role="radio"
              aria-checked={selected}
              className={classNames(styles.choice, {
                [styles.choiceSelected]: selected,
              })}
              onClick={() => onChange(choice)}
            >
              <MaterialSymbol
                name={selected ? 'check' : this.choiceIcon(choice)}
                size={16}
                weight={selected ? 700 : 500}
              />
              {this.choiceLabel(choice, isFolder)}
            </button>
          );
        })}
      </span>
    );
  }

  renderConflicts() {
    const { classes: styles, transfer } = this.props;
    const conflicts = this.conflicts();
    const canKeepBoth = transfer.canKeepBoth !== false;
    const folder = baseName(transfer.destinationFolder || '') || '/';
    const plan = this.conflictPlan();
    const firstChoice = conflicts.length ? this.choiceOf(conflicts[0]) : null;
    const allSame =
      conflicts.length > 0 &&
      conflicts.every((conflict) => this.choiceOf(conflict) === firstChoice);
    const sources = conflicts.map((conflict) => conflict.source);
    const counted = (count, one, many) =>
      count > 0 && this.t(count === 1 ? one : many, { count });
    const summary = [
      counted(plan.fresh, '1 new', '{count} new'),
      counted(plan.replaced, '1 replaced', '{count} replaced'),
      counted(plan.keptBoth, '1 kept both', '{count} kept both'),
      counted(plan.skipped, '1 skipped', '{count} skipped'),
    ].filter(Boolean);

    return (
      <section className={styles.conflictPanel} aria-live="polite">
        <div className={styles.conflictHead}>
          <MaterialSymbol name="file_copy" size={22} fill={1} />
          <span>
            <b>
              {this.t(
                conflicts.length === 1
                  ? '1 item is already in “{folder}”.'
                  : '{count} items are already in “{folder}”.',
                { count: conflicts.length, folder }
              )}
            </b>{' '}
            {this.t(
              plan.copies > 0
                ? 'Choose what to do with each one; the copy starts when you press Continue.'
                : 'For now nothing is copied: choose what to do with each one.'
            )}
          </span>
        </div>

        {conflicts.length > 1 && (
          <div className={styles.conflictAll}>
            <span className={styles.conflictAllLabel}>{this.t('For all')}</span>
            {this.renderChoiceGroup({
              value: firstChoice,
              mixed: !allSame,
              isFolder: conflicts.every((conflict) => conflict.isFolder),
              canKeepBoth,
              label: this.t('For all'),
              onChange: (choice) => this.choose(sources, choice),
            })}
          </div>
        )}

        <ul className={styles.conflictList}>
          {conflicts.map((conflict) => {
            const choice = this.choiceOf(conflict);
            const category = getFileCategory({
              name: conflict.name,
              isFolder: conflict.isFolder,
            });

            return (
              <li
                key={conflict.source}
                className={classNames(styles.conflictRow, {
                  [styles.conflictRowSkipped]: choice === CONFLICT_CHOICE.skip,
                })}
              >
                <span className={styles.conflictIcon}>
                  <MaterialSymbol
                    name={CATEGORY_SYMBOL[category.id] || 'draft'}
                    size={20}
                    fill={1}
                  />
                </span>
                <span className={styles.conflictText}>
                  <span className={styles.conflictName}>{conflict.name}</span>
                  <span className={styles.conflictMeta}>
                    {this.conflictLine(conflict, choice)}
                  </span>
                </span>
                {this.renderChoiceGroup({
                  value: choice,
                  isFolder: conflict.isFolder,
                  canKeepBoth,
                  label: conflict.name,
                  onChange: (next) => this.choose([conflict.source], next),
                })}
              </li>
            );
          })}
        </ul>

        {summary.length > 0 && (
          <div className={styles.conflictSummary}>{summary.join(' · ')}</div>
        )}
      </section>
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
            icon={this.conflictPlan().copies > 0 ? 'arrow_forward' : 'done'}
            onClick={() =>
              answerTransferConfirmation({ choices: this.currentChoices() })
            }
          >
            {this.conflictPlan().copies > 0
              ? this.t('Continue')
              : this.t('Copy nothing')}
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
    const { classes: styles, onExited, transfer, trigger } = this.props;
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
          onExited,
        }}
      >
        <div className={styles.header}>
          <h2 id="file-transfer-dialog-title" className={styles.title}>
            {this.getTitle()}
          </h2>
          <div className={styles.subtitle}>{this.subtitle()}</div>
        </div>

        <DialogContent
          className={classNames(styles.content, {
            [styles.contentAsking]: heroPhase === 'conflict',
          })}
        >
          <TransferHero
            className={classNames(styles.hero, {
              [styles.heroAsking]: heroPhase === 'conflict',
            })}
            phase={heroPhase}
            fraction={this.progress() / 100}
            stalled={stalled || Boolean(transfer.cancelling)}
            speed={Number(transfer.speed) || 0}
            towardLeft={transfer.destinationDeviceType === 'local'}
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

          {heroPhase === 'conflict' && this.renderConflicts()}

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

const StyledFileTransferDialog = withStyles(styles)(FileTransferDialog);

// Closing the dialog clears the transfer at once, but the dialog takes a
// moment to leave: until it is gone it keeps the copy it was showing, instead
// of an empty one ("0 items").
export default function FileTransferDialogUntilGone({ transfer, ...props }) {
  const [shown, setShown] = useState(transfer);
  const handleExited = useCallback(
    () => setShown(initialFileTransferProgress),
    []
  );

  if (transfer.toggle && transfer !== shown) {
    setShown(transfer);
  }

  return (
    <StyledFileTransferDialog
      {...props}
      transfer={shown}
      onExited={handleExited}
    />
  );
}
