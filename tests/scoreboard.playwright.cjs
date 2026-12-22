const {chromium} = require('playwright-core');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const assert = require('node:assert/strict');

async function run() {
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:640,height:480}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    for (const mode of [0,1,2,3]) {
      await page.evaluate(mode => {
        Object.assign(opt,{mode,allies:9,enemies:10});
        start(); paused=false; $('menu').hidden=true;
        phase='live'; now=5;
        damage(units[10],me,150,'Rift 30',true);
        damage(units[11],me,150,'Rift 30');
        damage(me,units[12],150,'Bracken');
        spawn(me);
        scoreboard();
      },mode);
      const board=page.locator('#board');
      assert.equal(await board.locator('tbody tr').count(),20);
      assert.equal(await board.locator('.self').count(),1);
      assert.equal(await board.locator('th').filter({hasText:'Plant'}).count(),mode===1?2:0);
      assert.equal(await board.locator('th').filter({hasText:'Saved'}).count(),mode===3?2:0);
      assert.equal(await board.locator('th').filter({hasText:'Zone time'}).count(),mode===2?2:0);
      assert.equal(await board.locator('button').count(),0);
      await page.setViewportSize({width:600,height:400});
      await page.keyboard.down('Tab');
      const scroll = await page.evaluate(() => {
        const before=me.weapon;
        window.dispatchEvent(new WheelEvent('wheel',{deltaY:100,cancelable:true}));
        now+=.3;
        scoreboard();
        return [me.weapon===before,document.querySelector('.rosters').scrollTop];
      });
      assert.deepEqual(scroll,[true,100]);
      await page.keyboard.up('Tab');
      await page.setViewportSize({width:640,height:480});
      await page.evaluate(() => {lastShift=now;finish();});
      assert.deepEqual(await board.locator('.report b').allTextContents(),
        ['250',mode===2?'0:00':'2','1','YOU · 250']);
      assert.ok(await board.locator('.rosters').evaluate(el =>
        el.scrollHeight<=el.clientHeight && el.scrollWidth<=el.clientWidth));
      await page.getByRole('button',{name:'Rematch'}).click();
      assert.deepEqual(await page.evaluate(() => [
        playing,paused,finished,round,score,units.length,phase,me.best,me.headshots,
        me.score,me.kills,me.deaths,me.awards.length,me.dead,lastShift
      ]), [true,false,false,1,[0,0],20,mode===1?'warm':'live',0,0,0,0,0,0,0,-9]);
      await page.evaluate(() => finish());
      await page.getByRole('button',{name:'Lobby'}).click();
      assert.ok(await page.locator('#menu').isVisible());
    }
    // Exercise actual shots, holds and rotations. The live board and the
    // drill have separate reports. Only a completed match gets this strip.
    await page.setViewportSize({width:640,height:360});
    await page.evaluate(()=>{
      window.setupMatch=(mode,slot=0)=>{
        Object.assign(opt,{mode,slot,hc:false,allies:5,enemies:6});
        resetKeys();start();paused=false;phase='live';now=20;dt=1/60;ends=now+120;$('menu').hidden=true;
        me.p.set(0,0,55);me.yaw=0;me.pitch=-.35;
        for(const b of units.slice(1)){b.p.set(20+b.id,0,55);b.safe=0}
        return units[6]
      };
      window.note=()=>$('board').querySelector('.rosters .practiceTip')?.textContent;
      const enemy=setupMatch(0,4);
      enemy.p.set(0,0,54);fire(me);fire(me); // Many pellets and one blocked trigger.
      now+=1.2;me.yaw=1.6;fire(me);
      spawn(me);scoreboard();
    });
    assert.equal(await page.evaluate(()=>note()),undefined);
    const report=await page.evaluate(()=>{
      now=ends;roundLogic();
      const board=$('board'),list=board.querySelector('.rosters');
      return [note(),list.scrollWidth<=list.clientWidth,list.scrollHeight<=list.clientHeight,
        board.querySelector('.boardActions').getBoundingClientRect().bottom<=innerHeight,document.activeElement.textContent];
    });
    assert.match(report[0],/1 \/ 2 enemy hits.*50%.*1 hip-fire shot missed/);
    assert.deepEqual(report.slice(1),[true,true,true,'Lobby']);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Rematch');
    await page.keyboard.press('Enter');
    assert.deepEqual(await page.evaluate(()=>[finished,me.review.shots,me.review.hits]),[false,0,0]);
    const results=await page.evaluate(()=>{
      let enemy=setupMatch(0),ally=units[1];
      enemy.p.set(0,0,54);enemy.safe=now+1;fire(me);
      enemy.p.x=5;ally.p.set(0,0,54);now+=1;fire(me);
      ally.p.x=10;enemy.p.x=0;now+=1;ads=1;fire(me);
      now=ends;roundLogic();const hostile=note();
      enemy=setupMatch(1);ally=units[1];ally.p.set(1,0,55);
      damage(ally,enemy,200,'Test');keys.KeyF=true;interact(me);now+=1;interact(me);
      keys.KeyF=false;interact(me);keys.KeyF=true;interact(me);now+=C.revive;interact(me);
      newRound();phase='live';emp.carrier=me;me.p.copy(sites[1]);interact(me);now+=C.plant;interact(me);
      score[0]=C.wins-1;now=emp.end;roundLogic();now=ends;roundLogic();
      const cyber=note(),objectives=[me.revives,me.plants];
      enemy=setupMatch(2);me.p.copy(relay.p);enemy.p.set(0,0,4);
      relay.last=now;relay.until=now+2;now+=3;relayLogic();
      me.p.copy(relay.p);now++;relayLogic();now++;relayLogic();
      const held=me.held,reached=[me.review.reached,me.review.zones];
      ends=now;finish();const contested=note();
      setupMatch(2);me.p.copy(relay.p);relay.last=now;relay.until=now+1;now+=2;relayLogic();
      ends=now;finish();const zones=note();
      const saved=JSON.parse(localStorage.getItem('dustline2'));
      start(true);
      return {hostile,cyber,objectives,contested,held,reached,zones,isolated:!saved.review&&!me.review}
    });
    assert.match(results.hostile,/1 \/ 3 enemy hits.*33%/);
    assert.doesNotMatch(results.hostile,/hip-fire/);
    assert.deepEqual(results.objectives,[1,1]);
    assert.match(results.cyber,/1 \/ 2 revives completed.*hold F/);
    assert.match(results.contested,/0:02 contested/);
    assert.equal(results.held,2);
    assert.deepEqual(results.reached,[2,2]);
    assert.match(results.zones,/1 \/ 2 zones reached/);
    assert.ok(results.isolated);
    assert.deepEqual(errors,[]);
    console.log('Four modes, 20 players, shots, holds, contested time, rematch, keyboard and lobby passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
