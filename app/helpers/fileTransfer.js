export const FILE_TRANSFER_PHASE = {
  idle: 'idle',
  checking: 'checking',
  waitingForConfirmation: 'waitingForConfirmation',
  preparing: 'preparing',
  transferring: 'transferring',
  completed: 'completed',
  failed: 'failed',
  // stopped by the user, between two files
  cancelled: 'cancelled',
};

const activePhases = new Set([
  FILE_TRANSFER_PHASE.checking,
  FILE_TRANSFER_PHASE.waitingForConfirmation,
  FILE_TRANSFER_PHASE.preparing,
  FILE_TRANSFER_PHASE.transferring,
]);

export const initialFileTransferProgress = {
  toggle: false,
  // the transfer goes on while its dialog is reduced to the floating pill
  minimized: false,
  // "Cancel" was pressed: the copy stops before its next file
  cancelling: false,
  sessionId: null,
  phase: FILE_TRANSFER_PHASE.idle,
  route: null,
  sourceLabel: null,
  destinationLabel: null,
  destinationFolder: null,
  sourceDeviceType: null,
  destinationDeviceType: null,
  itemCount: 0,
  processedItems: 0,
  currentFile: null,
  activeFileProgress: 0,
  activeFileSize: 0,
  activeFileSizeSent: 0,
  totalFiles: 0,
  filesSent: 0,
  totalFileProgress: 0,
  totalFileSize: 0,
  totalFileSizeSent: 0,
  speed: null,
  elapsedTime: null,
  startedAt: null,
  lastActivityAt: null,
  completedAt: null,
  errorMessage: null,
  // extra line shown when the transfer ends (e.g. what a backup skipped)
  note: null,
};

export function createTransferSessionId(
  now = Date.now(),
  random = Math.random()
) {
  const timePart = Number(now).toString(36);
  const randomPart = Math.floor(random * 0xffffff)
    .toString(36)
    .padStart(5, '0');

  return `transfer-${timePart}-${randomPart}`;
}

export function isTransferPhaseActive(phase) {
  return activePhases.has(phase);
}

// Is [session] still the transfer in progress? Not once the user has cancelled
// it, nor when another one took its place. The same clipboard pasted again
// keeps its session id, so the start time tells the two attempts apart.
export function isCurrentTransfer(progress, session) {
  return Boolean(
    progress?.toggle &&
      progress.sessionId === session.sessionId &&
      progress.startedAt === session.startedAt
  );
}

export function isTransferPhaseTerminal(phase) {
  return [
    FILE_TRANSFER_PHASE.completed,
    FILE_TRANSFER_PHASE.failed,
    FILE_TRANSFER_PHASE.cancelled,
  ].includes(phase);
}

// True once each time a transfer ends. A copy started again after it was
// cancelled or failed (Restart) keeps its session, and its next end counts.
export function createTransferEndDetector() {
  let endedSessionId = null;

  return (progress) => {
    if (!progress?.sessionId) {
      return false;
    }

    if (!isTransferPhaseTerminal(progress.phase)) {
      endedSessionId = null;

      return false;
    }

    if (progress.sessionId === endedSessionId) {
      return false;
    }

    endedSessionId = progress.sessionId;

    return true;
  };
}

export function normalizeTransferError(
  error,
  fallback = 'Unknown transfer error'
) {
  if (error instanceof Error) {
    return error.message || fallback;
  }

  if (error && typeof error === 'object') {
    if (error.message) {
      return error.message.toString();
    }

    try {
      return JSON.stringify(error);
    } catch (_) {
      return fallback;
    }
  }

  return error?.toString?.() || fallback;
}

export function isFatalMtpTransportError(error, stderr) {
  const errorText = [normalizeTransferError(error, ''), stderr || '']
    .join(' ')
    .toUpperCase();

  return /LIBUSB_ERROR_[A-Z_]+/.test(errorText) || /\bEOF\b/.test(errorText);
}

export function transferStepStates(phase) {
  const order = [
    FILE_TRANSFER_PHASE.checking,
    FILE_TRANSFER_PHASE.preparing,
    FILE_TRANSFER_PHASE.transferring,
  ];
  const effectivePhase =
    phase === FILE_TRANSFER_PHASE.completed
      ? FILE_TRANSFER_PHASE.transferring
      : phase;
  const activeIndex = order.indexOf(effectivePhase);

  return order.map((step, index) => ({
    step,
    active: phase !== FILE_TRANSFER_PHASE.completed && index === activeIndex,
    complete:
      phase === FILE_TRANSFER_PHASE.completed ||
      (activeIndex > -1 && index < activeIndex),
    failed: phase === FILE_TRANSFER_PHASE.failed && index === 0,
  }));
}

// A running transfer's progress update, without the dialog's state: the
// copy reports its progress several times a second, and carrying the
// `minimized` it started with would bring the dialog back right after
// "Continue in the background".
// The same for `cancelling`, set by the user's "Cancel" while the copy goes
// on until its next file.
export const progressUpdate = ({
  minimized: _minimized,
  cancelling: _cancelling,
  ...progress
}) => progress;

export function resetTransferProgress(fileTransfer) {
  return {
    ...fileTransfer,
    progress: {
      ...initialFileTransferProgress,
    },
  };
}
