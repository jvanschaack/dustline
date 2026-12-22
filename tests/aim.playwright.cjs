const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByText('Settings',{exact:true}).click();
    await page.getByRole('button',{name:'Toggle aim'}).click();
    await page.reload();
    await page.evaluate(() => {
      opt.slot=3;
      start();
      paused=false;
      $('menu').hidden=true;
      now=5;
    });
    const right = () => page.mouse.click(300,300,{button:'right'});
    const advance = n => page.evaluate(n => {
      dt=1/60;
      for (let i=0; i<n; i++) {now+=dt;control();}
      return [ads, me.steady, me.recovering, me.tac];
    },n);
    await right();
    assert.deepEqual(await advance(30), [1,false,false,0]);
    await page.keyboard.press('ShiftRight');
    await page.keyboard.down('ShiftRight');
    assert.deepEqual(await advance(180), [1,true,false,0]);
    assert.deepEqual(await advance(62), [1,false,true,0]);
    assert.ok(await page.evaluate(() => {
      for(let i=0;i<210;i++) {now+=dt;control();if(me.steady)return false;}
      return true;
    }), 'Steady aim reactivated before recovering half a breath');
    assert.deepEqual(await advance(40), [1,true,false,0]);
    await page.keyboard.up('ShiftRight');
    await right();
    assert.deepEqual(await advance(30), [0,false,false,0]);
    await right();
    await advance(30);
    await page.keyboard.press('v');
    assert.equal((await advance(40))[0],0);
    await right();
    await advance(30);
    await page.keyboard.press('2');
    assert.equal((await advance(30))[0],0);
    await right();
    await advance(30);
    await page.keyboard.down('ShiftLeft');
    assert.deepEqual(await advance(360),[1,false,false,0]);
    assert.equal(await page.evaluate(() => breath),0);
    await page.keyboard.up('ShiftLeft');
    await page.evaluate(() => {me.ammo[5]--;});
    await page.keyboard.press('r');
    assert.equal((await advance(30))[0],0);
    await page.evaluate(() => {spawn(me);opt.toggleAim=0;});
    await page.mouse.down({button:'right'});
    assert.equal((await advance(30))[0],1);
    await page.mouse.up({button:'right'});
    assert.equal((await advance(30))[0],0);
    const wheel=await page.evaluate(()=>{
      let stamp=0;
      const scroll=(deltaY,options={},gap=200)=>{
        const e=new WheelEvent('wheel',{deltaY,cancelable:true,...options});
        Object.defineProperty(e,'timeStamp',{value:stamp+=gap});
        window.dispatchEvent(e);
        return me.weapon;
      };
      const primary=me.weapon;
      const ignored=[scroll(0,{deltaX:100}),scroll(2,{deltaX:80}),scroll(120,{ctrlKey:true}),
        scroll(-120,{metaKey:true}),scroll(70,{altKey:true})];
      ignored.push(scroll(8,{deltaX:100}),scroll(9,{deltaX:80},12),scroll(9,{deltaX:32},12),
        scroll(8,{deltaX:4},12),scroll(5,{deltaX:2},12));
      for(const state of ['warm','result']){phase=state;ignored.push(scroll(100));}
      phase='live';targeting=2;ignored.push(scroll(120));targeting=-1;
      ignored.push(scroll(1));
      const first=scroll(120),ready=me.ready;
      for(let i=0;i<51;i++){now+=.01;scroll(3,{},10);}
      const burst=[me.weapon,me.ready===ready];
      const reverse=scroll(-1,{deltaMode:1,shiftKey:true});
      tab=true;scroll(120);tab=false;
      const momentum=scroll(40,{},15);
      const trackpad=[scroll(4),scroll(4,{},12),scroll(4,{},12)];
      return [ignored.every(w=>w===primary),first,burst,reverse,momentum,trackpad];
    });
    assert.deepEqual(wheel,[true,5,[5,true],3,3,[3,3,5]]);
    assert.deepEqual(errors,[]);
    console.log('Aim preference, recovery, swap, reload, wheel gestures and scrolling boundaries passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
