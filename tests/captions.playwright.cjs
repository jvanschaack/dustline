const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      let seed=42;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0
    });
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const settings=()=>p.getByRole('button',{name:'Settings',exact:true}).click();
    await settings();
    const toggle=p.getByRole('button',{name:'Combat captions',exact:true});
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await toggle.focus();await p.keyboard.press('Space');
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    await p.reload();await settings();
    assert.equal(await toggle.getAttribute('aria-pressed'),'true');
    for(let [width,height] of [[1600,900],[854,480],[640,360],[360,320],[320,300]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>{
        const main=$('main'),b=main.querySelector('.primary').getBoundingClientRect();
        return main.scrollHeight<=main.clientHeight&&b.bottom<=main.getBoundingClientRect().bottom
      }),'settings overflow at '+[width,height])
    }
    await p.setViewportSize({width:1080,height:608});
    await p.waitForFunction(()=>hud.width===1080&&hud.height===608,null,{polling:20});
    await p.evaluate(()=>{
      const check=(v,s)=>{if(!v)throw Error(s)};
      const legacy=()=>{opt.captions=0;return profileData()};
      profileView();check($('profileInfo').textContent.includes('Combat captions'),'missing export guidance');
      let saved=profileData();
      check(saved.version===5&&readProfile(saved).captions,'portable setting');
      saved.settings.captions='yes';check(!readProfile(saved),'invalid flag');
      delete saved.settings.captions;check(!readProfile(saved),'missing flag');
      for(let patch of [{},{runBest:10},{weather:4},{mode:3}]){
        Object.assign(opt,patch);
        let old=legacy();opt.captions=1;
        check(!('captions' in old.settings)&&readProfile(old).captions===0,'legacy '+old.version);
        old.settings.captions=1;check(!readProfile(old),'unexpected key')
      }
      Object.assign(opt,{mode:0,weather:0,allies:1,enemies:1,volume:0,hc:false});
      start();paused=false;phase='live';now=12;resetKeys();
      const a=units[1],b=units[2];
      me.p.set(0,0,15);me.yaw=0;a.p.set(-3,0,13);b.p.set(4,0,13);
      a.speed=4;a.kit.r=1;a.stance=0;
      const reports=()=>{
        footstep(a,'soil');gunshot(1,b.p,false,false,1.5)
      };
      const text=()=>{
        let seen=[],fill=ctx.fillText;
        ctx.fillText=function(s,...rest){if(['Gunfire','Reload','Steps','‹','›'].includes(s))seen.push(s);fill.call(this,s,...rest)};
        try{hudDraw()}finally{ctx.fillText=fill}
        return seen.join(' ')
      };
      opt.captions=0;reports();check(!me.movementCue&&!me.shotCue&&!text(),'disabled');
      opt.captions=1;reports();
      check(text()==='Steps ‹ Gunfire ›','muted stereo '+text());
      check(!stepVoices.size&&!fieldCues.size,'muted audio started');
      me.yaw=pi;b.p.x=-6;
      check(text()==='Steps ‹ Gunfire ›','caption followed a source or camera turn');
      now+=1;check(!text(),'expired');
      a.p.set(-2,0,15);
      weaponCue('release',a);check(text()==='Reload ›','magazine cue '+text());
      now+=1;weaponCue('shell',a);check(text()==='Reload ›','shell');
      now+=1;
      footstep(me,'soil');gunshot(1,me.p,false);weaponCue('release',me);
      check(!text(),'self noise');
      b.p.set(0,0,-15);gunshot(1,b.p,true);footstep(b,'soil');weaponCue('release',b);
      check(!text(),'faint or distant cues');
      a.kit.r=0;a.stance=2;footstep(a,'soil');check(!text(),'soft prone step');
      a.stance=0;a.kit.r=1;b.p.set(4,0,13);me.yaw=0;
      for(let key of ['KeyM','dead','tab']){
        if(key==='KeyM')keys.KeyM=true;else if(key==='tab')tab=true;else me.dead=now;
        reports();me.dead=tab=keys.KeyM=false;
        check(!text(),'leaked during '+key)
      }
      opt.hc=true;reports();check(!!text(),'hardcore audio missing');
      stopCombatAudio();check(!text(),'cleanup');
      // A saturated mix can reject a quiet sound. Muted play still needs standalone cues.
      stopCombatAudio();audioOn();opt.volume=45;
      me.p.set(0,0,15);a.p.set(-1,0,15);b.p.set(3,0,12);
      b.stance=0;b.speed=4;b.kit.r=1;
      for(let i=0;i<6;i++)weaponCue('bolt',a);
      for(let i=0;i<8;i++)footstep(me,'soil');
      check(fieldCues.size===6&&stepVoices.size===8,'voice budgets');
      weaponCue('release',b);footstep(b,'soil');
      check(!me.movementCue,'captioned a dropped sound');
      stopCombatAudio();
      weaponCue('release',b);check(me.movementCue?.text==='Reload','admitted magazine');
      stopCombatAudio();
      footstep(b,'soil');check(me.movementCue?.text==='Steps','admitted footstep');
      stopCombatAudio();opt.volume=0;
      reports();spawn(me);check(!me.movementCue&&!me.shotCue,'respawn');
      // Same two-metre separation through a farmhouse wall and its doorway.
      for(let x of [-18.5,-21]){
        stopCombatAudio();me.p.set(x,0,13);a.p.set(x,0,15);
        me.yaw=0;weaponCue('seat',a);
        check(!!me.movementCue===(x===-21),'doorway attenuation '+x)
      }
    });
    await p.setViewportSize({width:640,height:360});
    await p.waitForFunction(()=>hud.height===360,null,{polling:20});
    await p.evaluate(()=>{
      Object.assign(opt,{mode:2,hc:false});start();
      paused=false;phase='live';now=12;resetKeys();$('menu').hidden=true;
      me.p.set(0,0,15);me.yaw=me.pitch=0;
      units[1].p.set(-2,0,15);units[2].p.set(5,0,10);
      relay.warned=true;
      weaponCue('release',units[1]);gunshot(1,units[2].p,false,false,1.5);
      let heard=[],fill=ctx.fillText;
      ctx.fillText=function(s,x,y,...rest){
        if(['Reload','Gunfire'].includes(s)||s.startsWith?.('TAKE'))heard.push([s,y]);
        fill.call(this,s,x,y,...rest)
      };
      try{loop(last)}finally{ctx.fillText=fill}
      if(heard.length!==3||heard.some(([s,y])=>s.startsWith('TAKE')?y>170:y<230))
        throw Error('rotation covered an objective '+JSON.stringify(heard))
    });
    assert.deepEqual(errors,[]);
    console.log('Combat captions, muted cues, stereo, cutoffs, timing, profile formats and small settings passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
