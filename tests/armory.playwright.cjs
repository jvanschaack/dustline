const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1111,height:640}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    await page.getByLabel('Active class').selectOption('5');
    const select=(field,value)=>page.getByRole('combobox',{name:field}).selectOption(String(value));
    await select('Primary',3);
    await select('Attachment',3);
    assert.equal(await page.locator('.numbers dd').nth(2).textContent(),'8 rds');
    assert.match(await page.locator('.weaponSheet p').textContent(),/Adds 3 rounds/);
    await select('Primary',4);
    assert.equal(await page.locator('.numbers dd').first().textContent(),'21 × 8');
    assert.equal(await page.locator('.numbers dt').last().textContent(),'Per shell');
    await select('Primary',0);
    await select('Attachment',2);
    await select('Perk 02',0);
    assert.deepEqual(await page.locator('.numbers dd').allTextContents(),
      ['26','750 rpm','30 rds','23.7 m','210 ms','1.44 s']);
    await page.click('#range');
    await page.evaluate(()=>{now+=.5;me.ammo[0]--;reload(me);});
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    const checked=await page.evaluate(()=>{
      const before=[gun,arms,blade,bolt,muzzle,magazine,me.reload,me.ammo[0],me.kit.a];
      const hashes=new Set();
      for(let i=0;i<5;i++)for(let a=0;a<5;a++){
        Object.assign(opt.kits[5],{w:i,a});menu(1);loop(last+17);
        const canvas=$('preview'),pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
        let hash=0;
        for(let j=0;j<pixels.length;j+=76)hash=Math.imul(31,hash)+pixels[j]|0;
        hashes.add(hash);
        const viewport=renderer.getViewport(new T.Vector4());
        if(viewport.z!==world.width||viewport.w!==world.height||renderer.getContext().getError())
          throw Error('Invalid viewport or WebGL error');
      }
      const after=[gun,arms,blade,bolt,muzzle,magazine,me.reload,me.ammo[0],me.kit.a];
      return [hashes.size,before.every((v,i)=>v===after[i]),me.weapon];
    });
    // The sniper's built-in scope replaces the reflex sight.
    assert.deepEqual(checked,[24,true,0]);
    await page.getByRole('button',{name:'Equip class'}).click();
    await page.getByRole('button',{name:'Resume'}).click();
    assert.deepEqual(await page.evaluate(()=>{
      now=me.reload;tick();loop(last);
      return [me.weapon,me.ammo[0],me.kit.a,paused];
    }),[0,30,2,false]);
    assert.deepEqual(errors,[]);
    console.log('All 25 armory combinations, loadout stats, viewport, paused gun and reload passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
