// The time left of a copy, steady enough to read.
//
// The old guess divided what was left by the average since the dialog
// opened (checking and listing included) and was redone on every update,
// with the seconds shown: it started too high and jumped about.
//
// Here:
// - the speed is measured only while data moves: it starts at the first
//   byte, and a pause of the phone (no news for a few seconds) is left out;
// - the speed blends the last 20 seconds (it follows a change, small photos
//   to a big video) with the average of the whole copy (it doesn't swing);
// - the time shown counts down with the clock and moves toward the new
//   guess gently; only a guess far off (half or double) is taken at once;
// - it is said in steps that fit its size (a few seconds, 35 s,
//   2 min 30 s, 14 min, 1 h 10 min), so the last digit doesn't flicker.

const WINDOW_MS = 20000;
// no news for longer than this: the phone was waiting, not copying
const GAP_MS = 4000;
// how long data has to move before the first guess
const READY_MS = 3000;
// how fast the time shown moves toward a new guess
const EASE_MS = 5000;

const fresh = (sessionId) => ({
  sessionId,
  lastAt: null,
  lastBytes: 0,
  activeMs: 0,
  activeBytes: 0,
  samples: [],
  rate: 0,
  guessAt: null,
  guess: null,
  shown: null,
  shownAt: null,
});

// [now]: a clock, for the tests
export const createEtaEstimator = ({ now: clock = () => Date.now() } = {}) => {
  let state = fresh(null);

  const sample = (bytes, at) => {
    if (state.lastAt === null || bytes < state.lastBytes) {
      // the first byte (or a new count): the clock starts here
      state.lastAt = at;
      state.lastBytes = bytes;

      return;
    }

    if (bytes === state.lastBytes) {
      return;
    }

    const gap = at - state.lastAt;

    if (gap <= GAP_MS) {
      state.activeMs += gap;
      state.activeBytes += bytes - state.lastBytes;
      state.samples.push({ ms: state.activeMs, bytes: state.activeBytes });

      // keep one sample from before the window, to measure across it
      while (
        state.samples.length > 2 &&
        state.samples[1].ms <= state.activeMs - WINDOW_MS
      ) {
        state.samples.shift();
      }
    }

    state.lastAt = at;
    state.lastBytes = bytes;

    if (state.activeMs <= 0) {
      return;
    }

    const average = state.activeBytes / state.activeMs;
    const first = state.samples[0];
    const span = state.activeMs - first.ms;
    const recent =
      span >= WINDOW_MS / 2 ? (state.activeBytes - first.bytes) / span : null;

    state.rate = recent === null ? average : recent * 0.6 + average * 0.4;
  };

  // [transfer]: the transfer in the store; returns { seconds, bytesPerSecond }
  // or null while there isn't enough to go on
  const read = (transfer) => {
    const at = clock();

    if (!transfer || transfer.sessionId !== state.sessionId) {
      state = fresh(transfer ? transfer.sessionId : null);
    }

    const total = transfer ? transfer.totalFileSize || 0 : 0;
    const bytes = transfer ? transfer.totalFileSizeSent || 0 : 0;

    if (total <= 0) {
      return null;
    }

    if (bytes > 0) {
      sample(bytes, at);
    }

    if (state.activeMs < READY_MS || state.rate <= 0) {
      return null;
    }

    const quiet = at - state.lastAt > GAP_MS;

    // what's left now, at the speed measured; it goes on counting down
    // between two updates
    const guess = Math.max(
      0,
      (total - state.lastBytes) / state.rate / 1000 - (at - state.lastAt) / 1000
    );

    if (state.shown === null) {
      state.shown = guess;
    } else if (quiet) {
      // the phone is waiting: the time left keeps still
    } else {
      const elapsed = Math.max(0, at - state.shownAt);
      const counted = Math.max(0, state.shown - elapsed / 1000);
      const ratio = counted > 0 ? guess / counted : 2;

      state.shown =
        ratio < 0.5 || ratio > 2
          ? guess
          : counted + (guess - counted) * (1 - Math.exp(-elapsed / EASE_MS));
    }

    state.shownAt = at;

    return { seconds: state.shown, bytesPerSecond: state.rate * 1000 };
  };

  return { read };
};

// 'a few seconds', '35 s', '2 min 30 s', '14 min', '1 h 10 min'
// [t]: the app's translate for the current language
export const formatTimeLeft = (seconds, t = (key) => key) => {
  if (seconds < 10) {
    return t('a few seconds');
  }

  if (seconds < 60) {
    return `${Math.min(55, Math.ceil(seconds / 5) * 5)} s`;
  }

  if (seconds < 5 * 60) {
    const halves = Math.ceil(seconds / 30);
    const minutes = Math.floor(halves / 2);

    return halves % 2 ? `${minutes} min 30 s` : `${minutes} min`;
  }

  if (seconds < 60 * 60) {
    return `${Math.ceil(seconds / 60)} min`;
  }

  const fives = Math.ceil(seconds / 300);
  const hours = Math.floor(fives / 12);
  const minutes = (fives % 12) * 5;

  return minutes
    ? `${hours} h ${String(minutes).padStart(2, '0')} min`
    : `${hours} h`;
};

// the copy on screen; one at a time
export const transferEta = createEtaEstimator();
