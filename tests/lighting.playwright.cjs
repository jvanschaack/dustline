// Optional browser regression. See DEVELOPMENT.md for the Playwright setup.
const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(pathToFileURL(join(__dirname, '..', 'Dustline.html')).href);
    const samples = await page.evaluate(() => {
      start();
      paused = false;
      let samples = 0;
      for (const weather of [1,2,0]) for (const shadows of [0,1]) {
        Object.assign(opt, {weather,shadows});
        lighting();
        for (const yaw of [-1.7,0,2.4]) {
          me.yaw = yaw;
          me.pitch = yaw*.25;
          loop(last+17);
          const old = now;
          loop(last);
          if (now !== old || !camera.matrixWorld.elements.every(Number.isFinite)
              || !Number.isFinite(me.speed) || !Number.isFinite(weaponBob))
            throw Error('Invalid repeated timestamp');
          for (const [local,world] of [[handSun,sun],[handSky,hemi]]) {
            const real = local.position.clone().transformDirection(camera.matrixWorld);
            if (real.dot(world.position.clone().normalize()) < .99999
                || world.intensity !== local.intensity || !world.color.equals(local.color))
              throw Error('Weapon lighting mismatch');
          }
          if (renderer.getContext().getError()) throw Error('WebGL error');
          samples++;
        }
      }
      return samples;
    });
    assert.deepEqual(errors, []);
    assert.equal(samples, 18);
    console.log('18 light and repeat-frame scenarios passed');
  } finally {
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
