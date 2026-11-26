// Developer mode: test tools unlocked by pressing the version in the side
// menu seven times (see DeveloperVersion). Whether it is on lives in the
// Settings (developerMode); the test options below live in this window's
// local storage and never leave the Mac.

const STORAGE_KEY = 'openmtp-dev-options';

// how many presses unlock it, and the longest pause between two of them
export const DEV_UNLOCK_PRESSES = 7;
export const DEV_UNLOCK_GAP_MS = 1400;
// presses before the "N more" hint appears (like Android)
export const DEV_UNLOCK_HINT_FROM = 3;

export const FAKE_PHONE_MODELS = [
  { id: 'pixel', manufacturer: 'Google', model: 'Pixel 9' },
  { id: 'galaxy', manufacturer: 'samsung', model: 'SM-S921B' },
  { id: 'xiaomi', manufacturer: 'Xiaomi', model: '23078PND5G' },
];

// what the fake phone answers when it is "connected"
export const FAKE_PHONE_CONNECTIONS = [
  'ok',
  'ErrorMtpDetectFailed',
  'ErrorDeviceLocked',
  'ErrorAllowStorageAccess',
  'ErrorDeviceSetup',
  'ErrorMultipleDevice',
  'ErrorNoStorage',
];

// what goes wrong during the fake phone's next copies
export const FAKE_TRANSFER_PROBLEMS = ['none', 'stall', 'fail', 'storageFull'];

export const FAKE_TRANSFER_SPEEDS = { slow: 6, normal: 38, fast: 120 };

const DEFAULT_OPTIONS = {
  fakePhone: false,
  fakePhoneModel: 'pixel',
  fakePhoneCard: true,
  fakePhoneConnection: 'ok',
  fakeTransferProblem: 'none',
  fakeTransferSpeed: 'normal',
};

const readOptions = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));

    return { ...DEFAULT_OPTIONS, ...(saved || {}) };
  } catch (e) {
    return { ...DEFAULT_OPTIONS };
  }
};

let options = null;
const listeners = new Set();

export const getDevOptions = () => {
  if (!options) {
    options = readOptions();
  }

  return options;
};

export const setDevOptions = (patch) => {
  options = { ...getDevOptions(), ...patch };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(options));
  } catch (e) {
    // private storage unavailable: keep them for this session
  }

  listeners.forEach((listener) => listener(options));

  return options;
};

export const subscribeToDevOptions = (listener) => {
  listeners.add(listener);

  return () => listeners.delete(listener);
};

export const isFakePhoneOn = () =>
  typeof window !== 'undefined' && getDevOptions().fakePhone === true;

/* ---------- one-shot previews other parts of the app listen to ---------- */

const previewListeners = new Map();

// [kind]: 'whatsNew' | 'photoBackupGuide' | 'panel'
export const onDevPreview = (kind, listener) => {
  if (!previewListeners.has(kind)) {
    previewListeners.set(kind, new Set());
  }

  previewListeners.get(kind).add(listener);

  return () => previewListeners.get(kind).delete(listener);
};

export const requestDevPreview = (kind, payload = {}) => {
  const set = previewListeners.get(kind);

  if (!set || set.size === 0) {
    return false;
  }

  set.forEach((listener) => listener(payload));

  return true;
};

/* ---------- the unlock gesture ---------- */

// Counts the presses on the version. Returns the step reached:
// { count, unlocked, hint } where hint is how many presses are left once
// it is worth saying (from the third press on).
export const createUnlockCounter = ({
  presses = DEV_UNLOCK_PRESSES,
  gapMs = DEV_UNLOCK_GAP_MS,
  hintFrom = DEV_UNLOCK_HINT_FROM,
  now = () => Date.now(),
} = {}) => {
  let count = 0;
  let last = 0;

  return {
    press() {
      const at = now();

      count = at - last > gapMs ? 1 : count + 1;
      last = at;

      if (count >= presses) {
        count = 0;

        return { count: presses, unlocked: true, hint: 0 };
      }

      return {
        count,
        unlocked: false,
        hint: count >= hintFrom ? presses - count : null,
      };
    },
    reset() {
      count = 0;
      last = 0;
    },
  };
};
