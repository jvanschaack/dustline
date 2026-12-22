const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      window.setupDeath=(mode,weapon=0,short=false)=>{
        Object.assign(opt,{mode,hc:false,allies:1,enemies:1,diff:2});
        start();phase='live';now=4;paused=false;dt=1/60;$('menu').hidden=true;
        let ally=units[1],enemy=units[2];
        me.p.set(0,0,6);me.hp=1;me.blind=10;
        ally.p.set(2,0,6);ally.weapon=3;ally.scoped=true;ally.walk=1;ally.speed=4;
        Object.assign(enemy,{target:me,weapon,ammo:{[weapon]:10},ready:0});
        enemy.p.set(0,0,3);enemy.pitch=-.1;enemy.yaw=pi-.02;
        if(!short){
          historyFrames.push(recordFrame());
          now+=.05;enemy.p.x=.3;enemy.yaw=-pi+.02;
          historyFrames.push(recordFrame());
        }
        now+=.04;enemy.p.x=0;enemy.yaw=pi;enemy.kit.a=2;
        fire(enemy);
        if(!killcamActive())throw Error('Lethal shot did not start replay');
        return me.dead;
      };
    });
    const played=await page.evaluate(()=>{
      const death=setupDeath(0),ally=units[1],enemy=units[2];
      const path=enemy.shotLine;
      ally.scoped=ally.grounded=false;ally.speed=0;ally.shot=death;
      enemy.weapon=5;enemy.shotLine=null;enemy.kit.a=0;enemy.p.set(39,0,50);
      const audioEvents=[],original=gunshot;
      gunshot=(i,p,q)=>audioEvents.push([i,q]);
      now=death+.025;loop(last);
      const ok=[Math.abs(camera.position.x-.15)<1e-6,Math.abs(Math.abs(camera.rotation.y)-pi)<1e-5,
        ally.glint.visible,ally.shadow.visible,Math.abs(ally.legs[1].rotation.x)>.3,
        !enemy.body.visible,ctx.getImageData(10,180,1,1).data[3]===0];
      now=death+.1;loop(last);loop(last);
      ok.push(replayTrace.visible,replayTrace.position.distanceTo(path.from.clone().lerp(path.to,.5))<1e-6);
      gunshot=original;
      now=death+.3;loop(last);
      ok.push(!replayTrace.visible,watch===ally,!!me.dead);
      return {ok,audioEvents};
    });
    assert.ok(played.ok.every(Boolean),JSON.stringify(played));
    assert.deepEqual(played.audioEvents,[[0,true]]);
    for(const mode of [0,1]){
      const death=await page.evaluate(mode=>setupDeath(mode,4,true),mode);
      await page.keyboard.press('Space');
      assert.deepEqual(await page.evaluate(()=>{
        loop(last);
        return [killcamActive(),watch.id,me.dead,me.down,me.deaths];
      }),[false,1,death,!!mode,1]);
      assert.ok(await page.evaluate(()=>{
        if(opt.mode){
          const ally=units[1];ally.p.copy(me.p);interact(ally);now+=C.revive+.1;interact(ally);
        }else{
          now=me.dead+C.respawn-.1;tick();if(!me.dead)return false;
          now=me.dead+C.respawn;tick();
        }
        return !me.dead&&!replay;
      }));
    }
    assert.deepEqual(await page.evaluate(()=>{
      opt.mode=0;start();now=4;damage(me,units[2],300,'Frag');pov();
      return [killcamActive(),watch.id,replay.weapon];
    }),[false,1,'Frag']);
    for(const [mode,width,height] of [[0,1080,608],[2,640,360],[0,480,320],[2,320,300]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>hud.width===w,width,{polling:20});
      await page.evaluate(()=>{opt.slot=0;Object.assign(opt.kits[9],{w:3,a:3})});
      const death=await page.evaluate(mode=>setupDeath(mode),mode);
      await page.keyboard.press('[');
      const picked=await page.evaluate(()=>{
        const print=ctx.fillText,text=[];
        ctx.fillText=function(s,x,y,maxWidth){
          if(y>hud.height-125){
            const size=Math.min(ctx.measureText(s).width,maxWidth);
            const left=x-(ctx.textAlign==='right'?size:ctx.textAlign==='center'?size/2:0);
            if(left<0||left+size>hud.width)throw Error('Clipped '+s);
            text.push(s)
          }
          print.call(this,s,x,y,maxWidth)
        };
        try{loop(last)}finally{ctx.fillText=print}
        return [opt.slot,me.weapon,me.kit.w,me.dead,killcamActive(),text.includes('NEXT CLASS'),
          text.some(s=>String(s).includes('CUSTOM 05')&&s.includes('LODESTAR'))]
      });
      assert.deepEqual(picked,[9,0,0,death,true,true,true]);
      await page.keyboard.down('Tab');await page.keyboard.press(']');await page.keyboard.up('Tab');
      await page.keyboard.press('Control+]');
      assert.equal(await page.evaluate(()=>opt.slot),9);
      await page.keyboard.press('Space');await page.keyboard.press(']');
      assert.equal(await page.evaluate(()=>opt.slot),0);
      await page.keyboard.press('[');
      assert.deepEqual(await page.evaluate(()=>{
        now=me.dead+C.respawn-.05;tick();
        if(!me.dead||me.weapon!==0)throw Error('early issue');
        now=me.dead+C.respawn;tick();
        return [me.weapon,me.ammo[3],mag(me,3),JSON.parse(localStorage.getItem('dustline2')).slot]
      }),[3,8,8,9]);
      await page.keyboard.press(']');
      assert.equal(await page.evaluate(()=>opt.slot),9);
    }
    await page.evaluate(()=>{opt.slot=0;setupDeath(1)});
    await page.keyboard.press(']');
    assert.equal(await page.evaluate(()=>opt.slot),0,'Cyber revive changed kit');
    assert.deepEqual(errors,[]);
    console.log('Historical poses, fatal trace, one shot cue, flash, skip, respawn, revive and indirect kills passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
