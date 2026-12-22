const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const setup=async(mode=0)=>page.evaluate(mode=>{
      Object.assign(opt,{allies:1,enemies:1,hc:true,slot:0,mode});
      start();resetKeys();now=6;phase='live';paused=false;dt=1/60;
      $('menu').hidden=$('board').hidden=true;
      me.p.set(0,0,21);units[1].p.set(-17,0,10);me.awards=[2];
      me.kit.s=[0,1,2];
      // Exercise hosts without pointer lock. Do not let a previous click recapture.
      world.requestPointerLock=undefined;
    },mode);
    const status=()=>page.evaluate(()=>[targeting,tab,me.awards.length,aircraft.length,paused]);
    await setup();
    await page.keyboard.down('Tab');await page.evaluate(()=>loop(last));
    await page.keyboard.press('5');
    assert.deepEqual(await status(),[-1,true,1,0,false]);
    await page.keyboard.up('Tab');await page.keyboard.press('5');
    await page.evaluate(()=>{
      const {x,y}=tacticalMap();
      window.dispatchEvent(new MouseEvent('mousedown',{button:0,clientX:x,clientY:y}));
      if(!strikeCursor||aircraft.length||!targetingActive())throw Error('unseen stationary strike');
    });
    await page.keyboard.down('Tab');await page.evaluate(()=>loop(last));
    assert.equal(await page.locator('#board').isVisible(),false);
    await page.keyboard.up('Tab');
    await page.mouse.click(10,10);
    await page.mouse.click(640,360,{button:'middle'});
    assert.deepEqual(await status(),[2,false,1,0,false]);
    await page.mouse.click(640,360,{button:'right'});
    assert.deepEqual(await status(),[-1,false,1,0,false]);
    await page.keyboard.press('5');
    await page.evaluate(()=>damage(me,units[2],200,'Knife'));
    assert.deepEqual(await status(),[-1,false,1,0,false]);
    assert.equal(await page.evaluate(()=>{now+=C.respawn+.01;tick();return me.dead}),0);
    await setup(1);await page.keyboard.press('5');
    await page.evaluate(()=>result(0,'Test'));
    assert.deepEqual(await status(),[-1,false,1,0,false]);
    await setup();await page.keyboard.press('5');await page.keyboard.press('Escape');
    assert.deepEqual(await status(),[-1,false,1,0,true]);

    for(const [width,height,rotate] of [[1280,720,false],[640,360,true],[390,650,true]]){
      await setup();await page.keyboard.press('5');await page.setViewportSize({width,height});
      if(rotate)await page.keyboard.press('r');
      const {x,y,s}=await page.evaluate(()=>tacticalMap());
      const hover=async(u,v)=>{
        await page.mouse.move(x+u*s/120,y+v*s/120);
        return page.evaluate(()=>{
          const text=[],old=label;
          label=(t,...args)=>{text.push(t);old(t,...args)};
          loop(last);label=old;
          return text
        });
      }
      assert.ok((await hover(0,21)).includes('DANGER CLOSE'));
      assert.ok((await hover(-17,10)).includes('ALLY IN AREA'));
      assert.ok((await hover(rotate?0:58,rotate?58:0)).includes('1 OFF MAP'));
      assert.ok((await hover(-8,-13)).includes(rotate?'N–S':'W–E'));
      const expected=await page.evaluate(()=>{
        const p=strikePoint(strikeCursor.x,strikeCursor.y);
        return [p.x,p.z]
      });
      await page.mouse.down();await page.mouse.up();
      assert.deepEqual(await status(),[-1,false,0,3,false]);
      const hits=await page.evaluate(()=>{
        const points=[],old=blast;
        blast=(p,...args)=>{points.push([p.x,p.z]);old(p,...args)};
        for(let i=0;i<360;i++){now+=dt;air()}
        blast=old;
        if(me.reload||tap||mouse[0])throw Error('key leaked to weapon');
        return points
      });
      assert.equal(hits.length,3);
      hits.sort((a,b)=>a[+rotate]-b[+rotate]);
      for(let i=0;i<3;i++)for(let j=0;j<2;j++)
        assert.ok(Math.abs(hits[i][j]-expected[j]-(j===+rotate?(i-1)*7:0))<.001,'preview mismatch');
    }
    assert.deepEqual(errors,[]);
    console.log('Strike previews, rotation, warnings, resize, scoreboard, cancel, respawn and round transitions passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
