const assert = require('assert');
const {
  createEtaEstimator,
  formatTimeLeft,
} = require('../../app/helpers/transferEta');

// The time left of a copy: it starts at the first byte, doesn't swing with
// the chunk-by-chunk speed, keeps still while the phone pauses and goes
// down like a clock, one second per second.

const MB = 1e6;

function formats() {
  assert.strictEqual(formatTimeLeft(3.2), 'a few seconds');
  assert.strictEqual(formatTimeLeft(30.4), '31 s');
  assert.strictEqual(formatTimeLeft(59.5), '1 min 00 s');
  assert.strictEqual(formatTimeLeft(64.1), '1 min 05 s');
  assert.strictEqual(formatTimeLeft(150), '2 min 30 s');
  assert.strictEqual(formatTimeLeft(3599.2), '1 h 00 min');
  assert.strictEqual(formatTimeLeft(3900), '1 h 05 min');
}

// a 1.2 GB copy at about 30 MB/s that jitters ±40% chunk by chunk, after
// 6 seconds of checking and listing
function steadyCopy() {
  let now = 0;
  const eta = createEtaEstimator({ now: () => now });
  const transfer = {
    sessionId: 'a',
    totalFileSize: 1200 * MB,
    totalFileSizeSent: 0,
  };
  let seed = 7;
  const random = () => {
    seed = (seed * 16807) % 2147483647;

    return seed / 2147483647;
  };

  // checking and listing: nothing is known yet
  for (; now < 6000; now += 250) {
    assert.strictEqual(eta.read(transfer), null);
  }

  const shown = [];

  while (transfer.totalFileSizeSent < transfer.totalFileSize) {
    now += 100;
    transfer.totalFileSizeSent = Math.min(
      transfer.totalFileSize,
      transfer.totalFileSizeSent + 3 * MB * (0.6 + random() * 0.8)
    );

    const result = eta.read(transfer);

    if (now < 6000 + 3000) {
      assert.strictEqual(result, null, 'no guess before 3 s of data');
    } else if (result) {
      shown.push({ now, seconds: result.seconds });
    }
  }

  // the first guess is close (the old one, counted from the dialog
  // opening, was 3 times too high here)
  const firstReal = (1200 - 9 * 30) / 30;

  assert.ok(
    Math.abs(shown[0].seconds - firstReal) / firstReal < 0.25,
    `first guess ${shown[0].seconds} vs ${firstReal}`
  );

  // it goes down like a clock: each second lasts about a second, never
  // standing still and never skipping ahead
  for (let i = 1; i < shown.length; i += 1) {
    const dt = (shown[i].now - shown[i - 1].now) / 1000;
    const drop = shown[i - 1].seconds - shown[i].seconds;

    if (shown[i - 1].seconds > 1) {
      assert.ok(
        drop >= dt * 0.59 && drop <= dt * 1.41,
        `went ${drop}s in ${dt}s at ${shown[i].now}`
      );
    }
  }

  // and it ends about when the copy does
  const last = shown[shown.length - 1];

  assert.ok(last.seconds < 4, `still ${last.seconds}s at the end`);
}

// small photos then a big video: the speed changes and the guess follows
// within a few seconds; then the phone pauses and the time keeps still
function changeAndPause() {
  let now = 0;
  const eta = createEtaEstimator({ now: () => now });
  const transfer = {
    sessionId: 'b',
    totalFileSize: 2000 * MB,
    totalFileSizeSent: 0,
  };
  const run = (ms, mbPerSecond) => {
    const end = now + ms;
    let result = null;

    while (now < end) {
      now += 100;
      transfer.totalFileSizeSent += (mbPerSecond * MB) / 10;
      result = eta.read(transfer);
    }

    return result;
  };

  run(30000, 10);
  const after = run(30000, 40);
  const left = (2000 * MB - transfer.totalFileSizeSent) / MB;

  // 40 MB/s now: within 30 s the guess has followed (it was 4 times higher)
  assert.ok(
    after.seconds < (left / 40) * 1.6,
    `slow to follow: ${after.seconds} vs ${left / 40}`
  );

  // the phone goes quiet for 10 s: the time left doesn't count down
  const before = after.seconds;

  now += 10000;
  const quiet = eta.read(transfer);

  assert.ok(Math.abs(quiet.seconds - before) < 0.01, 'moved while quiet');

  // when data moves again, the pause isn't taken as a slow speed
  const back = run(2000, 40);

  assert.ok(
    back.bytesPerSecond > 25 * MB,
    `speed fell to ${back.bytesPerSecond}`
  );

  // a new copy starts over
  assert.strictEqual(
    eta.read({ sessionId: 'c', totalFileSize: MB, totalFileSizeSent: 0 }),
    null
  );
}

function main() {
  formats();
  steadyCopy();
  changeAndPause();
  // eslint-disable-next-line no-console
  console.log('Transfer time left invariants: ok');
}

main();
