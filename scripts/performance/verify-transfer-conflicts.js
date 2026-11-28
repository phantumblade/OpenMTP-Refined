const assert = require('assert');
const {
  CONFLICT_CHOICE,
  applyConflictChoices,
  buildConflicts,
  keepBothName,
  pickKeepBothNames,
} = require('../../app/helpers/transferConflicts');

// Items already at the destination: which ones, what is suggested, the
// names "Keep both" gives and what the copy does with the choices.
function main() {
  const sources = [
    '/DCIM/Camera/VID_1.mp4',
    '/DCIM/Camera/VID_2.mp4',
    '/DCIM/Camera/IMG_3.jpg',
    '/DCIM/Viaggio',
  ];
  const conflicts = buildConflicts({
    sources,
    existingNames: ['VID_1.mp4', 'VID_2.mp4', 'Viaggio'],
    sourceNodes: new Map([
      ['/DCIM/Camera/VID_1.mp4', { size: 300, isFolder: false }],
      ['/DCIM/Camera/VID_2.mp4', { size: 500, isFolder: false }],
      ['/DCIM/Viaggio', { isFolder: true }],
    ]),
    destinationNodes: new Map([
      ['VID_1.mp4', { size: 300, isFolder: false }],
      // a copy that stopped halfway left a smaller one
      ['VID_2.mp4', { size: 120, isFolder: false }],
      ['Viaggio', { isFolder: true }],
    ]),
  });

  assert.deepStrictEqual(
    conflicts.map((c) => [c.name, c.isFolder, c.same, c.suggested]),
    [
      ['VID_1.mp4', false, true, CONFLICT_CHOICE.skip],
      ['VID_2.mp4', false, false, CONFLICT_CHOICE.replace],
      ['Viaggio', true, false, CONFLICT_CHOICE.replace],
    ]
  );

  assert.strictEqual(keepBothName('VID_1.mp4', 1), 'VID_1 (1).mp4');
  assert.strictEqual(keepBothName('a.tar.gz', 2), 'a.tar (2).gz');
  assert.strictEqual(keepBothName('.bashrc', 1), '.bashrc (1)');
  assert.strictEqual(keepBothName('Foto.2026', 1, true), 'Foto.2026 (1)');

  // two items, one free name already taken at the destination
  assert.deepStrictEqual(
    pickKeepBothNames(
      [
        { source: '/a/VID_1.mp4', name: 'VID_1.mp4' },
        { source: '/b/VID_1.mp4', name: 'VID_1.mp4' },
      ],
      ['VID_1 (1).mp4']
    ),
    { '/a/VID_1.mp4': 'VID_1 (2).mp4', '/b/VID_1.mp4': 'VID_1 (3).mp4' }
  );

  // the suggestion holds unless the user chose otherwise
  const plan = applyConflictChoices(sources, conflicts, {
    '/DCIM/Viaggio': CONFLICT_CHOICE.keepBoth,
  });

  assert.deepStrictEqual(plan.queue, [
    '/DCIM/Camera/VID_2.mp4',
    '/DCIM/Camera/IMG_3.jpg',
    '/DCIM/Viaggio',
  ]);
  assert.strictEqual(plan.skipped, 1);
  assert.deepStrictEqual(
    plan.keepBoth.map((c) => c.source),
    ['/DCIM/Viaggio']
  );

  // eslint-disable-next-line no-console
  console.log('Transfer conflict invariants: ok');
}

main();
