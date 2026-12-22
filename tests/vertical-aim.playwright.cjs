const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const settings=()=>page.getByRole('button',{name:'Settings',exact:true}).click();
    await settings();
    const slider=page.getByRole('slider',{name:'Vertical mouse'});
    const flip=page.getByRole('button',{name:'Invert mouse Y'});
    assert.equal(await slider.inputValue(),'100');
    await slider.focus();
    for(let j=0;j<6;j++)await page.keyboard.press('ArrowLeft');
    assert.equal(await slider.getAttribute('aria-valuetext'),'70%');
    assert.equal(await slider.evaluate(e=>e.nextSibling.textContent),'70%');
    await flip.click();await page.reload();await settings();
    assert.equal(await slider.inputValue(),'70');
    assert.equal(await flip.getAttribute('aria-pressed'),'true');
    for(let [width,height] of [[320,300],[360,320],[480,360],[640,360],[854,480],[1280,720],[1920,1080]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>{
        let m=$('main');
        return m.scrollHeight<=m.clientHeight&&m.scrollWidth<=m.clientWidth&&
          [...m.querySelectorAll('.row')].every(e=>e.scrollWidth<=e.clientWidth)
      }),'settings layout '+width)
    }
    const trials=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      const same=(a,b)=>Math.abs(a-b)<1e-7;
      const data=profileData(),imported=readProfile(data);
      check(data.version===7&&imported.vertical===70&&imported.invertY,'new profile');
      for(let bad of [{vertical:20},{vertical:76},{vertical:155},{invertY:2},{invertY:'true'}]){
        check(!readProfile({...data,settings:{...data.settings,...bad}}),'invalid '+JSON.stringify(bad))
      }
      opt.vertical=100;check(profileData().version===7,'inverted only');
      opt.invertY=0;let legacy=profileData(),old=readProfile(legacy);
      check(legacy.version===1&&!('vertical' in legacy.settings)&&old.vertical===100&&!old.invertY,'old profile');
      Object.assign(opt,{volume:0,allies:0,enemies:1,mode:0});
      start();paused=false;$('menu').hidden=true;dt=1/60;
      let n=0;
      for(let scale of [25,70,100,150])for(let flip of [0,1])for(let sens of [.2,1,3]){
        Object.assign(opt,{vertical:scale,invertY:flip,sens});
        const mult=scale/100*(flip?-1:1);
        for(let zoom of [0,1])for(let side of [-1,1]){
          ads=zoom;me.pitch=me.yaw=0;resetCursor();
          const k=mouseGain();
          lockedLook(6,side*8,10);
          check(same(me.yaw,6*k)&&same(me.pitch,-side*8*k*mult),'locked axes');
          lockedLook(0,side*950,15);check(same(me.pitch,-side*8*k*mult),'spike');
          me.pitch=me.yaw=0;resetCursor();freeCursor(600,540);freeCursor(606,540+side*8);
          check(same(me.yaw,6*k)&&same(me.pitch,-side*8*k*mult),'free axes');
          // Walk into either hard stop and reverse the stroke, including after re-entry.
          for(let start of [0,1.37,-1.37]){
            resetCursor();me.pitch=start;
            const a=side>0?1:1078,b=1079-a;
            freeCursor(600,a);freeCursor(600,540);freeCursor(600,b);
            check((me.pitch-start)*side*mult<0,'direction');
            freeCursor(600,a);check(same(me.pitch,start),'reversal');n++
          }
        }
        me.pitch=0;keys.ArrowUp=true;freeLook();keys.ArrowUp=false;
        check(same(me.pitch,dt*850*mouseGain()),'keyboard changed')
      }
      Object.assign(opt,{sens:3,vertical:150,invertY:1});
      me.pitch=ads=0;resetCursor();
      lockedLook(0,50,50);
      lockedLook(0,-25,55);lockedLook(0,-25,60);
      check(same(me.pitch,0),'uneven reports did not reverse');
      lockedLook(0,120,65);
      check(same(me.pitch,.33*1.5),'single report limit before scaling');
      return n
    });
    assert.equal(trials,288);
    assert.deepEqual(errors,[]);
    console.log('Vertical sensitivity, inversion, locked axes, free strokes, keyboard, settings and profile passed',trials);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
