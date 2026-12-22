const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      HTMLCanvasElement.prototype.requestPointerLock=()=>{};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      Object.assign(opt,{volume:0,mode:0,allies:0,enemies:1});
      start(true);paused=false;$('menu').hidden=true;swap(5);now=5;dt=1/60;
    });
    // Twelve independent Chrome clicks, spaced 160 ms apart on a 60 Hz timeline.
    // Each click is processed before the next, even when the pistol is cooling.
    for(let i=0;i<12;i++){
      await page.mouse.click(320,180);
      await page.evaluate(i=>{
        if(!tap||mouse[0])throw Error('missing click');
        for(let f=Math.floor(i*9.6);f<Math.floor((i+1)*9.6);f++)tick();
      },i);
    }
    assert.deepEqual(await page.evaluate(()=>[drill.shots,me.ammo[5],me.reload]),[12,0,0]);
    const counts=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const press=()=>{for(const type of ['mousedown','mouseup'])world.dispatchEvent(new MouseEvent(type,{button:0,bubbles:true}))};
      const reset=()=>{
        resetKeys();now=10;ends=100;me.ammo[5]=12;me.nextShot=[];me.ready=me.reload=0;drill.shots=0;
      };
      // Queue mouse events by wall time. Mirror loop()'s substeps, including
      // two physics steps per display frame at 30 Hz.
      let total=0;
      for(const hz of [30,45,60,75,120,144])for(const gap of [156.25,160,180,250,140,80]){
        for(const phase of [.025,.425,.825]){
          reset();
          let t=0,next=phase*1000/hz,clicks=0,first=0;
          while(t<next+100){
            t+=1000/hz;
            if(clicks<12&&t>=next){press();clicks++;next+=gap}
            const n=Math.ceil(1/hz/.023);dt=1/hz/n;
            for(let i=0;i<n;i++){
              const before=drill.shots,due=weaponReadyAt(me);tick();
              if(drill.shots===before)continue;
              if(!before)first=now;
              check(now+1e-8>=due&&now-first+1e-8>=before*60/390,'exceeded 390 RPM');
              check(drill.shots<=clicks,'extra shot');
            }
          }
          if(gap>=156.25){
            check(drill.shots===12,hz+' Hz at '+gap+' ms dropped a click');
            total+=drill.shots;
          }
          check(!me.reload,'last round triggered a reload');
        }
      }
      reset();dt=.005;
      const tapAt=wait=>{me.nextShot[5]=now+wait+dt;press();tick()};
      tapAt(.026);for(let i=0;i<8;i++)tick();
      check(!drill.shots,'accepted early tap');
      tapAt(.025);press();for(let i=0;i<7;i++)tick();
      check(drill.shots===1,'stacked or dropped pending press');
      me.ammo[5]=0;tapAt(.015);for(let i=0;i<8;i++)tick();
      check(!me.reload,'buffered a dry click');
      reset();me.ready=now+.015;tapAt(.02);for(let i=0;i<8;i++)tick();
      check(!drill.shots,'buffered through draw delay');
      reset();world.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
      for(let i=0;i<120;i++)tick();
      check(drill.shots===1,'holding fired repeatedly');
      return total;
    });
    // Even an action pressed and released between two frames cancels a pending tap.
    for(const key of ['m','v','f','g','q','e','r','Shift','Tab','1','Escape']){
      await page.evaluate(()=>{
        resetKeys();start();paused=first=false;$('menu').hidden=true;swap(5);now=5;dt=.005;
        me.nextShot[5]=now+.025;
      });
      await page.mouse.click(320,180);
      assert.ok(await page.evaluate(()=>{tick();return me.skiffTap}));
      await page.keyboard.press(key);
      if(key==='Escape')await page.keyboard.press('Enter');
      assert.ok(await page.evaluate(()=>{
        for(let i=0;i<10;i++)tick();
        return !paused&&!me.skiffTap&&me.ammo[5]===12;
      }),key);
    }
    await page.evaluate(()=>{
      me.skiffTap=true;me.safe=0;damage(me,units[1],999,0);
      if(!me.dead||me.skiffTap)throw Error('death retained a tap');
      me.skiffTap=true;newRound();
      if(me.skiffTap)throw Error('round retained a tap');
    });
    assert.deepEqual(errors,[]);
    console.log(counts+' near-limit and regular clicks passed across six cadences, plus over-speed and cancellation checks');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
