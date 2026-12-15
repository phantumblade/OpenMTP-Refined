/* eslint-disable no-bitwise */
const assert = require('assert');
const {
  computeNextSelection,
  createSelectionSummary,
  selectionTone,
} = require('../../app/helpers/selectionSummary');
const {
  CORNER,
  cornerRadiusVars,
  joinedCorners,
} = require('../../app/helpers/selectionShape');

const corners = (selected, columns, count) =>
  Array.from({ length: count }, (_, index) =>
    joinedCorners({
      index,
      columns,
      count,
      isSelectedAt: (i) => selected.includes(i),
    })
  );

function main() {
  const summarize = createSelectionSummary();
  const nodes = [
    { path: '/a', size: 2e9 },
    { path: '/b', size: 3e9 },
    { path: '/dir', isFolder: true, size: 4096 },
    { path: '/unknown', size: null },
    { path: '/zero', size: 0 },
  ];

  assert.strictEqual(summarize(nodes, []), null);
  const selected = ['/a', '/b', '/a', '/filtered-out'];
  const summary = summarize(nodes, selected);

  assert.deepStrictEqual(summary, {
    count: 2,
    files: 2,
    folders: 0,
    known: 2,
    bytes: 5e9,
  });
  assert.strictEqual(summarize(nodes, selected), summary);
  assert.strictEqual(summarize(nodes.slice(0, 1), selected).bytes, 2e9);
  assert.strictEqual(summarize([], selected), null);
  assert.deepStrictEqual(
    summarize(nodes, ['/dir', '/a', '/unknown', '/zero']),
    {
      count: 4,
      files: 3,
      folders: 1,
      known: 2,
      bytes: 2e9,
    }
  );
  assert.strictEqual(summarize(nodes, ['/dir']).known, 0);
  assert.strictEqual(summarize(nodes, ['/zero']).known, 1);
  assert.strictEqual(selectionTone(285, [10, 100, 500]), 'warm');
  assert.strictEqual(selectionTone(5e9, [100e6, 1e9, 5e9]), 'hot');

  // Selection transitions: plain click, Cmd+click toggle, Shift+click range,
  // Cmd+Shift+click additive range, Ctrl+click on macOS does not toggle.
  const ordered = ['/1', '/2', '/3', '/4', '/5', '/6'];
  const s1 = computeNextSelection({ path: '/2', orderedPaths: ordered });

  assert.deepStrictEqual(s1, { selected: ['/2'], anchor: '/2', cursor: '/2' });

  // Plain click replaces without selecting items in between
  const s2 = computeNextSelection({
    path: '/5',
    selected: s1.selected,
    anchor: s1.anchor,
    orderedPaths: ordered,
  });

  assert.deepStrictEqual(s2, { selected: ['/5'], anchor: '/5', cursor: '/5' });

  // Cmd+click adds non-contiguous item and can toggle it back off
  const s3 = computeNextSelection({
    path: '/2',
    selected: s2.selected,
    anchor: s2.anchor,
    orderedPaths: ordered,
    metaKey: true,
    isMac: true,
  });

  assert.deepStrictEqual(s3, {
    selected: ['/5', '/2'],
    anchor: '/2',
    cursor: '/2',
  });

  const s4 = computeNextSelection({
    path: '/5',
    selected: s3.selected,
    anchor: s3.anchor,
    orderedPaths: ordered,
    metaKey: true,
    isMac: true,
  });

  assert.deepStrictEqual(s4, { selected: ['/2'], anchor: '/2', cursor: '/2' });

  // Shift+click selects contiguous range and keeps anchor fixed
  const s5 = computeNextSelection({
    path: '/5',
    selected: s4.selected,
    anchor: s4.anchor,
    orderedPaths: ordered,
    shiftKey: true,
  });

  assert.deepStrictEqual(s5, {
    selected: ['/2', '/3', '/4', '/5'],
    anchor: '/2',
    cursor: '/5',
  });

  // Subsequent Shift+click shrinks the range cleanly relative to anchor '/2'
  const s6 = computeNextSelection({
    path: '/3',
    selected: s5.selected,
    anchor: s5.anchor,
    orderedPaths: ordered,
    shiftKey: true,
  });

  assert.deepStrictEqual(s6, {
    selected: ['/2', '/3'],
    anchor: '/2',
    cursor: '/3',
  });

  // Cmd+Shift+click adds a second range without losing previously Cmd-clicked items
  const s7 = computeNextSelection({
    path: '/5',
    selected: ['/1', '/3'],
    anchor: '/3',
    orderedPaths: ordered,
    shiftKey: true,
    metaKey: true,
    isMac: true,
  });

  assert.deepStrictEqual(s7, {
    selected: ['/1', '/3', '/4', '/5'],
    anchor: '/3',
    cursor: '/5',
  });

  // Ctrl+click on macOS is context menu, not multi-select toggle
  const s8 = computeNextSelection({
    path: '/4',
    selected: ['/1'],
    anchor: '/1',
    orderedPaths: ordered,
    ctrlKey: true,
    isMac: true,
  });

  assert.deepStrictEqual(s8, { selected: ['/4'], anchor: '/4', cursor: '/4' });

  const { tl, tr, br, bl } = CORNER;

  // a lone tile keeps four round corners
  assert.deepStrictEqual(corners([4], 4, 12)[4], 0);
  // not selected: nothing joined
  assert.strictEqual(corners([4], 4, 12)[3], 0);

  // a row of three: the outer ends stay round
  const row = corners([1, 2, 3], 4, 12);

  assert.strictEqual(row[1], tr | br);
  assert.strictEqual(row[2], tl | tr | br | bl);
  assert.strictEqual(row[3], tl | bl);

  // the end of a row doesn't join the start of the next one
  const wrap = corners([3, 4], 4, 12);

  assert.strictEqual(wrap[3], 0);
  assert.strictEqual(wrap[4], 0);

  // a block over two rows (like the screenshot): 1 2 3 / 6 7
  const block = corners([1, 2, 3, 6, 7], 4, 12);

  assert.strictEqual(block[1], tr | br);
  assert.strictEqual(block[2], tl | tr | br | bl);
  assert.strictEqual(block[3], tl | bl | br);
  assert.strictEqual(block[6], tl | tr | br);
  assert.strictEqual(block[7], tl | tr | bl);

  // a short last row: nothing below the end of the list
  assert.strictEqual(corners([9, 10], 4, 11)[9], tr | br);

  // CSS variables
  assert.deepStrictEqual(cornerRadiusVars(tl | br, 28, 8), {
    '--sel-tl': '8px',
    '--sel-tr': '28px',
    '--sel-br': '8px',
    '--sel-bl': '28px',
  });

  // eslint-disable-next-line no-console
  console.log('Connected selection invariants: ok');
}

main();
