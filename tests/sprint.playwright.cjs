const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      Object.assign(opt,{allies:0,enemies:1});
      const step=n=>{for(let i=0;i<n;i++){now+=dt;control()}};
      const press=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}));
      const click=()=>window.dispatchEvent(new MouseEvent('mousedown',{button:0}));
      const release=()=>window.dispatchEvent(new MouseEvent('mouseup',{button:0}));
      function setup(hz=60){
        resetKeys();start();paused=false;phase='live';dt=1/hz;now=5;
        me.p.set(0,0,8);me.yaw=0;me.pitch=0;swap(5);now+=.3;
        keys.KeyW=keys.ShiftLeft=true;
      }
      let rows=[];
      for(const hz of [45,60,120,240]){
        setup(hz);step(Math.ceil(hz*.2));click();
        const ready=me.run;
        step(Math.floor(.1*hz));
        const early=me.ammo[5];
        step(Math.ceil(hz*.5));release();
        rows.push([early,me.ammo[5],me.shot>=ready&&me.shot-ready<dt+1e-6]);
        setup(hz);step(Math.ceil(hz*.2));click();release();step(Math.ceil(.3*hz));
        rows.push(me.ammo[5]);
      }
      setup();step(12);click();step(2);release();resetKeys();step(20);
      const cancelled=me.ammo[5];
      setup();step(12);click();release();swap(me.kit.w);step(24);
      const swapped=me.shot;
      setup();step(12);click();damage(me,null,200,'Fall');release();click();
      const dead=[tap,mouse[0],me.runTap];release();
      setup();phase='warm';click();release();phase='live';step(30);
      const warm=me.ammo[5];
      setup();press('ShiftLeft');resetKeys();press('ShiftLeft');
      const tactical=me.tac>now;
      setup();keys.KeyS=true;step(60);press('KeyC');resetKeys();step(55);
      const idle=me.p.distanceTo(V(0,0,8));
      setup();me.p.set(2.89,0,7);me.yaw=pi/2;step(30);press('KeyC');
      const blocked=me.slide>now;
      setup();step(20);press('KeyC');const slide=me.slide>now;
      step(4);press('KeyZ');step(60);
      const stance=me.stance;
      setup();me.p.set(-16.58,1.04,13.5);me.h=1.2;me.stance=1;
      step(1);
      return {rows,cancelled,swapped,dead,warm,tactical,idle,blocked,slide,stance,low:[me.stance,me.run>now]};
    });
    assert.deepEqual(result,{
      rows:Array.from({length:4},()=>[[12,11,true],11]).flat(),
      cancelled:12,swapped:-10,dead:[false,false,false],warm:12,tactical:false,idle:0,blocked:false,slide:true,stance:2,low:[1,false]
    });
    assert.deepEqual(errors,[]);
    console.log('Sprint fire at four tick rates, quick taps, cancelled shot, slide momentum and low ceilings passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
