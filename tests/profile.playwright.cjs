// Run against the standalone HTML with two isolated, offline browser contexts.
const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const url=pathToFileURL(join(__dirname,'..','Dustline.html')).href,errors=[],requests=[];
    async function fresh(){
      const page=await browser.newPage({offline:true,viewport:{width:640,height:360}});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(r.url()!==url&&!r.url().startsWith('blob:'))requests.push(r.url())});
      await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
      await page.goto(url);
      await page.getByRole('button',{name:'Settings',exact:true}).click();
      await page.getByRole('button',{name:'Offline profile'}).click();
      return page
    }
    const source=await fresh();
    const original=await source.evaluate(()=>{
      Object.assign(opt,{mode:2,diff:2,weather:1,hc:1,allies:0,enemies:10,slot:9,sens:1.35,scale:75,volume:0,
        fov:94,toggleAim:1,shadows:0,darkFlash:1,reduceMotion:1,drillBest:500,swingBest:200,relayBest:90,cyberBest:7,tdmBest:21});
      opt.kits[9]={w:1,a:4,l:1,t:1,p:2,q:0,r:1,s:[3,0,2]};
      opt.kits[0].s=[3,2,1];
      const expected=structuredClone(opt);
      // Exclude unrelated state and ignore tampering with locked preset fields.
      opt.kits[0].w=4;opt.extra=opt.kits[6].extra='private';
      localStorage.setItem('dustline2.recovery','private');localStorage.setItem('other','private');
      return expected
    });
    const event=source.waitForEvent('download');
    await source.getByRole('button',{name:'Export file'}).click();
    const download=await event,buffer=readFileSync(await download.path());
    assert.equal(download.suggestedFilename(),'Dustline-profile.json');
    assert.ok(!buffer.includes('private')&&buffer.length<16384);
    const data=JSON.parse(buffer);
    assert.equal(data.kits.length,5);
    await source.close();

    const page=await fresh(),key=k=>page.keyboard.press(k),status=()=>page.textContent('#profileStatus');
    const openerFocused=()=>page.waitForFunction(()=>document.activeElement.classList.contains('profileLink'),null,{polling:25});
    const state=()=>page.evaluate(()=>({opt,storage:{...localStorage},writes:window.writes}));
    const choose=async()=>{
      const picker=page.waitForEvent('filechooser');
      await page.getByRole('button',{name:'Import file'}).click();
      await (await picker).setFiles({name:'profile.json',mimeType:'application/json',buffer});
      await page.getByRole('button',{name:'Replace'}).waitFor();
    };
    await page.evaluate(()=>{
      Object.assign(opt,{drillBest:800,swingBest:0,relayBest:15,cyberBest:7,tdmBest:30});
      save();localStorage.setItem('dustline2.recovery','preserve');
      const write=Storage.prototype.setItem;
      window.writes=0;Storage.prototype.setItem=function(...args){writes++;return write.apply(this,args)}
    });
    const initial=await state();
    assert.equal(initial.opt.slot,0);
    await choose();
    assert.deepEqual(await state(),initial);
    assert.match(await status(),/Custom 05.*Flicker.*2 new bests/);
    await key('h');
    assert.ok(await page.locator('#overlay').isHidden());
    for(const [width,height] of [[1280,720],[640,360],[360,320]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.evaluate(()=>profileDialog.scrollHeight<=profileDialog.clientHeight&&
        profileDialog.scrollWidth<=profileDialog.clientWidth&&document.activeElement.id==='profileLeft'));
    }
    await key('Enter'); // Cancel is the safe default.
    await page.setViewportSize({width:640,height:360});
    await choose();await key('Escape');
    await openerFocused();
    await key('Enter');
    assert.deepEqual(await state(),initial);

    // All malformed input must be rejected in full, including unknown and missing fields.
    await page.evaluate(async bytes=>{
      const raw=JSON.parse(bytes);
      async function invalid(source,name='test.json',type='application/json'){
        const dt=new DataTransfer();dt.items.add(new File([source],name,{type}));
        profileInput.files=dt.files;await profileInput.onchange();
        if(!$('profileStatus').textContent.includes('Nothing changed')||$('profileRight').textContent==='Replace')
          throw Error('Accepted invalid profile '+source.slice(0,100));
      }
      for(const change of [
        d=>d.version=2,d=>d.format='unknown',d=>delete d.settings.volume,d=>d.settings.fov=120,
        d=>d.settings.hc='false',d=>d.settings.slot=2.1,d=>d.settings.enemies=0,d=>d.settings.scale=1,
        d=>d.settings.scale=73,d=>d.settings.sens=.999,d=>d.records.tdmBest=85,d=>d.records.swingBest=80000,
        d=>d.records.tdmBest=-1,d=>d.records.relayBest=91,d=>d.records.drillBest=1e21,d=>d.records.cyberBest='7',
        d=>d.presetStreaks[0]={w:4},d=>d.presetStreaks[1]=[0,0,1],d=>d.kits.pop(),d=>d.kits[0]=null,
        d=>d.kits[0].w=5,d=>d.kits[4].s=[0,1,4],d=>d.kits[2].r=2,d=>d.kits[2].extra=1,
        d=>d.settings.sens='<img id="injected" src="bad">',d=>d.kits[0].s=[3,3,2],d=>delete d.kits[2].q
      ]){
        const d=structuredClone(raw);change(d);await invalid(JSON.stringify(d))
      }
      for(const bad of ['','{','null','[]',bytes+' '.repeat(16384),'{"__proto__":{},'+bytes.slice(1)])await invalid(bad);
      await invalid(bytes,'file.txt');await invalid(bytes,'file.json','text/html');
      if($('injected'))throw Error('Interpreted profile data as markup');
      // A late read must not replace the next dialog's controls.
      const dt=new DataTransfer();dt.items.add(new File([bytes],'test.json'));
      profileInput.files=dt.files;
      let release;
      profileInput.files[0].text=()=>new Promise(resolve=>{release=resolve});
      const pending=profileInput.onchange();
      profileDialog.close();openProfile();release(bytes);await pending;
      if($('profileRight').textContent!=='Import file')throw Error('Stale file after dialog reopened');
    },buffer.toString());
    assert.deepEqual(await state(),initial);

    await choose();await key('Tab');await key('Enter');
    assert.match(await status(),/Profile imported/);
    const expected={...original,tdmBest:30,drillBest:800};
    const imported=await state();
    assert.deepEqual(imported.opt,expected);
    assert.deepEqual(JSON.parse(imported.storage.dustline2),expected);
    assert.equal(imported.storage['dustline2.recovery'],'preserve');
    assert.equal(imported.writes,1);
    assert.deepEqual(await page.evaluate(()=>[world.width,renderer.shadowMap.enabled]),[480,false]);
    await key('Escape');
    await openerFocused();
    await page.reload();
    assert.deepEqual((await state()).opt,expected);
    await page.evaluate(()=>{
      for(const practice of [false,true]){
        start(practice);menu(2);openProfile();
        if(document.querySelector('.profileLink')||profileDialog.open)throw Error('Available mid-match');
        quit()
      }
      menu(2);openProfile();Storage.prototype.setItem=()=>{throw Error('Quota exceeded')};
    });
    await choose();await page.getByRole('button',{name:'Replace'}).click();
    assert.match(await status(),/session only/);
    assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
    console.log('Offline profile transfer, validation, cancellation, records, keyboard, storage and match guards passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
