const assert = require('assert');
const {
  applyFolderUpdate,
  folderLoading,
  isFolderWaiting,
  readPhoneFolder,
} = require('../../app/helpers/folderListing');

// A phone folder shown while it is read: files add up group by group, a
// reading that stepped aside for something else goes on, and one for a folder
// that was left says nothing any more.

const file = (name) => ({ name, path: `/${name}` });
const done = { error: null, stderr: null, data: true };
const failed = (stderr) => ({ error: stderr, stderr, data: null });

// answers one after the other: { updates, result }
const phone = (answers) => {
  let calls = 0;

  return {
    calls: () => calls,
    list: async (onUpdate) => {
      const { updates = [], result } = answers[calls];

      calls += 1;
      updates.forEach((update) => onUpdate(update));

      return result;
    },
  };
};

const read = (list, options = {}) => {
  const shown = [];

  return readPhoneFolder({
    list,
    isCurrent: () => true,
    isPhoneBusy: () => false,
    sleep: async () => {},
    onUpdate: ({ nodes }) => shown.push(nodes.map(({ name }) => name).join('')),
    ...options,
  }).then((result) => ({ result, shown }));
};

async function main() {
  assert.deepStrictEqual(
    applyFolderUpdate([file('a')], { reset: false, files: [file('b')] }),
    [file('a'), file('b')]
  );
  assert.deepStrictEqual(
    applyFolderUpdate([file('a')], { reset: true, files: [file('b')] }),
    [file('b')]
  );
  assert.deepStrictEqual(folderLoading({ read: 3, total: 9 }), {
    read: 3,
    total: 9,
  });
  assert.strictEqual(folderLoading({ read: 9, total: 9 }), null);
  assert.strictEqual(folderLoading({ read: 0, total: 0 }), null);

  // group by group
  const start = { reset: true, files: [], read: 0, total: 2 };
  const a = { reset: false, files: [file('a')], read: 1, total: 2 };
  const b = { reset: false, files: [file('b')], read: 2, total: 2 };
  const whole = await read(
    phone([{ updates: [start, a, b], result: done }]).list
  );

  assert.deepStrictEqual(whole.shown, ['', 'a', 'ab']);
  assert.deepStrictEqual(whole.result.data, [file('a'), file('b')]);

  // stepped aside for a copy, then the phone is still busy, then it goes on
  // from what it had read
  let busy = 3;
  const resumed = phone([
    { updates: [start, a], result: failed('ErrorListingStopped') },
    { result: failed('ErrorMtpLockExists') },
    {
      updates: [{ reset: true, files: [file('a')], read: 1, total: 2 }, b],
      result: done,
    },
  ]);
  const goesOn = await read(resumed.list, {
    isPhoneBusy: () => {
      busy -= 1;

      return busy > 0;
    },
  });

  assert.deepStrictEqual(goesOn.shown, ['', 'a', 'a', 'ab']);
  assert.strictEqual(goesOn.result.data.length, 2);
  assert.strictEqual(resumed.calls(), 3);

  // a phone busy from the start is told, as before; so are other errors, and
  // they never look like a folder with fewer files
  const refused = await read(
    phone([{ result: failed('ErrorMtpLockExists') }]).list
  );

  assert.strictEqual(refused.result.stderr, 'ErrorMtpLockExists');

  const broken = await read(
    phone([{ updates: [start, a], result: failed('ErrorFileObjectRead') }]).list
  );

  assert.strictEqual(broken.result.stderr, 'ErrorFileObjectRead');
  assert.strictEqual(broken.result.data, null);

  // another folder was opened: nothing more is shown, nothing is asked again
  let current = true;
  const left = phone([
    { updates: [start, a], result: failed('ErrorListingStopped') },
  ]);
  const abandoned = await read(
    async (onUpdate) =>
      left.list((update) => {
        onUpdate(update);
        current = false;
      }),
    { isCurrent: () => current }
  );

  assert.strictEqual(abandoned.result, null);
  assert.deepStrictEqual(abandoned.shown, ['']);
  assert.strictEqual(left.calls(), 1);

  // the previous files stay, blurred, only until the first new ones
  assert.strictEqual(
    isFolderWaiting({ loading: { read: 0, total: 0 }, nodes: [] }),
    true
  );
  assert.strictEqual(
    isFolderWaiting({ loading: { read: 1, total: 9 }, nodes: [{}] }),
    false
  );
  assert.strictEqual(isFolderWaiting({ loading: null, nodes: [] }), false);

  // eslint-disable-next-line no-console
  console.info('Phone folder shown while it is read: ok');
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
