const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1080,height:608}}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await p.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const press=k=>p.keyboard.press(k),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k);
    const step=n=>p.evaluate(n=>{dt=1/60;for(let j=0;j<n;j++)tick()},n);
    const aimAt=async(x,z)=>{
      const [u,v]=await p.evaluate(([x,z])=>{
        const map=fieldLayout(innerWidth,innerHeight);
        return [map.x+map.s*x/120,map.y+map.s*z/120];
      },[x,z]);
      await p.mouse.move(u,v);
    };
    await p.evaluate(()=>{
      world.requestPointerLock=()=>{};
      Object.assign(opt,{mode:1,hc:true,slot:0});
      window.before=JSON.stringify(opt);
    });
    for(let i=0;i<4;i++)await press('Tab');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'explore');
    await press('Enter');await step(18);
    assert.ok(await p.evaluate(()=>drill.explore&&!emp&&!relay&&units.length===1&&clear(me.p.x,0,me.p.z,me.h)));
    await p.mouse.click(540,304);await step(2);
    assert.ok(await p.evaluate(()=>me.ammo[me.weapon]<mag(me,me.weapon)&&!drill.shots&&!me.score));
    await down('g');await step(32);await press('m');
    assert.ok(await p.evaluate(()=>throwing.i===0&&arc[0].visible&&!fieldMapOpen()));
    await up('g');await step(4);
    await press('q');await step(1);
    assert.ok(await p.evaluate(()=>!throwing&&grenades.length===1&&!me.lethal&&me.tactical===1));
    await down('m');await aimAt(-20,11);await press('t');
    assert.ok(await p.evaluate(()=>fieldMapOpen()&&!fieldMark().point&&drill.pin.length()===0));
    await up('m');await step(200);
    const best=await p.evaluate(()=>{
      loop(last);
      const shot=drill.toss;
      return [shot.burst.distanceTo(drill.pin),drill.closest,shot.path.length,me.lethal];
    });
    assert.equal(best[0],best[1]);assert.ok(best[0]<2&&best[2]>20);assert.equal(best[3],1);
    // Cooking in place cannot kill the player, add a score or erase the closer throw.
    await down('g');await step(210);await up('g');
    assert.equal(await p.evaluate(()=>drill.closest),best[0]);
    assert.ok(await p.evaluate(()=>!me.dead&&!me.deaths&&!throwing&&me.lethal===1&&drill.toss.gap>20));
    await down('m');await aimAt(0,0);await press('t');
    assert.equal(await p.evaluate(()=>drill.closest),best[0]);
    await p.mouse.wheel(0,120);
    await p.waitForFunction(()=>fieldMark().point?.y<0,null,{polling:20,timeout:4000});
    await press('t');
    assert.ok(await p.evaluate(()=>drill.pin.y===bank(0)&&!drill.closest&&!drill.toss&&!rally));
    await aimAt(59,58);await press('t');
    assert.equal(await p.evaluate(()=>drill.pin.y),-2.4);
    await aimAt(0,-38);await press('t');
    assert.equal(await p.evaluate(()=>drill.pin.z),-38);
    await up('m');await down('w');await step(22);await up('w');
    assert.ok(await p.evaluate(()=>me.p.z<22));
    await press('Escape');await press('h');
    assert.match(await p.locator('#overlay').innerText(),/target/i);
    await press('Escape');await press('Enter');
    assert.ok(await p.evaluate(()=>!paused&&drill.explore));
    // Exercise all four grenade types without changing the saved kit.
    for(const i of [0,1,2,3,3]){
      await p.evaluate(i=>{if(i<2)me.kit.l=i;else me.kit.t=i-2},i);
      await press(i<2?'g':'q');await step(1);
      assert.equal(await p.evaluate(()=>grenades[0].i),i);
      await step(205);
      assert.ok(await p.evaluate(()=>!grenades.length&&me.lethal===1&&me.tactical===1&&Number.isFinite(drill.toss.gap)));
    }
    await p.evaluate(()=>{now=ends+1;tick()});
    assert.ok(await p.evaluate(()=>!paused&&!finished&&!drill.shots&&!drill.retryAt&&JSON.stringify(opt)===before));
    await p.evaluate(()=>{me.pitch=-1.45;me.kit.l=0});await press('g');await step(38);await down('m');
    assert.ok(await p.evaluate(()=>grenadeThreat()&&drawOpenMap()));
    await up('m');
    // Applying a kit must keep the old grenade in flight, without adding one to the new stock.
    const equip=async slot=>{
      await press('Escape');await p.click('#nav button:nth-child(2)');
      assert.match(await p.locator('#main .kicker').innerText(),/applies on resume/i);
      await p.locator('#main select').first().selectOption(String(slot));
      await p.click('#main .primary');await press('Enter');await step(2);
    };
    await equip(1);
    assert.ok(await p.evaluate(()=>!paused&&grenades.length===1&&me.kit.w===1&&me.kit.t===1));
    await step(200);
    assert.ok(await p.evaluate(()=>me.lethal===1+(me.kit.p===2)));
    await down('q');await step(5);await equip(0);await up('q');
    assert.ok(await p.evaluate(()=>!throwing&&!grenades.length&&me.tactical===1&&me.weapon===0&&me.kit.t===0));
    for(const [width,height] of [[320,300],[390,844],[640,360],[960,540]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(w=>hud.width===w,width,{polling:20});
      await p.evaluate(()=>loop(last));await down('m');
      assert.ok(await p.evaluate(()=>drawOpenMap()));await up('m');
    }
    await press('Escape');await p.click('#leave');
    assert.ok(await p.evaluate(()=>!drill&&!playing&&first&&JSON.stringify(opt)===before));
    await p.click('#nav button:nth-child(2)');
    await p.locator('#main select').first().selectOption('1');
    await p.click('#explore');await step(2);
    assert.ok(await p.evaluate(()=>drill.testSlot===1&&me.weapon===1&&!opt.slot));
    await press('Escape');await p.click('#leave');
    assert.ok(await p.evaluate(()=>page===1&&editorSlot===1&&!opt.slot));
    await p.click('#nav button:first-child');await p.click('#main .primary');
    assert.ok(await p.evaluate(()=>!$('overlay').hidden&&!playing));
    await press('Enter');await step(5);
    assert.ok(await p.evaluate(()=>emp&&units.length>1&&phase==='warm'&&!grenades.length&&!smoke.length));
    await p.evaluate(()=>{phase='live';now=42;me.safe=0;damage(me,me,200,'Frag')});
    assert.ok(await p.evaluate(()=>me.dead&&me.down));
    assert.deepEqual(errors,[]);
    console.log('Free roam, live throws, guided targets, movement, keyboard, records and Cyber reset passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
