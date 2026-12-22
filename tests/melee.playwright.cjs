const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:960,height:540}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(() => {
      Object.assign(opt,{mode:0,hc:false,allies:0,enemies:2,slot:0});
      start(); paused=false; phase='live'; now=6;
      me.p.set(0,0,21); me.yaw=me.pitch=0;
      units[1].p.set(1.25,0,20); units[2].p.set(0,0,19.7);
    });
    await page.keyboard.press('KeyV');
    await page.evaluate(() => {
      function check(ok,why){if(!ok)throw Error(why);}
      check(!units[1].dead && units[2].dead && me.kills===1,'V missed the target under the reticle');
      function reset(slot=0) {
        Object.assign(opt,{slot,hc:false,reduceMotion:false});
        start(); paused=false; phase='live'; now=6; dt=1/60;
        me.p.set(0,0,21); me.yaw=me.pitch=0;
        units[1].p.set(0,0,19); units[2].p.set(0,0,20);
        return units.slice(1);
      }
      let [far,nearby]=reset();
      melee();
      check(!far.dead && nearby.dead,'reached through closer opponent');
      now=6.54; melee();
      check(!far.dead && me.ready===6.55,'repeat inside recovery');
      now=6.56; melee();
      check(far.dead,'recovery did not finish');
      for(const hc of [false,true]){
        [far,nearby]=reset(); opt.hc=hc; nearby.team=me.team;
        melee();
        check(!far.dead && !!nearby.dead===hc,'friendly contact hc='+hc);
        // Trigger the opposite swing through the dry bot's normal perception and reaction.
        [far,nearby]=reset(); opt.hc=hc;
        far.yaw=pi; far.weapon=5; far.nextThink=0;
        far.ammo[5]=far.reserve[5]=far.ammo[far.kit.w]=far.reserve[far.kit.w]=0;
        for(let j=0;j<60&&!far.knife;j++){now+=dt;bot(far);}
        check(far.target===me && far.knife>now,'dry bot did not swing');
        check(!me.dead && !!nearby.dead===hc,'bot reached through teammate hc='+hc);
        nearby.p.x=1.5;
        for(let j=0;j<60&&!me.dead;j++){now+=dt;bot(far);}
        check(me.dead && feed[0].weapon==='Knife','bot did not connect when clear');
      }
      [far,nearby]=reset();
      far.p.set(1.25,0,20); nearby.p.set(-.5,0,19.7);
      melee();
      check(!far.dead && nearby.dead,'glancing swing chose less aligned opponent');
      for(const h of [.52,.75,1.2,1.8]){
        [far,nearby]=reset();
        me.h=h; nearby.p.set(0,0,20.32);
        melee();
        check(nearby.dead && !far.dead,'missed a direct hit from height '+h);
      }
      [far,nearby]=reset();
      nearby.p.z=18.84; far.p.z=22;
      melee();
      check(!nearby.dead && !far.dead,'behind or out of range');

      // The doorway is visible at an angle, but the crosshair points into the jamb.
      [far,nearby]=reset();
      me.p.set(-19.6,0,12.95); me.yaw=pi; nearby.p.set(-20.56,0,14.05);
      check(visible(eye(me),eye(nearby)),'doorway fixture');
      melee();
      check(!nearby.dead,'assist reached around nearer cover');
      now++; me.yaw=angle(me.p,nearby.p); melee();
      check(nearby.dead,'aimed swing missed open doorway');
      [far,nearby]=reset();
      me.p.set(-18.5,0,13); me.yaw=pi; nearby.p.set(-18.5,0,14);
      melee();
      check(!nearby.dead && !panes.some(p=>p.broken),'through solid wall');
      now++; me.p.set(-16.58,0,12.9); nearby.p.set(-16.58,0,14.1);
      melee();
      check(nearby.dead && panes.filter(p=>p.broken).length===1,'glass contact');

      [far,nearby]=reset();
      prime('KeyG'); const fuse=throwing.end; melee();
      check(!nearby.dead && !me.knife && throwing.end===fuse,'swing while cooking');
      [far,nearby]=reset(); me.mantle={}; melee();
      check(!nearby.dead && !me.knife,'swing during mantle');
      for(const i of [0,4]){
        [far,nearby]=reset(i);
        const count=--me.ammo[i], reserve=me.reserve[i];
        reload(me,true); check(me.reload>now,'reload setup');
        now+=.1; viewModel(); melee(); prime('KeyQ'); viewModel();
        check(nearby.dead && !throwing && !me.reload && !me.shellTap && !me.reloadQueued,'interrupt '+i);
        check(me.ammo[i]===count && me.reserve[i]===reserve,'reload credit '+i);
        check(blade.visible && gun.position.y<-.45,'weapon obscures knife');
      }

      const rig=blade,mesh=knifeHand.children[0].geometry;
      for(const reduced of [false,true]){
        reset(3); opt.reduceMotion=reduced; ads=1; me.aiming=true;
        melee();
        for(let j=0;j<6;j++){now+=dt;control();}
        viewModel();
        check(!scopeVisible() && blade.visible && blade.parent===hands,'scope transition');
        check((knifeHand.position.x>.23)===reduced,'reduced-motion sweep');
        swap(5); viewModel();
        check(blade===rig && blade.visible && mesh===knifeHand.children[0].geometry,'swap lost strike rig');
        const ammo=me.ammo[5];
        now=6.41; viewModel(); fire(me);
        check(!blade.visible && me.ammo[5]===ammo,'swap skipped melee recovery');
        now=6.56; viewModel();
        check(!blade.visible && gun.position.y>-.25,'weapon did not recover');
        fire(me); check(me.ammo[5]===ammo-1,'fire failed after recovery');
      }
    });
    assert.deepEqual(errors,[]);
    console.log('V melee targeting, cover, stance, equipment conflicts, reloads, view model and recovery passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
