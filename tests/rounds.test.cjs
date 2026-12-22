const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');

// Exercise the functions shipped in the standalone HTML without a DOM or WebGL.
const html = readFileSync(join(__dirname, '..', 'Dustline.html'), 'utf8');
function game() {
  const g = {
    phase: 'live', now: 10, ends: 100, score: [0, 0], opt: {mode: 1},
    C: {result: 5, defuse: 3, limit: 75, wins: 6},
    units: [0, 1].map(team => ({
      team, kit: {}, p: {clone() {}}, defuses: 0, score: 0
    })),
    emp: {p: {distanceTo: () => 1}, beep: Infinity, end: 45},
    dist: () => 0, inReach: () => true, sound() {}, explosion() {}, announce() {},
    keys: {KeyF: true}, throwing: null, packages: [], document: {}, scoreboard() {}
  };
  g.me = g.units[0];
  const radius = html.slice(html.indexOf('const plantRadius='), html.indexOf('const terminals='));
  vm.runInNewContext(radius + html.slice(html.indexOf('function interaction('), html.indexOf('// A* orders')), g);
  return g;
}
function down(a) {
  a.dead = 9;
  a.down = true;
}
function arm(g, team) {
  Object.assign(g.emp, {planted: true, team});
}

for (const team of [0, 1]) {
  test('wipe resolves once for team ' + team, () => {
    const g = game();
    down(g.units[1-team]);
    g.roundLogic();
    g.roundLogic();
    assert.equal(g.phase, 'result');
    assert.equal(g.score[team], 1);
  });
  test('attackers down, team ' + team + ' must defuse in overtime', () => {
    const g = game(), defender = g.units[team];
    arm(g, 1-team);
    down(g.units[1-team]);
    g.ends = 9;
    g.roundLogic();
    assert.equal(g.phase, 'live');
    g.interact(defender);
    g.now += g.C.defuse;
    g.interact(defender);
    assert.equal(g.score[team], 1);
    assert.equal(defender.defuses, 1);
    assert.equal(g.emp.planted, false);
  });
  test('team ' + team + ' secures the site if no defenders remain', () => {
    const g = game();
    arm(g, team);
    g.units.forEach(down);
    g.roundLogic();
    assert.equal(g.score[team], 1);
  });
}
test('mutual wipe before planting draws', () => {
  const g = game();
  g.units.forEach(down);
  g.roundLogic();
  assert.equal(g.phase, 'result');
  assert.deepEqual(g.score, [0, 0]);
});
test('a standing teammate keeps a revive possible', () => {
  const g = game();
  down(g.me);
  g.units.push({team: 0});
  g.roundLogic();
  assert.equal(g.phase, 'live');
});
test('defuse with opponents up transfers the device during regulation', () => {
  const g = game();
  arm(g, 1);
  g.interact(g.me);
  g.now += 3;
  g.interact(g.me);
  g.roundLogic();
  assert.equal(g.emp.carrier, g.me);
  assert.equal(g.phase, 'live');
});
test('fuse expires before a same-tick defuse can complete', () => {
  const g = game();
  arm(g, 1);
  g.now = g.emp.end - g.C.defuse;
  g.interact(g.me);
  g.now = g.emp.end;
  g.roundLogic();
  assert.equal(g.phase, 'result');
  assert.equal(g.score[1], 1);
});
test('deathmatch ignores wipes and still uses the kill limit', () => {
  const g = game();
  g.opt.mode = 0;
  g.emp = null;
  down(g.me);
  g.roundLogic();
  assert.equal(g.phase, 'live');
  g.score[1] = 75;
  g.roundLogic();
  assert.ok(g.finished);
});

test('Technician can disarm with two seconds left but cannot tie the fuse', () => {
  for (const left of [2, 1.92]) {
    const g = game();
    arm(g, 1);
    g.me.kit.r = 1;
    g.now = g.emp.end - left;
    g.interact(g.me);
    if (left === 2) {
      assert.equal(g.me.action.time, 1.92);
      g.now += 1.92;
      g.interact(g.me);
      assert.equal(g.me.defuses, 1);
      assert.equal(g.emp.carrier, g.me);
    } else {
      assert.ok(!g.me.action);
      g.now = g.emp.end;
      g.roundLogic();
      assert.equal(g.score[1], 1);
    }
  }
});
