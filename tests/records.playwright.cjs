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
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(mode=0){
        Object.assign(opt,{mode,hc:false,allies:1,enemies:1});
        resetKeys();start();now=20;phase='live';paused=false;dt=1/60;
        $('menu').hidden=$('board').hidden=true;
      }
      const record=()=>document.querySelector('#board .personalBest');
      const stored=()=>JSON.parse(localStorage.getItem('dustline2'));
      setup();me.kills=12;scoreboard();
      check(!record(),'record on live board');
      quit();check(!stored().tdmBest,'unfinished match counted');
      setup();now=ends;tick();
      check(finished&&!record()&&!stored().tdmBest,'zero set a record');
      setup();score[0]=C.limit-1;damage(units[2],me,200,'Test');tick();
      check(stored().tdmBest===1&&record().classList.contains('new'),'first TDM record');
      const original=record().innerHTML;
      me.kills=7;finish();scoreboard(true);
      check(record().innerHTML===original&&stored().tdmBest===1,'repeated finish changed record');
      setup();me.kills=1;now=ends;tick();
      check(!record().classList.contains('new'),'tie reset best');
      setup();me.kills=3;score[1]=12;now=ends;tick();
      check(record().textContent.includes('Previous 1')&&stored().tdmBest===3,'timeout loss record');
      setup();me.kills=2;now=ends;tick();
      check(!record().classList.contains('new')&&stored().tdmBest===3,'lower score reset best');

      // A revive and plant in one round, then a defuse in the match-winning round.
      setup(1);score[0]=4;keys.KeyF=true;
      const ally=units[1],enemy=units[2];
      me.p.set(0,0,24);ally.p.set(1,0,24);
      damage(ally,enemy,200,'Test');interact(me);now+=C.revive;interact(me);
      emp.carrier=me;me.p.copy(sites[1]);interact(me);now+=C.plant;interact(me);
      check(emp.planted&&me.revives===1&&me.plants===1,'missing initial objectives');
      now=emp.end;roundLogic();now=ends;roundLogic();
      check(phase==='warm'&&!stored().cyberBest,'partial Cyber match counted');
      now=ends;roundLogic();
      Object.assign(emp,{planted:true,team:1,end:now+8});emp.p.copy(sites[0]);me.p.copy(emp.p);
      interact(me);now+=C.defuse;interact(me);
      damage(enemy,me,200,'Test');roundLogic();now=ends;roundLogic();
      check(finished&&me.defuses===1&&stored().cyberBest===3&&record().classList.contains('new'),'Cyber totals');

      setup(2);me.p.copy(relay.p);units[2].p.set(0,0,50);
      relay.held[0]=89.5;me.held=61.8;relay.last=now;now+=1;relayLogic();
      check(finished&&stored().relayBest===62&&record().textContent.includes('1:02'),'Relay seconds');
      setup(2);me.held=62.99;relay.last=ends-.1;relay.until=ends+1;now=ends;relayLogic();
      check(!record().classList.contains('new')&&stored().relayBest===62,'fractional Relay tie');
      start(true);me.kills=18;me.score=550;finishDrill();
      check(stored().drillBest===550&&stored().tdmBest===3&&!record(),'drill affected match records');
    });
    await page.reload();
    const records=()=>page.evaluate(()=>[opt.tdmBest,opt.cyberBest,opt.relayBest,opt.drillBest]);
    assert.deepEqual(await records(),[3,3,62,550]);
    await page.evaluate(()=>{
      Storage.prototype.setItem=()=>{throw Error('Storage denied')};
      Object.assign(opt,{mode:1,allies:9,enemies:10});
      start();$('menu').hidden=true;score=[6,4];me.revives=5;finish();
    });
    assert.match(await page.locator('.personalBest').textContent(),/New best.*Previous 3.*Session only/);
    for(const [width,height] of [[640,480],[360,400],[320,300]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>{
        const board=$('board'),list=board.querySelector('.rosters'),buttons=board.querySelector('.boardActions');
        return board.scrollWidth<=board.clientWidth&&list.clientHeight>=70&&
          buttons.getBoundingClientRect().bottom<=innerHeight&&
          (innerWidth!==640||list.scrollHeight===list.clientHeight)
      }),'record crowded out leaderboard at '+width);
    }
    await page.reload();
    assert.deepEqual(await records(),[3,3,62,550]);
    assert.deepEqual(errors,[]);
    console.log('Match records, rounds, ties, timeouts, repeated results, local storage and compact layouts passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
