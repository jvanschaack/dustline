const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:854,height:480}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByText('Settings',{exact:true}).click();
    await page.getByRole('button',{name:'Dark flashbangs'}).click();
    await page.reload();
    await page.evaluate(() => {
      function check(ok, reason) { if (!ok) throw Error(reason); }
      check(opt.darkFlash===1, 'setting lost after reload');
      opt.allies=1; opt.enemies=1;
      start(); now=5; paused=false;
      const ally=units[1], enemy=units[2];
      me.p.set(-18.5,0,13);
      const wall=V(-18.5,1.1,14);
      launch(enemy,0,V(),now+2);
      const frag=grenades[0];
      frag.p.copy(wall);
      check(!grenadeThreat(), 'warning through farmhouse wall');
      blast(wall,enemy,grenadeRadius,'Frag');
      check(me.hp===100, 'damage through farmhouse wall');
      me.p.x=frag.p.x=-21;
      check(grenadeThreat()===frag,'missed open doorway');
      frag.a=ally;
      check(!grenadeThreat(),'harmless friendly');
      opt.hc=true;
      check(grenadeThreat()===frag,'missed friendly fire');
      const originalSound=sound, originalWarning=grenadeWarning;
      let tones=0,icons=0;
      sound=freq=>{if(freq===1240)tones++};
      grenadeWarning=()=>icons++;
      tab=true;
      hudDraw();hudDraw();
      tab=false;
      check(tones===1&&icons===0,'scoreboard should retain one audio cue');
      frag.warned=false;
      targeting=2;
      hudDraw();
      targeting=-1;
      hudDraw();
      check(tones===2&&icons===0,'targeting and hardcore audio');
      sound=originalSound;grenadeWarning=originalWarning;
      opt.hc=false;
      frag.a=enemy;me.safe=frag.end;
      check(grenadeThreat()===frag,'missed protection expiry');
      me.safe=0;
      frag.a=me; frag.v.set(0,0,10);
      check(!grenadeThreat(),'fresh outgoing throw');
      frag.v.z=-10;
      check(grenadeThreat()===frag,'missed rebound');
      frag.a=enemy;
      launch(enemy,1,V(),now+.6);
      const sticky=grenades[1];
      sticky.p.copy(frag.p);
      check(grenadeThreat()===sticky,'missed earlier fuse');
      sticky.i=2;
      check(grenadeThreat()===frag,'flash treated as explosive');
      frag.p.z=25;
      check(!grenadeThreat(),'out of range');
      me.blind=now+2;
      for (const dark of [true,false]) {
        opt.darkFlash=dark;
        hudDraw();
        const pixel=ctx.getImageData(2,2,1,1).data;
        check(pixel[0]===(dark?10:255)&&pixel[3]===255,'flash color or coverage');
        check(me.blind===now+2,'duration changed');
      }
      me.blind=now+.5;
      hudDraw();
      check(Math.abs(ctx.getImageData(2,2,1,1).data[3]-128)<=1,'fade mismatch');
      frag.p.copy(sticky.p);
      frag.end=now;
      equipment();
      check(me.dead && !grenades.includes(frag),'live detonation failed');
    });
    assert.deepEqual(errors,[]);
    console.log('Grenade cover, ownership, rebound, fuse, damage and dark flash checks passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
