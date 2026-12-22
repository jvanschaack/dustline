const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:608},offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      function setup(hc=false,slot=1,mode=1){
        resetKeys();Object.assign(opt,{mode,hc,allies:2,enemies:1,slot,volume:0});
        start();phase='live';paused=false;now=9;ends=149;dt=1/60;$('menu').hidden=true;
        me.p.set(0,0,2);me.yaw=pi;me.grounded=true;
        const [,flint,echo,foe]=units;
        flint.p.set(-2,0,14);echo.p.set(1,0,3.5);foe.p.set(0,0,-15);
        if(emp){emp.p.set(22,0,-35);updateCase()}
        damage(me,foe,200,'Frag');now+=.7;
        replay.focus=flint;
        return [flint,echo,foe]
      }
      const press=(options={})=>{
        for(let type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code:'KeyQ',...options}))
      };
      for(const mode of [0,1,2,3]){
        opt.mode=mode;help(false);
        const guide=$('overlay').textContent;
        check(guide.includes('Drop smoke while downed')===(mode===1)&&guide.includes('revive')===(mode===1)&&
          guide.includes('Swap primary')===(mode===0||mode===2),'irrelevant bindings');
        hideHelp()
      }
      for(const slot of [0,1])for(const mode of [0,1,2,3]){
        setup(false,slot,mode);
        if(slot===1&&mode===1)continue;
        press();check(!grenades.length&&me.tactical===1,'flash or other mode')
      }
      const reject=(why,options)=>{
        press(options);
        check(!grenades.length&&me.tactical===1,'spent smoke '+why)
      };
      setup();
      for(const key of ['ctrlKey','altKey','metaKey','repeat'])reject(key,{[key]:true});
      keys.KeyQ=true;reject('held');
      tab=true;reject('scoreboard');tab=false;
      paused=true;reject('pause');paused=false;
      me.grounded=false;reject('airborne');me.grounded=true;
      me.out=15;reject('boundary');me.out=0;
      replay.duration=2;reject('killcam');replay.duration=0;
      phase='result';reject('result');phase='live';
      me.down=false;reject('eliminated');me.down=true;
      const deadline=ends;
      ends=now+1;reject('too late to bloom');ends=deadline;
      now=me.dead+C.bleed;reject('bleed out');
      const [flint,echo]=setup();flint.dead=echo.dead=now;reject('wipe');
      setup();me.tactical=0;press();check(!grenades.length,'empty tactical');
      // Smoke can cover a defuse. A held tactical must not drop on death.
      const [helper]=setup(true);
      Object.assign(emp,{planted:true,team:1,end:now+8});
      emp.p.copy(me.p);helper.p.set(.8,0,3);helper.kit.r=0;
      interact(helper);const defuse=helper.action;
      check(defuse?.name==='Defuse','missing defuse');
      press();now+=1.8;equipment();interact(helper);
      now+=.8;equipment();interact(helper);
      check(helper.action===defuse&&smoke.length===1,'smoke interrupted defuse');
      now+=.4;interact(helper);check(helper.defuses===1,'lost defuse');
      setup();me.dead=0;me.down=false;me.hp=100;me.safe=0;
      dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ'}));
      check(throwing?.i===3,'live tactical');
      damage(me,units[3],200,'Frag');
      check(!throwing,'death left throw primed');
      reject('held across death');
      press();check(grenades.length===1&&!me.tactical,'fresh press after priming');
      const labelText=[],original=label;
      label=(s,...rest)=>{labelText.push(s);original(s,...rest)};
      // The shooter view advertises a post-replay option but cannot spend it.
      resetKeys();Object.assign(opt,{mode:1,hc:false,allies:1,enemies:1,slot:1});
      start();phase='live';paused=false;now=8;ends=150;dt=1/60;$('menu').hidden=true;
      me.p.set(0,0,6);me.hp=1;me.grounded=true;
      const bot=units[2];bot.p.set(0,0,3);bot.yaw=pi;bot.pitch=-.1;
      Object.assign(bot,{target:me,weapon:0,ready:0});bot.ammo[0]=30;
      historyFrames.push(recordFrame());now+=.05;fire(bot);
      loop(last);
      check(killcamActive()&&labelText.some(s=>s.includes('AFTER REPLAY')),'replay guide');
      reject('during real killcam');
      dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));
      press();check(!killcamActive()&&grenades.length===1&&!me.tactical,'skip and drop');
      window.downOffer=hc=>{
        resize();
        const [flint,echo,foe]=setup(hc);
        interact(echo,me);const hold=echo.action;
        labelText.length=0;loop(last);
        check(watch===flint&&labelText.some(s=>s.includes('[Q]')&&s.includes('1.75s'))&&
          labelText.includes('Echo is reviving you'),'offer while watching another ally');
        window.finishHold=()=>{
          press();check(grenades.length===1,'double drop');
          const [g]=grenades;
          check(g.a===me&&g.i===3&&g.stuck&&g.p.distanceTo(me.p)<.1&&g.end===now+1.75,'placement or fuse');
          check(!me.tactical&&flint.tactical===1&&echo.tactical===1&&echo.action===hold,'charge or interruption');
          const advance=n=>{for(let i=0;i<n;i++){now+=dt;equipment();interact(echo,me)}};
          advance(60);labelText.length=0;loop(last);
          check(!smoke.length&&labelText.some(s=>s.includes('SMOKE AT YOUR BODY IN')),'early cover or missing fuse');
          advance(87);
          check(me.down&&!grenades.length&&smoke.length===1&&!visible(eye(foe),eye(me))&&
            inReach(echo,me.p)&&echo.action===hold,'cover blocked rescue '+[me.down,grenades.length,smoke.length,smoke[0]?.r,echo.action===hold]);
          now=hold.start+hold.time;interact(echo,me);
          check(!me.dead&&me.hp===(hc?30:100)&&!me.tactical&&echo.revives===1,'revive changed kit or health');
          now+=1.5;damage(me,foe,200,'Frag');press();
          check(me.down&&!me.tactical&&!grenades.length,'another charge on second knockdown');
          newRound();check(!smoke.length&&!grenades.length&&me.tactical===1,'round reset')
        }
      }
    });
    for(const [width,height,hc] of [[1080,608,false],[640,360,true],[320,300,false],[390,844,true]]){
      await page.setViewportSize({width,height});
      await page.evaluate(hc=>downOffer(hc),hc);
      await page.keyboard.press('q');
      await page.evaluate(()=>finishHold());
    }
    assert.deepEqual(errors,[]);
    console.log('Downed smoke, fuse, spectator inputs, revive, inventory, guards and four layouts passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
