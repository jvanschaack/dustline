const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const best=()=>page.evaluate(()=>$('lobbyBest')?.textContent);
    const enter=()=>page.keyboard.press('Enter');
    assert.equal(await best(),undefined);
    assert.equal(await page.locator('#main .kicker').textContent(),'Game mode');

    // Win Salvage with a radio pickup, then use the focused Lobby button.
    await page.evaluate(()=>{
      Object.assign(opt,{mode:3,hc:false,allies:0,enemies:1});
      start();$('menu').hidden=true;score[0]=salvageSwitch;roundLogic();
      now=ends;roundLogic();score[0]=salvageLimit-1;
      dropAmmo(me,0);collectAmmo();roundLogic()
    });
    await enter();
    assert.equal(await best(),'Best 1 radio taken');
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),'Deploy');
    await page.reload();
    assert.equal(await best(),'Best 1 radio taken');

    // Import a stronger Relay record and weaker Salvage record via the real file reader.
    const data=await page.evaluate(()=>{
      const data=profileData();
      Object.assign(data.records,{tdmBest:1,cyberBest:3,relayBest:73,salvageBest:0});
      data.settings.mode=2;menu(2);openProfile();return data
    });
    await page.setInputFiles('#profileInput',{name:'score.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    await page.getByRole('button',{name:'Replace'}).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Play',exact:true}).click();
    assert.equal(await best(),'Best 1:13 held');
    await page.locator('#main .arrows button').first().focus();
    for(const expected of ['3 objectives','1 kill','1 radio taken']){
      await enter();
      assert.equal(await best(),'Best '+expected);
      const description=await page.evaluate(()=>$(document.activeElement.getAttribute('aria-describedby')).ariaLabel);
      assert.ok(description.includes(expected));
      if(expected==='3 objectives')assert.match(description,/plants, defuses and revives/);
    }
    await page.evaluate(()=>{start();menu(0)});
    assert.equal(await best(),undefined);
    assert.equal(await page.locator('#main .kicker').textContent(),'Paused');
    await page.evaluate(()=>{quit();Storage.prototype.setItem=()=>{throw Error('full')};menu(0)});
    assert.match(await page.locator('#lobbyBest').getAttribute('aria-label'),/Session only/);

    // The record must cost no space, even alongside the arrows on a short screen.
    for(const [width,height] of [[1366,768],[960,540],[640,480],[640,360],[480,320],[431,360],[320,410],[320,300]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>{
        const notice=document.querySelector('.tag.warning').getBoundingClientRect();
        if(notice.bottom>$('main').getBoundingClientRect().top||notice.left<=$('nav').getBoundingClientRect().right)
          throw Error('Session warning overlaps lobby at '+innerWidth+'x'+innerHeight);
        function layout(value){
          opt[matchBestKeys[opt.mode]]=value;menu(0);
          const main=$('main'),rect=s=>main.querySelector(s).getBoundingClientRect().toJSON();
          return JSON.stringify([main.scrollWidth,main.scrollHeight,rect('.arrows'),rect('.primary')])
        }
        for(const [mode,value] of [75,125,90,25].entries()){
          opt.mode=mode;
          const baseline=layout(0),withRecord=layout(value);
          const stat=$('lobbyBest').querySelector('span');
          const panel=$('main');
          if(innerWidth===320&&innerHeight===300&&panel.scrollHeight>panel.clientHeight)
            throw Error('Mode title or Deploy cropped on short screen, mode '+mode);
          if(baseline!==withRecord||!stat.offsetWidth||stat.scrollWidth>stat.clientWidth)
            throw Error('Record layout at '+innerWidth+'x'+innerHeight+' mode '+mode)
        }
      });
    }
    assert.deepEqual(errors,[]);
    console.log('Lobby records after a match, reload, profile import, mode switches, pause and eight layouts passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
