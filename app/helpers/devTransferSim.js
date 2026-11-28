import {
  setFileTransferProgress,
  clearFileTransferProgress,
} from '../containers/HomePage/actions';
import { FILE_TRANSFER_PHASE } from './fileTransfer';
import {
  clearTransferConfirmation,
  waitForTransferConfirmation,
} from './transferConfirmation';

// The developer mode's transfer scenes: the real transfer dialog and pill,
// driven by a made-up copy (no phone needed). Each scene puts the dialog in
// one state; "transferring" keeps advancing like a real copy would.

const SESSION_PREFIX = 'transfer-dev-';
const TOTAL_FILES = 35;
const TOTAL_BYTES = 1.78e9;
const SPEED_MB = 38.4;

const FILES = Array.from({ length: TOTAL_FILES }, (_, i) => {
  const video = i % 9 === 4;

  return `/DCIM/Camera/${video ? 'VID' : 'IMG'}_20261120_15${String(
    8 + Math.floor(i / 6)
  ).padStart(2, '0')}${String((i * 7) % 60).padStart(2, '0')}.${
    video ? 'mp4' : 'jpg'
  }`;
});

// what the "conflict" scene finds already there: a video copied before, one
// a stopped copy left halfway, a photo and a folder
const CONFLICTS = [
  {
    source: FILES[0],
    name: FILES[0].split('/').pop(),
    isFolder: false,
    sourceSize: 48e6,
    existingSize: 48e6,
    same: true,
    suggested: 'skip',
  },
  {
    source: FILES[4],
    name: FILES[4].split('/').pop(),
    isFolder: false,
    sourceSize: 312e6,
    existingSize: 121e6,
    same: false,
    suggested: 'replace',
  },
  {
    source: FILES[7],
    name: FILES[7].split('/').pop(),
    isFolder: false,
    sourceSize: 6.2e6,
    existingSize: 5.9e6,
    same: false,
    suggested: 'replace',
  },
  {
    source: '/DCIM/Viaggio a Lisbona con un nome di cartella molto lungo',
    name: 'Viaggio a Lisbona con un nome di cartella molto lungo',
    isFolder: true,
    sourceSize: null,
    existingSize: null,
    same: false,
    suggested: 'replace',
  },
];

export const DEV_TRANSFER_SCENES = [
  'checking',
  'conflict',
  'preparing',
  'transferring',
  'stall',
  'background',
  'completed',
  'note',
  'failed',
];

export const isDevTransferSession = (sessionId) =>
  typeof sessionId === 'string' && sessionId.startsWith(SESSION_PREFIX);

let current = null;

const stopTimers = () => {
  if (current) {
    clearInterval(current.ticker);
    current.timeouts.forEach(clearTimeout);
    current.ticker = null;
    current.timeouts = [];
  }
};

const base = ({ toPhone }) => {
  const now = Date.now();

  return {
    toggle: true,
    minimized: false,
    sessionId: `${SESSION_PREFIX}${now.toString(36)}`,
    conflicts: null,
    route: toPhone ? 'Mac → Telefono' : 'Telefono → Mac',
    sourceLabel: toPhone ? 'Mac' : 'Telefono',
    destinationLabel: toPhone ? 'Telefono' : 'Mac',
    destinationFolder: toPhone ? '/DCIM/Camera' : '/Users/Shared/Foto 2026',
    sourceDeviceType: toPhone ? 'local' : 'mtp',
    destinationDeviceType: toPhone ? 'mtp' : 'local',
    itemCount: TOTAL_FILES,
    totalFiles: TOTAL_FILES,
    totalFileSize: TOTAL_BYTES,
    startedAt: now,
    lastActivityAt: now,
    completedAt: null,
    errorMessage: null,
    note: null,
    currentFile: null,
    filesSent: 0,
    totalFileProgress: 0,
    totalFileSizeSent: 0,
    speed: null,
  };
};

const atFraction = (fraction) => {
  const filesSent = Math.min(TOTAL_FILES, Math.floor(fraction * TOTAL_FILES));

  return {
    totalFileProgress: fraction * 100,
    totalFileSizeSent: fraction * TOTAL_BYTES,
    filesSent,
    currentFile: FILES[Math.min(TOTAL_FILES - 1, filesSent)],
  };
};

// [dispatch]: the store's; [scene]: one of DEV_TRANSFER_SCENES
export const playDevTransferScene = (
  dispatch,
  scene,
  { toPhone = false } = {}
) => {
  stopTimers();
  clearTransferConfirmation();

  const set = (patch) => dispatch(setFileTransferProgress(patch));
  const session = base({ toPhone });

  current = { dispatch, ticker: null, timeouts: [], toPhone, session };

  const later = (fn, ms) => current.timeouts.push(setTimeout(fn, ms));

  // a copy that advances from [from], about 12 seconds end to end
  const run = (from = 0, { stallAt = null } = {}) => {
    let fraction = from;
    let stalled = false;
    const started =
      Date.now() - ((fraction * TOTAL_BYTES) / (SPEED_MB * 1e6)) * 1000;

    set({
      ...atFraction(fraction),
      phase: FILE_TRANSFER_PHASE.transferring,
      startedAt: started,
      lastActivityAt: Date.now(),
      speed: String(SPEED_MB),
    });
    current.ticker = setInterval(() => {
      if (stallAt !== null && !stalled && fraction >= stallAt) {
        // the phone stops answering: no more progress for a while
        stalled = true;
        clearInterval(current.ticker);
        later(() => run(fraction), 9000);

        return;
      }

      fraction = Math.min(1, fraction + 0.012 + Math.random() * 0.006);
      set({
        ...atFraction(fraction),
        lastActivityAt: Date.now(),
        speed: (SPEED_MB * (0.85 + Math.random() * 0.3)).toFixed(1),
      });

      if (fraction >= 1) {
        clearInterval(current.ticker);
        set({
          phase: FILE_TRANSFER_PHASE.completed,
          completedAt: Date.now(),
          lastActivityAt: Date.now(),
        });
      }
    }, 150);
  };

  const prepare = (then) => {
    set({ ...session, phase: FILE_TRANSFER_PHASE.preparing });
    FILES.slice(0, 12).forEach((name, i) =>
      later(
        () => set({ currentFile: name, lastActivityAt: Date.now() }),
        i * 90
      )
    );
    later(then, 1500);
  };

  switch (scene) {
    case 'checking':
      set({ ...session, phase: FILE_TRANSFER_PHASE.checking });
      break;
    case 'conflict':
      set({
        ...session,
        phase: FILE_TRANSFER_PHASE.waitingForConfirmation,
        conflicts: CONFLICTS,
        canKeepBoth: true,
      });
      waitForTransferConfirmation(session.sessionId, (answer) => {
        if (answer) {
          prepare(() => run(0));
        } else {
          dispatch(clearFileTransferProgress());
        }
      });
      break;
    case 'preparing':
      set({ ...session, phase: FILE_TRANSFER_PHASE.preparing });
      break;
    case 'transferring':
      set(session);
      run(0.08);
      break;
    case 'stall':
      set(session);
      run(0.36, { stallAt: 0.42 });
      break;
    case 'background':
      set(session);
      run(0.3);
      later(() => set({ minimized: true }), 900);
      break;
    case 'completed':
    case 'note':
      set({
        ...session,
        ...atFraction(1),
        phase: FILE_TRANSFER_PHASE.completed,
        startedAt: Date.now() - 46000,
        completedAt: Date.now(),
        note:
          scene === 'note'
            ? 'Backup foto: 12 foto erano già sul Mac e non sono state ricopiate.'
            : null,
      });
      break;
    case 'failed':
      set({
        ...session,
        ...atFraction(0.63),
        phase: FILE_TRANSFER_PHASE.failed,
        errorMessage:
          'La connessione USB si è interrotta. Sblocca e ricollega il telefono, poi riprova. La coda di trasferimento è stata conservata.',
      });
      break;
    case 'all':
      // the whole story: check, conflict (replaced by itself), preparation,
      // copy with a pause of the phone, then done
      set({ ...session, phase: FILE_TRANSFER_PHASE.checking });
      later(() => {
        set({
          phase: FILE_TRANSFER_PHASE.waitingForConfirmation,
          conflicts: CONFLICTS,
          canKeepBoth: true,
        });
        later(() => prepare(() => run(0, { stallAt: 0.45 })), 2600);
      }, 1600);
      break;
    default:
      break;
  }
};

// "Try again" on a made-up failed copy: it starts over
export const retryDevTransfer = () => {
  if (!current) {
    return false;
  }

  playDevTransferScene(current.dispatch, 'transferring', {
    toPhone: current.toPhone,
  });

  return true;
};

// "Cancel" on a made-up copy: like the real one, it finishes the file it
// is on (a second or so), then stops
export const cancelDevTransfer = () => {
  if (!current) {
    return;
  }

  const { dispatch } = current;

  dispatch(setFileTransferProgress({ cancelling: true }));
  current.timeouts.push(
    setTimeout(() => {
      stopTimers();
      clearTransferConfirmation();
      dispatch(
        setFileTransferProgress({
          phase: FILE_TRANSFER_PHASE.cancelled,
          cancelling: false,
          completedAt: Date.now(),
          lastActivityAt: Date.now(),
        })
      );
    }, 1300)
  );
};

export const stopDevTransfer = () => {
  stopTimers();
  clearTransferConfirmation();

  if (current) {
    current.dispatch(clearFileTransferProgress());
  }

  current = null;
};
