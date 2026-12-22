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
    page.on('console', m => { if (m.type()==='error') errors.push(m.text()); });
    await page.addInitScript(() => {
      window.requestAnimationFrame=()=>0;
      let n=971;
      window.resetSeed=()=>{n=971;window.draws=0;};
      window.resetSeed();
      Math.random=()=>{window.draws++;return (n=Math.imul(n,1664525)+1013904223>>>0)/4294967296;};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const results = await page.evaluate(() => {
      function check(ok,msg){if(!ok)throw Error(msg);}
      Object.assign(opt,{mode:0,hc:false,allies:0,enemies:1,shadows:0,reduceMotion:0,darkFlash:0});
      start(); paused=false; phase='live'; now=6; dt=1/60;
      me.p.set(0,0,21);me.yaw=me.pitch=0;
      const p=V(0,.2,10), random=[];
      // Three also draws UUIDs when lazy pools first grow. Preserve the
      // original stream through pool fill, reuse and simultaneous airstrikes.
      for(let i=0;i<6;i++){
        resetSeed();explosion(p,i%2?9:7);effects();flushEffects();
        random.push(window.draws);
      }
      const batches=Object.values(pools).map(pool=>pool.batch);
      let calls=0;
      for(const batch of batches)batch.onAfterRender=()=>calls++;
      loop(last);
      check(calls===4 && batches.every(b=>b.count<=56),'blast draw budget');
      check(!smoke.length && pools.smog.mat.transparent && !pools.smog.mat.depthWrite,'visual smoke became cover');
      me.dead=now;replay={duration:2};flushEffects();
      check(batches.every(b=>!b.visible),'live effects in replay');
      me.dead=0;replay=null;
      function expire(){
        now+=1.5;effects();flushEffects();
        check(batches.every(b=>!b.visible),'lingering effects');
      }
      function active(type){return pools[type].list.filter(f=>f.o.visible);}
      function sample(hz,reduceMotion,darkFlash){
        expire();resetSeed();Object.assign(opt,{reduceMotion,darkFlash});
        blast(p,units[1],7,'Frag');
        dt=1/hz;
        for(let i=0;i<hz/10;i++){now+=dt;effects();}
        flushEffects();
        check(window.draws===392,'preferences changed RNG');
        const reach=Math.max(...active('ember').map(f=>f.o.position.distanceTo(p)));
        const glow=active('fire').reduce((sum,f)=>sum+f.tint.g,0);
        check(reach>0 && glow>0 && active('smog').some(f=>f.layer==='dust'),'missing layers');
        return {reach,glow};
      }
      const regular=sample(60,0,0),fast=sample(240,0,0),gentle=sample(60,1,0),dim=sample(60,0,1);
      check(Math.abs(regular.reach-fast.reach)<1e-6 && Math.abs(regular.glow-fast.glow)<1e-6,'frame drift');
      check(gentle.reach<regular.reach*.6 && dim.glow<regular.glow*.5,'comfort settings');
      expire();explosion(V(0,22,10),6);
      check(active('smog').every(f=>f.layer==='soot'),'airborne dust ring');
      expire();explosion(V(-18.5,.25,14),7);now+=.13;effects();
      check(active('ember').length && active('ember').every(f=>f.o.position.z>=13.64),'sparks through farmhouse');
      expire();
      for(const type of ['fire','smog']){
        fx(type,p,V(),.1,.085);effects();flushEffects();
        const [muzzle]=active(type);
        check(!muzzle.layer && muzzle.tint.getHex()===fxColors[type],'reused a burst as muzzle smoke');
      }
      check(renderer.getContext().getError()===0,'WebGL error');
      return {calls,random,regular,gentle,dim};
    });
    assert.deepEqual(errors,[]);
    assert.deepEqual(results.random,[760,728,504,504,392,392]);
    console.log('Blast visuals passed',results);
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
