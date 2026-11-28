// Run with: node --test frogger.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, 'Frogger_Legends.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
// Expose state only in this isolated copy, so tests can arrange exact landing frames.
const testScript = script.replace(/\}\)\(\);\s*$/, `
  globalThis.game = { S, frog, laneOf, press, update };
})();`);

class TestElement {
  constructor() {
    const classes = new Set();
    this.classList = {
      contains: name => classes.has(name),
      add: name => classes.add(name),
      remove: name => classes.delete(name),
      toggle: (name, on) => on ? classes.add(name) : classes.delete(name)
    };
    this.style = {};
    this.dataset = {};
  }
  addEventListener(type, callback) { this[type] = callback; }
  querySelectorAll() { return []; }
  closest(selector) { return selector === 'button' && this.isButton ? this : null; }
  getContext() { return { setTransform() {} }; }
}

function loadGame() {
  const nodes = new Map();
  function element(id) {
    if (!nodes.has(id)) nodes.set(id, new TestElement());
    return nodes.get(id);
  }
  const modes = ['easy', 'medium', 'frenzy'].map(mode => {
    const button = element(mode);
    button.isButton = true;
    button.dataset.mode = mode;
    return button;
  });
  element('modeRow').querySelectorAll = () => modes;
  for (const id of ['overOv', 'pauseOv']) element(id).classList.add('hidden');
  const window = new TestElement();
  window.AudioContext = class {
    createGain() { return { gain: {}, connect() {} }; }
  };
  const context = {
    window, Element: TestElement,
    document: {
      getElementById: element, createElement: () => new TestElement(),
      querySelectorAll: () => [], body: { appendChild() {} }
    },
    localStorage: { getItem() { return null; }, setItem() {} },
    requestAnimationFrame() {}, setTimeout() {}
  };
  vm.runInNewContext(testScript, context);
  element('muteBtn').click();
  return { ...context.game, element, window };
}

for (const [row, reason] of [[5, 'splash'], [9, 'hit']]) {
  for (const buffered of [false, true]) {
    test(`row ${row} landing costs one life with buffered input ${buffered}`, () => {
      const { S, frog, element, laneOf, press, update } = loadGame();
      element('startBtn').click();
      frog.row = row + 1;
      const lane = laneOf(row);
      lane.speed = 0;
      // Anchor one log away from the frog, or one bus directly over it.
      lane.objs = [{ x: reason === 'splash' ? 200 : 370 }];
      press(0, -1);
      if (buffered) press(0, -1);
      for (let i = 0; i < 9; i++) update(1 / 60);
      assert.equal(S.state, 'dying');
      assert.equal(S.death, reason);
      assert.equal(S.score, 0);
      assert.equal(frog.jump, null);
      const remaining = S.levelTime;
      update(0.76);
      assert.equal(S.lives, 2);
      assert.equal(frog.row, 10);
      assert.equal(S.levelTime, remaining);
    });
  }
}

test('safe touchdown starts the queued hop', () => {
  const { S, frog, element, press, update } = loadGame();
  element('startBtn').click();
  press(1, 0);
  press(-1, 0);
  update(0.14);
  assert.equal(S.state, 'play');
  assert.equal(frog.jump.fx, 375);
  assert.equal(frog.jump.tx, 325);
});

test('expiry on final-pad touchdown ends the run once, without awarding points', () => {
  const { S, frog, element, press, update } = loadGame();
  element('easy').click();
  element('startBtn').click();
  frog.row = 1;
  frog.cx = 75;
  press(0, -1);
  S.levelTime = 0.135;
  update(0.135);
  assert.equal(S.state, 'dying');
  assert.equal(S.score, 0);
  assert.equal(S.pads.some(Boolean), false);
  assert.equal(element('timebar').style.width, '0%');
  update(0.76);
  update(1);
  assert.equal(S.lives, 2);
  assert.equal(S.state, 'over');
  assert.equal(element('overTitle').textContent, 'TIME UP!');
});

for (const [mode, baseSpeed, padCount] of [['easy', 0.8, 1], ['medium', 1, 2], ['frenzy', 1.3, 5]]) {
  test(`${mode} awards remaining time once and restores base speed on restart`, () => {
    const { S, frog, element, press, update } = loadGame();
    element(mode).click();
    element('startBtn').click();
    S.levelTime = 7;
    for (const col of [1, 4, 7, 10, 12].slice(0, padCount)) {
      frog.row = 1;
      frog.cx = col * 50 + 25;
      press(0, -1);
      update(0.14);
    }
    assert.equal(S.state, 'clear');
    assert.equal(S.score, 200 * padCount + 300 + 35);
    update(1.51);
    assert.equal(S.level, 2);
    assert.equal(S.levelTime, 60);
    assert.equal(S.mult, baseSpeed * 1.15);
    element('restartBtn').click();
    assert.equal(S.level, 1);
    assert.equal(S.mult, baseSpeed);
    assert.equal(S.winPads, padCount);
    assert.equal(S.score, 0);
    assert.equal(S.levelTime, 60);
    assert.equal(element('timebar').style.width, '100%');
  });
}

test('button activation keys pass through, and Enter outside a button starts the game', () => {
  const { S, element, window } = loadGame();
  for (const key of ['Enter', ' ']) {
    window.keydown({ key, target: element('frenzy'), preventDefault: assert.fail });
    assert.equal(S.state, 'start');
  }
  element('frenzy').click();
  window.keydown({ key: 'Enter', target: element('body'), preventDefault() {} });
  assert.equal(S.state, 'play');
  assert.equal(S.mode, 'frenzy');
});
