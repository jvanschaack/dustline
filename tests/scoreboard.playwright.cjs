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
    for (const mode of [0,1,2]) {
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
    assert.deepEqual(errors,[]);
    console.log('Three modes, 20 players, streaks, headshots, match reset and lobby passed');
  } finally {
    await browser.close();
  }
}
run().catch(error => {console.error(error);process.exitCode=1;});
