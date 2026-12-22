const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      HTMLCanvasElement.prototype.requestPointerLock=()=>{};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{opt.volume=0});
    const press=k=>page.keyboard.press(k),overlay=page.locator('#overlay');
    const step=n=>page.evaluate(n=>{dt=1/60;for(let i=0;i<n;i++)tick()},n);
    async function guide(name){
      await press('Escape');await press('h');
      assert.equal(await overlay.getAttribute('aria-label'),name+' controls');
      assert.ok(await overlay.evaluate(e=>e.scrollHeight===e.clientHeight&&e.contains(document.activeElement)));
      assert.doesNotMatch(await overlay.innerText(),/rally|scoreboard|revive|streaks|frag|killcam|spectate/i);
      const rows=await overlay.locator('.help').evaluateAll(rows=>Object.fromEntries(
        rows.map(row=>[row.querySelector('kbd').textContent,row.querySelector('span').textContent])));
      assert.match(rows['Hold T'],/retry|restart/i);
      await press('Enter');
      assert.ok(await page.evaluate(()=>paused&&!$('menu').inert&&document.activeElement.textContent==='Resume'));
      await press('Enter');
      return rows;
    }

    await page.click('#range');
    const steel=await guide('Steel drill');
    assert.match(steel.M,/swinging/i);
    assert.equal(steel['Right click'],'Hold to aim');
    for(const key of ['W A S D','Space','Hold Shift','Z','A / D'])assert.ok(!(key in steel));
    await press('m');
    const swing=await guide('Swing drill');
    assert.match(swing.M,/fixed/i);
    await page.mouse.click(640,360);await step(1);
    assert.equal(await page.evaluate(()=>drill.shots),1);
    assert.ok(!('M' in await guide('Swing drill')));
    await press('m');assert.ok(await page.evaluate(()=>drill.moving));
    await page.keyboard.down('t');await step(44);await page.keyboard.up('t');
    assert.ok(await page.evaluate(()=>drill.moving&&!drill.shots));
    assert.ok((await guide('Swing drill')).M);
    await press('Escape');await page.click('#leave');

    await page.setViewportSize({width:640,height:360});
    await page.evaluate(()=>{opt.slot=3;opt.toggleAim=1});
    await page.click('#course');
    const creek=await guide('Creek run');
    assert.ok(creek['W A S D']&&creek.Space&&creek.Z&&!creek.M&&!creek['A / D']);
    assert.equal(creek['Right click'],'Toggle aim');
    assert.match(creek['Hold Shift'],/steady scope/i);
    await page.mouse.click(320,180,{button:'right'});
    await page.keyboard.down('Shift');await step(40);await page.keyboard.up('Shift');
    assert.ok(await page.evaluate(()=>me.steady));
    // A completed course unlocks the optional second-plate exercise on the retry.
    await page.evaluate(()=>{
      for(let i=0;i<4;i++){
        me.p.copy(drill.ring.position);scoreTrigger(150);scoreTrigger(100)
      }
    });
    await press('t');
    assert.match((await guide('Creek run'))['A / D'],/strafe on plate two/i);
    await page.keyboard.down('a');await step(9);await page.keyboard.up('a');
    assert.equal(await page.evaluate(()=>{scoreTrigger(100);scoreTrigger(100);return drill.strafes}),1);

    await press('Escape');await page.click('#leave');await press('h');
    assert.equal(await overlay.getAttribute('aria-label'),'Controls');
    assert.match(await overlay.innerText(),/rally/i);
    assert.deepEqual(errors,[]);
    console.log('Steel, Swing, Creek run and retry guides passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
