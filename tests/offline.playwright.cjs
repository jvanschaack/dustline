const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {tmpdir}=require('node:os');
const {mkdtempSync,copyFileSync,unlinkSync,rmdirSync}=require('node:fs');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  const dir=mkdtempSync(join(tmpdir(),'Dustline offline ')),file=join(dir,'Dustline.html');
  try{
    copyFileSync(join(__dirname,'..','Dustline.html'),file);
    const page=await browser.newPage({viewport:{width:854,height:480}}),errors=[],requests=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(r.url()!==pathToFileURL(file).href)requests.push(r.url())});
    await page.context().setOffline(true);
    await page.addInitScript(()=>window.requestAnimationFrame=()=>0);
    await page.goto(pathToFileURL(file).href);
    assert.deepEqual(await page.evaluate(()=>[navigator.onLine,THREE.REVISION,!!renderer.getContext()]),[false,'160',true]);
    await page.getByText('Settings',{exact:true}).click();
    await page.getByRole('button',{name:'Dark flashbangs'}).click();
    await page.reload();
    assert.equal(await page.evaluate(()=>opt.darkFlash),1);
    await page.click('#range');
    await page.mouse.click(400,220);
    const state=await page.evaluate(()=>{
      dt=1/60;tick();loop(last);
      return [drill.shots,drill.plates.length,renderer.info.render.calls>0]
    });
    assert.deepEqual(state,[1,7,true]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log('Isolated offline HTML, zero subrequests, saved settings, drill deployment and shot passed')
  }finally{
    await browser.close();
    unlinkSync(file);rmdirSync(dir)
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
