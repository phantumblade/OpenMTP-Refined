const assert = require('assert');
const { createUnlockCounter } = require('../../app/helpers/devMode');

// Developer mode unlock: seven presses in a row, each within the allowed
// pause; the hint starts at the third press and counts down.
function main() {
  let now = 0;
  const counter = createUnlockCounter({ now: () => now });
  const press = (gap = 300) => {
    now += gap;

    return counter.press();
  };

  assert.deepStrictEqual(press(), { count: 1, unlocked: false, hint: null });
  assert.deepStrictEqual(press(), { count: 2, unlocked: false, hint: null });
  assert.deepStrictEqual(press(), { count: 3, unlocked: false, hint: 4 });
  press();
  press();
  assert.deepStrictEqual(press(), { count: 6, unlocked: false, hint: 1 });
  assert.deepStrictEqual(press(), { count: 7, unlocked: true, hint: 0 });

  // after unlocking, it starts over
  assert.strictEqual(press().count, 1);

  // a pause too long starts over
  press();
  press();
  assert.deepStrictEqual(press(5000), {
    count: 1,
    unlocked: false,
    hint: null,
  });

  // eslint-disable-next-line no-console
  console.log('Developer mode unlock invariants: ok');
}

main();
