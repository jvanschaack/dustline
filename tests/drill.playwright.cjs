const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:640,height:480}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let n=42;
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(() => Object.assign(opt,{mode:1,hc:true,allies:3,enemies:7}));
    await page.click('#range');
    for (const key of ['Tab','g','q','c','t','v','Space']) await page.keyboard.press(key);
    assert.deepEqual(await page.evaluate(() => {
      dt=1/60;keys.KeyW=true;
      for(let i=0;i<2000;i++)tick();
      return [phase,units.length,me.p.toArray(),drill.shots,tab,throwing,me.stance,rally,me.knife,emp];
    }), ['live',1,[0,0,6],0,false,null,0,null,0,null]);

    const checks=await page.evaluate(() => drill.plates.map(({p},i) => {
      setPlate(i);
      const o=eye(me);
      const values=[0,.17,.19,.54,.56].map(y=>{
        const ray=p.clone().sub(o);ray.y+=y;ray.normalize();
        const hit=plateHit(o,ray);
        return hit&&!trace(o,ray,hit.t,0).obj?hit.points:null;
      });
      setPlate((i+1)%7);
      return [...values,plateHit(o,p.clone().sub(o).normalize()).points];
    }));
    assert.deepEqual(checks,Array(7).fill([150,150,100,100,null,0]));
    await page.evaluate(() => {me.yaw=Math.PI;});
    await page.mouse.down();
    await page.evaluate(() => tick());
    await page.mouse.up();
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(() => {
      loop(last+85);
      return [paused,drill.shots,drill.hits,Math.round(ends-now)];
    }), [true,1,0,30]);
    await page.getByRole('button',{name:'Resume'}).click();
    assert.deepEqual(await page.evaluate(() => {
      now+=.2;ads=1;kick=drift=sway=0;
      const p=drill.plates[drill.active].p;
      me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-eye(me).y,dist(me.p,p));
      fire(me);reload(me);
      const loading=me.reload>now;
      now=me.reload;tick();
      return [me.score,drill.shots,drill.centers,drill.plates[drill.active].p!==p,loading,me.ammo[0]];
    }), [150,2,1,true,true,30]);
    await page.evaluate(() => {now=ends;tap=true;tick();});
    assert.deepEqual(await page.locator('#board .report b').allTextContents(),['1 / 2','50%','1','150']);
    await page.evaluate(() => {opt.slot=4;});
    await page.getByRole('button',{name:'Try again'}).click();
    assert.deepEqual(await page.evaluate(() => {
      setPlate(1);ads=1;
      const p=drill.plates[1].p;
      me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-eye(me).y,dist(me.p,p));
      fire(me);
      return [me.weapon,drill.shots,drill.hits,me.score===100+50*drill.centers];
    }), [4,1,1,true]);
    await page.keyboard.press('Escape');
    await page.click('#leave');
    await page.reload();
    await page.click('#range');
    await page.keyboard.press('m');
    await page.evaluate(()=>{
      if(!drill.moving)throw Error('Swing selector');
      const o=eye(me);
      for(let n=0;n<360;n++){
        now=n/12+.01;posePlates();
        for(const [i,{p,normal,face}] of drill.plates.entries()){
          setPlate(i);
          if(face.getWorldPosition(V()).addScaledVector(normal,-.03).distanceTo(p)>1e-6)
            throw Error('Rendered face diverged from scoring plane');
          const across=V(normal.z,0,-normal.x);
          for(let k=0;k<9;k++){
            const t=k*pi/4,r=k===8?0:.54;
            const q=p.clone().addScaledVector(across,r*Math.cos(t));q.y+=r*Math.sin(t);
            const ray=q.sub(o).normalize(),hit=plateHit(o,ray);
            if(hit?.points!==(k===8?150:100)||trace(o,ray,hit.t).obj)
              throw Error('Occluded target '+[n,i,k]);
          }
        }
      }
      opt.slot=0;start('swing');dt=1/60;ads=1;
      const p=drill.plates[3].p;
      me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-o.y,dist(me.p,p));
      fire(me);
      if(me.score!==150||drill.shots!==1)throw Error('Swing center missed');
    });
    await page.keyboard.press('m');
    assert.equal(await page.evaluate(()=>drill.moving),true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>{
      const p=drill.plates[0].p.clone();loop(last+80);
      return p.equals(drill.plates[0].p);
    }),true);
    await page.getByRole('button',{name:'Resume'}).click();
    await page.evaluate(()=>{scoreTrigger(100);now=ends;tick()});
    assert.deepEqual(await page.evaluate(()=>[opt.swingBest,opt.drillBest]),[250,150]);
    await page.getByRole('button',{name:'Try again'}).click();
    assert.deepEqual(await page.evaluate(()=>[drill.moving,drill.shots]),[true,0]);
    await page.evaluate(()=>{scoreTrigger(0);now=ends;tick()});
    await page.getByRole('button',{name:'Fixed plates'}).click();
    assert.equal(await page.evaluate(()=>drill.moving),false);
    await page.reload();
    assert.equal(await page.evaluate(()=>opt.swingBest),250);
    assert.deepEqual(await page.evaluate(() => {
      start();
      return [opt.drillBest,opt.hc,opt.mode,units.length,!!emp,phase,drill,first];
    }), [150,true,1,11,true,'warm',null,true]);
    assert.deepEqual(errors,[]);
    console.log('Fixed and swinging steel, 22680 moving rays, timing, records, retry and Cyber restore passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
