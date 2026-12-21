// Optional browser regression suite. Install playwright-core and its Chromium browser
// outside the repo, export NODE_PATH to that node_modules, then run node tests/access.playwright.cjs.
const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let seed = 42;
      Math.random = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname, '..', 'Dustline.html')).href);
    const results = await page.evaluate(() => {
      Object.assign(opt, {mode: 1, hc: true, allies: 1, enemies: 1});
      dt = 1/60;
      function reset() {
        start();
        ends = now;
        tick();
        return units[1];
      }

      // The same separation through the farmhouse wall and its open door.
      const ally = reset();
      damage(ally, null, 200, 'Test');
      function tasks(x) {
        me.p.set(x, 0, 13);
        ally.p.set(x, 0, 14);
        emp.p.set(0, 0, 0);
        const revive = interaction(me)?.[0] || null;
        emp.p.copy(ally.p);
        const pickup = interaction(me)?.[0] || null;
        smoke = [{p: V(x, 1, 13.5), r: 1}];
        const smoked = interaction(me)?.[0] || null;
        smoke = [];
        return [revive, pickup, smoked];
      }
      const wall = tasks(-18.5), door = tasks(-21);
      const routes = [], failures = [];
      let drops = 0;
      // Run the real bot movement, path budget and interactions without enemy fire.
      for (const {x, z, foot} of stairs) {
        function rescue(target, revive) {
          const botUnit = reset();
          units = revive ? [me, botUnit] : [botUnit];
          botUnit.p.set(x, 0, z-4);
          botUnit.path = [];
          botUnit.nextPath = 0;
          if (revive) {
            me.p.copy(target);
            emp.carrier = me;
            damage(me, null, 200, 'Test');
          } else emp.p.copy(target);
          let collected = false;
          for (let i = 0; i < 60 * 35; i++) {
            now += dt;
            pathBudget = 1;
            bot(botUnit);
            if (emp.carrier === botUnit) collected = true;
            if (revive ? botUnit.plants : collected && botUnit.p.y < .01) break;
          }
          if (revive) routes.push([x, z, botUnit.revives, botUnit.plants]);
          else {
            drops++;
            if (!collected || botUnit.p.y > .01) failures.push(target.toArray());
          }
        }
        rescue(V(x, 3.3, z), true);
        for (let dx = -6; dx <= 6; dx += 3) for (let dz = -7; dz <= 7; dz += 3.5) {
          const p = V(x+dx, 3.3, z+dz);
          if (floorAt(p.x, p.z, 3.3) >= 3.2 && clear(p.x, p.y, p.z, 1.8)) rescue(p, false);
        }
        for (let dz = -3; dz <= 3; dz += .5) {
          const p = V(foot.x, floorAt(foot.x, z+dz, 3.3), z+dz);
          if (clear(p.x, p.y, p.z, 1.8)) rescue(p, false);
        }
      }
      return {wall, door, routes, drops, failures};
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(results.wall, [null, null, null]);
    assert.deepEqual(results.door, ['Revive', 'Take EMP', 'Take EMP']);
    assert.equal(results.routes.length, 4);
    for (const [x, z, revives, plants] of results.routes)
      assert.deepEqual([revives, plants], [1, 1], 'Rescue and plant from ' + [x, z]);
    assert.ok(results.drops >= 140);
    assert.deepEqual(results.failures, []);
    console.log('Wall, doorway, smoke, 4 rescues and plants,', results.drops, 'drop recoveries passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
