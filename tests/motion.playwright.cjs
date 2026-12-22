const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:640,height:480},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    assert.equal(await page.evaluate(()=>opt.reduceMotion),1);
    await page.getByRole('button',{name:'Settings'}).click();
    const toggle=page.getByRole('button',{name:'Reduce camera motion'});
    await toggle.press('Space');
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await page.reload();
    assert.equal(await page.evaluate(()=>opt.reduceMotion),0);
    await page.evaluate(()=>{
      start();paused=false;now=4;dt=1/60;me.speed=5;
      weaponBob=1;shake=.15;kick=.025;drift=-.015;sway=.008;
      const pose=()=>{
        pov();viewModel();
        return [...camera.position.toArray(),...camera.quaternion.toArray(),
                ...gun.position.toArray(),...gun.quaternion.toArray()];
      };
      const normal=pose();
      opt.reduceMotion=1;
      const steady=pose();
      if(normal[1]===steady[1]||normal[8]===steady[8])throw Error('Expected walking motion by default');
      for(let i=1;i<=60;i++){
        me.walk=i*.2;aim=i*.0004;
        const next=pose();
        if(next.some((v,j)=>v!==steady[j]))throw Error('Camera or weapon moved');
        if(camera.getWorldDirection(V()).distanceTo(look(me))>1e-7)
          throw Error('Camera diverged from shot direction');
      }
      ads=1;pov();
      if(camera.fov>=opt.fov||!kick||!drift||!sway)throw Error('Lost ADS or recoil');
      opt.reduceMotion=0;
      if(pose()[1]===steady[1])throw Error('Did not resume bob');
    });
    assert.deepEqual(errors,[]);
    console.log('Motion preference, keyboard override, walking, shake, recoil and zoom passed');
  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
