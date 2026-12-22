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
    await page.evaluate(()=>{Object.assign(opt,{mode:2,hc:false,volume:0,relayBest:61});menu()});
    const route=page.getByRole('button',{name:/Relay route/});
    assert.match(await route.innerText(),/Classic/i);
    await route.focus();
    await page.keyboard.press('Enter');
    assert.match(await route.innerText(),/Creek/i);
    assert.ok(await route.evaluate(b=>document.activeElement===b));
    for(const [width,height] of [[320,300],[360,640],[640,360],[640,480],[854,480],[1024,640],[1280,720]]){
      await page.setViewportSize({width,height});
      for(let i=0;i<2;i++){
        await route.click();
        assert.ok(await page.evaluate(()=>{
          const m=$('main');
          return m.scrollWidth<=m.clientWidth&&m.scrollHeight<=m.clientHeight
        }),width+'x'+height+' lobby');
      }
      await page.evaluate(()=>deploy());
      const veil=page.locator('#overlay');
      assert.match(await veil.locator('canvas').getAttribute('aria-label'),/dry wash/);
      assert.match(await veil.locator('p').innerText(),/ground floor/i);
      assert.ok(await veil.evaluate(v=>v.querySelector('.primary').getBoundingClientRect().bottom<=innerHeight),width+'x'+height+' briefing');
      await page.keyboard.press('Escape')
    }
    await page.evaluate(()=>{start();menu()});
    assert.equal(await route.count(),0);
    const result=await page.evaluate(()=>{
      const check=(ok,reason)=>{if(!ok)throw Error(reason)};
      const advance=t=>{now+=t;roundLogic()};
      Object.assign(opt,{allies:9,enemies:10});
      start();paused=false;$('menu').hidden=true;
      const meshes=new Set(),sites=[];
      for(let i=0;i<8;i++){
        const r=relay;
        sites.push(r.name);meshes.add(r.ring);
        check(r.ring.parent===dynamic&&r.ring.position.equals(r.p),'ring altitude');
        check(r.spots.length===19&&new Set(r.spots.map(p=>p.x+','+p.z)).size===19,'unique posts');
        check(r.spots.every(p=>inZone({p})&&clear(p.x,p.y,p.z,1.8)&&floorAt(p.x,p.z,p.y)===p.y),'walkable posts');
        check(!inZone({p:r.p.clone().add(V(0,3.3,0))}),'second floor scores');
        if(r.name==='Dry Wash')check(r.p.y===-2.4&&!inZone({p:V(-22,0,0)}),'creek floor');
        if(!r.index)check(!inZone({p:V(0,-.1,0)})&&!inZone({p:V(4,0,0)}),'bridge');
        for(const a of units)a.p.set(32,0,51);
        me.p.copy(r.p);
        const next=r.next.clone(),before=r.held[0];
        advance(1);check(Math.abs(r.held[0]-before-1)<1e-6,'failed to hold');
        units.at(-1).p.copy(r.p);
        advance(29.04);
        check(r.warned&&r.owner===2&&r.scouts.length===2,'contested warning');
        check(r.scouts.every(a=>orders(a)===r.next),'scout height');
        for(const a of units)a.p.set(32,0,51);
        advance(r.until-now+.001);
        check(r.p.equals(next)&&!r.scouts.length,'next site');
      }
      check(meshes.size===2,'ring reuse');
      relay.held[0]=89.5;me.p.copy(relay.p);advance(1);
      check(finished&&score[0]===90&&opt.relayBest===61,'score or saved record');
      rematch(true);
      check(openingSide===-1&&relay.next.x===-19&&relay.name==='Bridge','rematch route');
      quit();
      return sites
    });
    assert.deepEqual(result,Array(2).fill(['Bridge','Mill Floor','Dry Wash','Farm Floor']).flat());
    await route.click();
    assert.deepEqual(await page.evaluate(()=>{start();return [relay.next.x,relaySites.length]}),[-34,5]);
    await page.reload();
    assert.match(await route.innerText(),/Classic/i);
    assert.deepEqual(errors,[]);
    console.log('Relay routes, keyboard, briefing, seven sizes, deck, floors, wash, 19 posts, scouts, score and side switch passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
