// Run with playwright-core and Chromium. See DEVELOPMENT.md.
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
      window.requestAnimationFrame = () => 0;
    });
    await page.goto(pathToFileURL(join(__dirname, '..', 'Dustline.html')).href);
    await page.evaluate(() => {
      Object.assign(opt, {allies:2, enemies:1});
      start();
      paused = false;
      me.p.set(0,0,7);
      units[1].p.set(-1.7,0,-8);
      units[2].p.set(1.7,0,-11);
      units[3].p.set(35,0,-54);
      dt = 1/60;
    });
    await page.keyboard.press('t');
    await page.keyboard.press('t');
    assert.equal(await page.evaluate(() => rally.goals.size), 2);
    assert.ok(await page.evaluate(() => {
      // Allies may leave the position again to engage a visible opponent.
      const arrived = new Set();
      for (let i=0; i<240; i++) {
        tick();
        for (const [a,p] of rally.goals)
          if (atRally(a,p) && !a.team && a!==me) arrived.add(a);
      }
      return arrived.size === 2;
    }));
    await page.keyboard.press('t');
    assert.ok(await page.evaluate(() => !rally));
    const results = await page.evaluate(() => {
      const ok = [];
      opt.mode = 1;
      start();
      phase = 'live';
      me.p.set(-16,0,13);
      units[1].p.set(-16,0,16);
      units[2].p.set(-15,0,16);
      callSquad();
      ok.push([...rally.goals.values()].every(p => p.z<13.5));
      emp.carrier = units[1];
      updateRally();
      ok.push(!rally.goals.has(emp.carrier) && orders(emp.carrier)===sites[1]);
      emp.carrier = null;
      emp.planted = true;
      updateRally();
      now++;
      callSquad();
      ok.push(!rally);
      emp.planted = false;
      now++;
      callSquad();
      now = rally.end;
      updateRally();
      ok.push(!rally);
      callSquad();
      me.dead = now;
      updateRally();
      ok.push(!rally);
      opt.allies = 0;
      start();
      phase = 'live';
      callSquad();
      ok.push(!rally);
      return ok;
    });
    assert.deepEqual(results, Array(6).fill(true));
    assert.deepEqual(errors, []);
    console.log('Rally input, arrivals, cancel, window, EMP priorities, expiry, death and solo passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
