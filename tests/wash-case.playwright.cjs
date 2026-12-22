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
    await page.evaluate(()=>{Object.assign(opt,{mode:1,hc:true,volume:0,cyberBest:6});menu()});
    const choice=page.getByRole('button',{name:/EMP location/});
    assert.match(await choice.innerText(),/bridge/i);
    await choice.focus();
    await page.keyboard.press('Enter');
    assert.ok(await choice.evaluate(b=>b===document.activeElement));
    assert.match(await choice.innerText(),/dry wash/i);
    for(const [width,height] of [[320,300],[360,640],[640,360],[640,480],[854,480],[1024,640],[1280,720]]){
      await page.setViewportSize({width,height});
      for(const wash of [false,true]){
        await choice.click();
        assert.ok(await page.evaluate(wash=>{
          const m=$('main');
          return washCase===wash&&m.scrollWidth<=m.clientWidth&&m.scrollHeight<=m.clientHeight
        },wash),'lobby '+width+'x'+height);
        await page.evaluate(()=>deploy());
        const overlay=page.locator('#overlay');
        assert.match(await overlay.locator('canvas').getAttribute('aria-label'),wash?/dry wash/i:/middle/);
        assert.match(await overlay.locator('p').innerText(),wash?/dry wash/i:/center bridge/i);
        assert.ok(await overlay.evaluate(m=>m.scrollWidth<=m.clientWidth&&m.scrollHeight<=m.clientHeight&&
          m.querySelector('.primary').getBoundingClientRect().bottom<=innerHeight),'briefing '+width+'x'+height);
        await page.keyboard.press('Escape')
      }
    }
    await page.evaluate(()=>{start();menu()});
    assert.equal(await choice.count(),0);
    await page.evaluate(()=>{
      const check=(ok,msg)=>{if(!ok)throw Error(msg)};
      const wash=V(-22,-2.4,0),print=ctx.fillText;
      let tags=[];
      ctx.fillText=function(s,...args){if(s==='EMP')tags.push(args);return print.call(this,s,...args)};
      Object.assign(opt,{allies:9,enemies:10});
      for(let end of [-1,1]){
        start(false,end);
        for(let i=0;i<4;i++){
          check(round===i+1&&side(0)===(i<2?end:-end),'starting ends');
          check(emp.p.equals(wash)&&emp.o.visible&&Math.abs(emp.o.position.y+2.382)<.001,'case floor');
          check(!emp.carrier&&!emp.planted&&emp.o.parent===dynamic,'stale carrier');
          for(let a of units)check(route(a.p,emp.p).length,'no route from '+a.id);
          for(let p of sites)check(route(emp.p,p).length,'no route to '+p.z);
          tags=[];
          fieldMap(360,640);check(tags.length===1&&tags[0][0]<0,'missing or misplaced setup label');
          phase='live';ends=now+180;
          fieldMap(360,640);check(tags.length===1,'setup label leaked into live play');
          me.p.copy(wash);keys.KeyF=true;
          interact(me);now+=.19;interact(me);updateCase();
          check(emp.carrier===me&&!emp.o.visible,'pickup');
          if(i%2){
            me.p.copy(sites[1]);interact(me);now+=C.plant+.01;interact(me);
            check(emp.planted&&emp.p.equals(sites[1]),'plant moved the spawn')
          }else{
            me.p.x=-24;me.safe=0;damage(me,units.at(-1),250,0);updateCase();
            check(!emp.carrier&&emp.p.x===-24&&emp.p.y===wash.y,'drop')
          }
          result(0,'Test');now=ends+.01;roundLogic()
        }
      }
      check(wash.equals(caseStart()),'shared spawn changed');
      Object.assign(opt,{mode:2});start();
      check(relay.index===0&&relay.p.equals(V()),'leaked into Relay');
      Object.assign(opt,{mode:1});washCase=false;start();
      check(emp.p.equals(V()),'bridge start');
      tags=[];fieldMap(320,300);
      check(tags.length===1&&tags[0][0]===0,'misplaced bridge label')
    });
    assert.deepEqual(errors,[]);
    console.log('Cyber case selector, seven layouts, 20 soldiers, pickups, site routes, drops, plants and side swaps passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
