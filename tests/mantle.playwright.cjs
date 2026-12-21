// Optional Chromium check. See DEVELOPMENT.md for Playwright setup.
const { chromium } = require('playwright-core');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(pathToFileURL(join(__dirname, '..', 'Dustline.html')).href);

    const results = await page.evaluate(() => {
      opt.allies = 0;
      start();
      units = [me];
      let scenarios = 0;
      function check(ok, message) {
        if (!ok) throw Error(message + ' at ' + me.p.toArray().join(', '));
      }
      function checkClear() {
        const {x,y,z} = me.p;
        check(clear(x,y,z,me.h), 'Body entered a solid');
      }
      function attempt(x,z,yaw,stance=0) {
        scenarios++;
        me.p.set(x,ground(x,z),z);
        me.move.set(0,0,0);
        Object.assign(me,{yaw,stance,h:C.height[stance],vy:0,grounded:true,mantle:null});
        checkClear();
        jump();
      }
      function climb(height) {
        const m = me.mantle;
        check(m && Math.abs(m.to.y-height)<1e-6, 'Expected a reachable ledge');
        check(m.time === (me.kit.p===0 ? .26 : .41), 'Unexpected mantle duration');
        for (let i=1; i<=60; i++) {
          now = m.start + m.time*i/60 + 1e-9;
          movement(me,V(),0);
          checkClear();
        }
        check(!me.mantle && me.p.distanceTo(m.to)<1e-6, 'Failed to land');
      }

      // Both banks, both sides of each bridge. Keep moving into the rail after jumping.
      for (const center of [-39,0]) for (const side of [-1,1]) for (const z of [-8,8]) {
        attempt(center+4*side,z,-side*pi/2);
        check(!me.mantle && me.vy===C.jump, 'Mantled through a bridge wall');
        dt = 1/60;
        for (let i=0; i<50; i++) {
          now += dt;
          movement(me,dir(me.yaw),C.speed);
          checkClear();
          check((me.p.x-center)*side>=3.6+C.radius, 'Crossed the bridge rail');
        }
      }

      // A higher approach can reach the rail. Test a fence and a spawn crate too.
      attempt(-43,-9.5,pi/2);
      climb(1.03);
      me.kit.p = 1;
      attempt(-34,19.49,0);
      climb(1.22);
      attempt(3,47.1,0);
      climb(1.52);
      attempt(0,55,0);
      check(!me.mantle && me.vy===C.jump, 'Normal jump failed');

      // Probe diagonals and corners across the real map before adding test geometry.
      // Use a local seed so art or gameplay changes cannot shift the sample set.
      let seed = 73312, attempts = 0, climbs = 0;
      const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
      for (let i=0; i<50000; i++) {
        const x = random()*118-59, z = random()*118-59, y = ground(x,z);
        const h = C.height[i%3];
        if (!clear(x,y,z,h)) continue;
        for (let j=0; j<4; j++) {
          attempts++;
          me.p.set(x,y,z);
          Object.assign(me,{yaw:random()*2*pi,h,stance:i%3,vy:0,grounded:true,mantle:null});
          jump();
          const m = me.mantle;
          if (!m) continue;
          climbs++;
          for (let k=1; k<=40; k++) {
            now = m.start + m.time*k/40 + 1e-9;
            movement(me,V(),0);
            checkClear();
          }
        }
      }

      // Add a ledge and low ceiling in the empty spawn lane, then progressively
      // restrict the corridor to test headroom between otherwise clear endpoints.
      collider('wood',0,.61,53.75,2,1.22,.5);
      collider('wood',0,3.15,54.5,2,.1,2);
      attempt(0,55,0);
      climb(1.22);
      collider('wood',0,2.6,54.51,2,.1,.03);
      attempt(0,55,0);
      check(!me.mantle, 'Passed through a low crossbeam');
      attempt(0,55,0,1);
      climb(1.22);
      collider('wood',0,.75,55,1,.2,.2);
      attempt(0,55,0,2);
      check(!me.mantle, 'Rose through a shelf');
      return {scenarios,attempts,climbs};
    });
    assert.deepEqual(errors, []);
    assert.ok(results.climbs > 0);
    console.log(results.scenarios + ' jump and mantle scenarios passed');
    console.log(results.attempts + ' seeded attempts, ' + results.climbs + ' climbs clear');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
