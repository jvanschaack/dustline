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
    await page.evaluate(()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      const recover=(origin,from)=>{
        start();phase='live';now=5;dt=1/60;
        const runner=units[1];units=[runner];runner.p.copy(from);
        me.p.copy(origin);emp.carrier=me;damage(me,null,200,'Test');
        for(let i=0;i<720&&!emp.carrier;i++){now+=dt;pathBudget=1;bot(runner)}
        check(emp.carrier===runner,'unreachable '+origin.toArray()+' dropped at '+emp.p.toArray());
      };
      for(const {x,z,foot} of stairs){
        const landing=caseLanding(V(x,3.3,z));
        check(landing.y>=3.3&&landing.x===x&&landing.z===z,'upper drop moved downstairs');
        const y=floorAt(foot.x,z,3.3);
        check(caseLanding(V(foot.x,y,z)).y===y,'staircase drop moved');
      }
      for(const x of bridges)for(const side of [-1,1]){
        for(const dx of [3.49,3.51,3.8])recover(V(x+side*dx,0,0),V(x,0,0));
        recover(V(x+side*3.4,1.03,6),V(x,0,0));
        check(caseLanding(V(x+side*4.5,-2.4,0)).y===-2.4,'creek drop moved onto bridge');
      }
      for(const [x,z] of [[8,31],[-8,31],[0,23],[0,39]])recover(V(0,2.11,31.19),V(x,0,z));
      check(Math.abs(caseLanding(V(61,0,10)).x)<60,'drop beyond wall');
      start();phase='live';now=5;dt=1/60;
      const a=units[1],enemy=units[2];
      a.p.set(0,1.05,1);emp.carrier=a;updateCase();animateUnit(a);
      const past=recordFrame();
      check(!emp.o.visible&&a.pack.visible&&!emp.light.intensity,'carrier case');
      damage(a,enemy,200,'Test');updateCase();animateUnit(a);
      check(!a.pack.visible&&emp.o.visible&&emp.p.y===0,'airborne drop');
      animateUnit(a,past.s[1],past.t);animateUnit(enemy,past.s[2],past.t);
      check(a.pack.visible&&enemy.pack.visible===false,'replay carrier visibility');
      const old=emp.o;
      for(let i=0;i<4;i++){
        newRound();phase='live';now+=3;ends=now+120;
        check(!old.parent&&old.children[0].geometry===emp.o.children[0].geometry,'case leak');
        for(let j=0;j<2;j++)check(terminals[j].parent===dynamic&&terminals[j].position.equals(sites[j])
          &&Math.sign(sites[j].z)===side(j),'wrong site after swap');
        emp.carrier=me;updateCase();
        const site=sites[1];
        me.p.copy(site);me.p.z-=Math.sign(site.z)*(plantRadius+.03);
        check(!interaction(me),'plant outside perimeter');
        me.p.z+=Math.sign(site.z)*.06;
        check(interaction(me)?.[0]==='Plant','no plant inside perimeter');
        keys.KeyF=true;interact(me);now+=C.plant;interact(me);
        check(emp.planted&&!emp.carrier,'plant failed');
        roundLogic();updateCase();
        const intensity=emp.light.intensity;
        check(emp.o.visible&&emp.beacon.material===M.dot&&emp.p.equals(site),'armed socket');
        now+=.2;updateCase();check(emp.light.intensity<intensity,'no pulse');
        enemy.p.copy(site);interact(enemy);now+=C.defuse;interact(enemy);
        updateCase();animateUnit(enemy);
        check(!emp.planted&&enemy.pack.visible&&!emp.o.visible&&!emp.light.intensity,'defuse');
      }
      opt.mode=0;start();
      check(!emp&&terminals.every(o=>!o.parent)&&units.every(a=>!a.pack),'Cyber leaked into TDM');
    });
    assert.deepEqual(errors,[]);
    console.log('Wall, doorway, smoke, 4 rescues and plants,', results.drops, 'indoor drops, 20 outdoor recoveries, carrier and side swaps passed.');
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
