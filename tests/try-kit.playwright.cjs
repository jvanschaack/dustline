const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let seed=42;
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
      HTMLCanvasElement.prototype.requestPointerLock=()=>{};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const key=k=>page.keyboard.press(k);
    const button=name=>page.getByRole('button',{name,exact:true});
    const edit=page.getByLabel('Edit class');
    const field=(name,value)=>page.getByRole('combobox',{name}).selectOption(String(value));
    const checkProfile=async(best=0)=>{
      const [saved,exported]=await page.evaluate(()=>[
        JSON.parse(localStorage.getItem('dustline2')),readProfile(profileData())
      ]);
      for(const profile of [saved,exported]){
        assert.equal(profile.slot,0);
        assert.equal(profile.kits[5].w,3);
        assert.equal(profile.kits[5].a,3);
        assert.equal(profile.kits[5].s[0],3);
        assert.equal(profile.kits[0].w,0);
        assert.equal(profile.drillBest,best);
      }
    };
    const inTrial=async(moving=false)=>assert.deepEqual(await page.evaluate(()=>[
      playing,paused,drill.moving,me.weapon,me.ammo[3],opt.slot,JSON.stringify(me.kit)===JSON.stringify(opt.kits[5])
    ]),[true,false,moving,3,8,0,true]);
    const shot=()=>page.evaluate(()=>{
      dt=1/60;ads=1;
      const p=drill.plates[drill.active].p;
      me.yaw=angle(me.p,p);me.pitch=Math.atan2(p.y-eye(me).y,dist(me.p,p));fire(me);
      if(me.score!==150)throw Error('missed center');
    });
    await button('Create-a-Class').click();
    await edit.selectOption('5');
    await field('Primary',3);await field('Attachment',3);await field('Streak [3]',3);
    await checkProfile();
    for(const [width,height] of [[1280,720],[854,360],[640,360]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>{
        const main=$('main'),button=main.querySelector('.testKit'),r=button.getBoundingClientRect();
        return main.scrollWidth<=main.clientWidth&&main.scrollHeight<=main.clientHeight&&
          r.bottom<document.querySelector('footer').getBoundingClientRect().top&&
          button.scrollHeight<=button.clientHeight&&$('foot').textContent.includes('VANGUARD')
      }),`Trial control fits at ${width}x${height}`);
    }
    await button('Equip class').focus();await key('Tab');
    assert.ok(await button('Try in Steel drill').evaluate(e=>e===document.activeElement));
    await key('Enter');await inTrial();await shot();
    await key('Escape');await button('Settings').click();
    assert.equal(await page.evaluate(()=>profileAllowed()),false);
    await button('Back to class').click();
    assert.equal(await edit.inputValue(),'5');
    assert.ok(await edit.evaluate(e=>e===document.activeElement));
    await checkProfile();

    await button('Try in Steel drill').click();await shot();
    await page.keyboard.down('t');
    await page.evaluate(()=>{for(let i=0;i<50;i++)tick()});
    await page.keyboard.up('t');await inTrial();
    await shot();await page.evaluate(()=>{now=ends;tick()});
    await checkProfile(150);
    await button('Swing plates').click();await inTrial(true);
    await key('m');await shot();await page.evaluate(()=>{now=ends;tick()});
    await key('Shift+Tab');await key('Shift+Tab');await key('Enter');
    assert.ok(await edit.isVisible());
    assert.equal(await edit.inputValue(),'5');
    assert.equal(await page.getByLabel('Attachment').inputValue(),'3');
    await checkProfile(150);

    // A preset at index zero must also round-trip. Regular drills and live
    // matches retain their own quit and pause paths after leaving the bench.
    await page.setViewportSize({width:760,height:360});
    await edit.selectOption('0');
    assert.ok(await page.evaluate(()=>$('main').scrollHeight<=$('main').clientHeight));
    await button('Try in Steel drill').click();
    assert.equal(await page.evaluate(()=>me.weapon),0);
    await key('Escape');await button('Back to class').click();
    await edit.selectOption('5');await button('Equip class').click();
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[opt.slot,opt.drillBest,opt.kits[5].w]),[5,150,3]);
    await page.click('#range');await key('Escape');
    await button('Create-a-Class').click();
    assert.equal(await button('Try in Steel drill').count(),0);
    await button('Leave drill').click();
    await button('Deploy').click();await button('Start match').click();await key('Escape');
    await button('Create-a-Class').click();
    assert.equal(await button('Try in Steel drill').count(),0);
    assert.ok(await page.evaluate(()=>{const player=me;testClass();return playing&&paused&&!drill&&me===player}));
    assert.deepEqual(errors,[]);
    console.log('Class trials, stored edits, equipped class, profile, keyboard, retries and match guards passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
