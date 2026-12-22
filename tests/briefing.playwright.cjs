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
    const key=k=>page.keyboard.press(k);
    const focus=()=>page.evaluate(()=>document.activeElement.textContent);
    const sizes=[[1366,768],[1280,720],[1024,640],[854,480],[640,480],[800,450],[854,360],[640,360],[480,320],[360,640]];
    for(let [width,height] of sizes){
      await page.setViewportSize({width,height});
      const maps=new Set();
      for(let mode=0;mode<4;mode++){
        const report=await page.evaluate(mode=>{
          hideHelp();Object.assign(opt,{mode,hc:mode===1,allies:4,enemies:8});
          menu(0);resize();deploy();
          const veil=$('overlay'),panel=veil.querySelector('.briefing');
          const canvas=panel.querySelector('canvas'),map=canvas.getBoundingClientRect();
          const body=panel.querySelector('.briefBody').getBoundingClientRect();
          const text=panel.querySelector('p').getBoundingClientRect();
          const start=panel.querySelector('.primary').getBoundingClientRect();
          const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          let hash=0;
          for(let i=0;i<pixels.length;i+=136)hash=Math.imul(31,hash)+pixels[i]|0;
          return {inside:veil.scrollWidth<=innerWidth&&veil.scrollHeight<=innerHeight&&
                    start.bottom<=innerHeight&&start.top>=body.bottom&&text.top>=0,
                  map:innerWidth<=600?map.width===0:map.width>120&&map.left>=text.right&&
                    Math.abs(map.width-map.height)<1&&map.right<=body.right+1&&map.bottom<=body.bottom+1,
                  title:panel.querySelector('h2').textContent,hardcore:panel.textContent.includes('Friendly fire'),
                  ready:!playing&&units.length===0&&first&&$('menu').inert,hash};
        },mode);
        assert.ok(report.inside&&report.map&&report.ready,JSON.stringify({width,height,mode,report}));
        maps.add(report.hash);
        assert.equal(report.title,['Team Deathmatch','Cyber Attack','Relay','Salvage'][mode]);
        assert.equal(report.hardcore,mode===1);
        assert.equal(await focus(),'Start match');
      }
      assert.equal(maps.size,4,'mode-specific maps');
    }
    await page.setViewportSize({width:854,height:480});
    await key('Escape');
    // Exercise the full Relay launch after previewing the fourth mode.
    await page.getByRole('button',{name:/Previous game mode/}).click();
    await page.getByRole('button',{name:'Deploy'}).focus();
    await key('Enter');await key('Tab');
    assert.match(await focus(),/All controls/);
    await key('Shift+Tab');assert.equal(await focus(),'Start match');
    await key('h');
    assert.match(await page.locator('#overlay .grid').textContent(),/Call out enemy/);
    assert.equal(await focus(),'Start match');
    await key('Escape');assert.equal(await focus(),'Deploy');
    await key('Enter');await page.click('.allKeys');await key('Enter');
    assert.deepEqual(await page.evaluate(()=>[playing,paused,first,!!relay,$('menu').inert]),[true,false,false,true,false]);
    await page.evaluate(()=>pauseSession());
    await page.waitForFunction(()=>!captured()&&!hadLock,null,{polling:30});
    await page.getByRole('button',{name:'Resume',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>[paused,$('overlay').hidden]),[false,true]);
    assert.deepEqual(errors,[]);
    console.log('First deployment, mode maps, compact layouts, keyboard, controls and resume passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
