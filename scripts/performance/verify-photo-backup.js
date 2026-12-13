const assert = require('assert');
const {
  backupDirectory,
  inspectBackupFiles,
  planPhotoBackup,
  planTotals,
} = require('../../app/helpers/photoBackupPlan');

async function main() {
  const missing = Object.assign(new Error('missing'), { code: 'ENOENT' });
  const denied = Object.assign(new Error('denied'), { code: 'EACCES' });
  const files = Array.from({ length: 100 }, (_, i) => ({ name: String(i) }));
  let active = 0;
  let peak = 0;
  const inspect = async (file) => {
    if (file === '/Backup') {
      return { isDirectory: () => true };
    }

    active += 1;
    peak = Math.max(peak, active);
    await Promise.resolve();
    active -= 1;

    if (file === '/Backup/1') {
      throw missing;
    }

    return { isFile: () => file !== '/Backup/2', size: 15 };
  };
  const index = await inspectBackupFiles(
    '/Backup',
    files,
    inspect,
    () => false
  );

  assert.strictEqual(peak, 32);
  assert.strictEqual(index.size, 99);
  assert.strictEqual(index.get('2'), null);
  assert.strictEqual(index.get('3'), 15);
  assert.throws(() => backupDirectory('/Backup', '/DCIM', '/Music'));
  await assert.rejects(
    inspectBackupFiles(
      '/Missing',
      [{ name: '../a.jpg' }],
      async () => {
        throw missing;
      },
      () => false
    ),
    /Invalid backup file name/
  );
  assert.strictEqual(
    (await inspectBackupFiles('/Backup', files, inspect, () => true)).size,
    0
  );
  await assert.rejects(
    inspectBackupFiles(
      '/Backup',
      files,
      async (file) => {
        if (file !== '/Backup') {
          throw denied;
        }

        return inspect(file);
      },
      () => false
    ),
    { code: 'EACCES' }
  );

  const phoneFolders = [
    {
      dir: '/DCIM',
      files: [],
    },
    {
      dir: '/DCIM/Camera',
      files: [
        { name: 'a.jpg', path: '/DCIM/Camera/a.jpg', size: 10 },
        { name: 'b.jpg', path: '/DCIM/Camera/b.jpg', size: 20 },
        { name: 'c.mp4', path: '/DCIM/Camera/c.mp4', size: 300 },
      ],
    },
    {
      dir: '/DCIM/Screenshots',
      files: [{ name: 's.png', path: '/DCIM/Screenshots/s.png', size: 5 }],
    },
  ];
  const local = {
    '/Backup/Camera': new Map([
      ['a.jpg', 10], // already copied
      ['b.jpg', 999], // same name, other size: never overwritten
    ]),
    '/Backup/Screenshots': new Map([['s.png', 5]]),
  };
  const plan = planPhotoBackup({
    phoneFolders,
    destinationRoot: '/Backup',
    localFiles: (dir) => local[dir] || new Map(),
  });

  // only the folder with something new, mirrored under the destination
  assert.deepStrictEqual(
    plan.map(({ phoneDir, localDir, files }) => ({
      phoneDir,
      localDir,
      files,
    })),
    [
      {
        phoneDir: '/DCIM/Camera',
        localDir: '/Backup/Camera',
        files: ['/DCIM/Camera/c.mp4'],
      },
    ]
  );
  assert.strictEqual(plan[0].conflicts, 1);
  assert.deepStrictEqual(planTotals(plan), {
    files: 1,
    bytes: 300,
    conflicts: 1,
  });

  // a second run after everything was copied has nothing to do
  const copied = {
    '/Backup/Camera': new Map([
      ['a.jpg', 10],
      ['b.jpg', 20],
      ['c.mp4', 300],
    ]),
    '/Backup/Screenshots': new Map([['s.png', 5]]),
  };

  assert.deepStrictEqual(
    planPhotoBackup({
      phoneFolders,
      destinationRoot: '/Backup',
      localFiles: (dir) => copied[dir] || new Map(),
    }),
    []
  );

  // eslint-disable-next-line no-console
  console.log('Photo backup plan invariants: ok');
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
