const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const setup=await page.evaluate(()=>{
      Object.assign(opt,{mode:2,allies:5,enemies:6,volume:0});
      start();paused=false;$('menu').hidden=true;
      window.advance=(seconds,...ids)=>{
        for(let a of units)a.p.set(50,0,52);
        for(let id of ids)units[id].p.copy(relay.p);
        now+=seconds;roundLogic()
      };
      advance(2,0,6);advance(12.5,1);advance(25.5,6);
      advance(9);advance(5,0,1);advance(4,0,6);advance(22,6);
      scoreboard();
      const live=!!$('zoneReview');
      // End the next zone empty and split a tick with a bot already on the next point.
      for(let a of units)a.p.set(50,0,52);
      units[1].p.copy(relay.next);now=relay.until+.25;roundLogic();
      advance(39.75,0);advance(40,0);
      return {live,score,player:me.held,stored:localStorage.getItem('dustline2')}
    });
    assert.equal(setup.live,false);
    assert.deepEqual(setup.score,[90,47]);
    assert.ok(Math.abs(setup.player-77.25)<1e-6);
    const board=page.locator('#board'),report=page.locator('#zoneReview'),button=board.locator('.zoneToggle');
    const focus=()=>page.evaluate(()=>document.activeElement.textContent);
    assert.equal(await report.isVisible(),false);
    assert.equal(await focus(),'Lobby');
    for(let name of ['Rematch','Start north','Zone report']){
      await page.keyboard.press('Tab');
      assert.equal(await focus(),name)
    }
    await page.keyboard.press('Enter');
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    assert.equal(await board.locator('.rosters').isVisible(),false);
    const rows=await report.locator('tbody tr').evaluateAll(rows=>rows.map(r=>[...r.cells].map(c=>c.textContent)));
    assert.deepEqual(rows,[
      ['01Bridge','12.5s','25.5s','0.0s','Blue','0:00'],
      ['02Mill Yard','5.0s','22.0s','5.0s','Blue','0:14'],
      ['03Windmill','0.0s','0.0s','0.0s','—','—'],
      ['04Silos','40.0s','0.0s','39.8s','Blue','—'],
      ['05Station · 32.5s','32.5s','0.0s','32.5s','Blue','—']
    ]);
    await page.keyboard.press('Space');
    assert.equal(await button.getAttribute('aria-expanded'),'false');
    assert.equal(await board.locator('.rosters').isVisible(),true);
    assert.equal(await page.evaluate(()=>localStorage.getItem('dustline2')),setup.stored);
    await page.keyboard.press('Shift+Tab');await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    assert.deepEqual(await page.evaluate(()=>[finished,score,relay.log.length]),[false,[0,0],0]);
    // A clock finish can include a repeat and a scoreless final rotation.
    await page.evaluate(()=>{
      ends=now+relayCycle*9+3;
      advance(4,6);advance(36);
      now=ends;roundLogic()
    });
    await button.click();
    assert.equal(await report.locator('tbody tr').count(),10);
    assert.equal(await report.locator('tbody tr').nth(0).locator('td').nth(3).textContent(),'Red');
    const names=await report.locator('tbody th').allTextContents();
    assert.equal(names[0],'01Bridge');
    const repeated=names.findIndex((s,i)=>i&&s.includes('Bridge'));
    assert.equal(repeated,await page.evaluate(()=>relaySites.length));
    assert.match(names.at(-1),/^10.* · 3\.0s$/);
    for(const [width,height] of [[1280,720],[640,360],[320,300]]){
      await page.setViewportSize({width,height});
      for(const open of [false,true]){
        await button.click();
        assert.equal(await report.isVisible(),open);
        assert.ok(await page.evaluate(()=>{
          const board=$('board'),area=$('zoneReview'),actions=board.querySelector('.matchActions');
          return board.clientWidth>=board.scrollWidth&&actions.getBoundingClientRect().bottom<=innerHeight&&
            area.clientWidth>=area.scrollWidth&&[...actions.children].every(b=>b.scrollWidth<=b.clientWidth)
        }),width+' layout')
      }
    }
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'zoneReview');
    await page.keyboard.press('End');
    await page.waitForFunction(()=>{let e=$('zoneReview');return e.scrollTop+e.clientHeight>=e.scrollHeight-1},null,{polling:40});
    await page.keyboard.press('Shift+Tab');
    assert.equal(await focus(),'Roster');
    await page.keyboard.press('Enter');
    await page.getByRole('button',{name:'Lobby'}).click();
    await page.evaluate(()=>{opt.mode=0;start();$('menu').hidden=true;finish()});
    assert.equal(await button.count(),0);
    assert.equal(await report.count(),0);
    assert.deepEqual(errors,[]);
    console.log('Relay report timing, scores, repeats, keyboard, compact layouts and reset passed')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
