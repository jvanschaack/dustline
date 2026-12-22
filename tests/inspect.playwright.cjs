const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    await page.getByLabel('Edit class').selectOption('5');
    const preview=page.locator('#preview');
    const draw=()=>page.evaluate(()=>{
      loop(last+17);
      const canvas=$('preview');
      const hash=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
      let h=0;
      for(let j=0;j<hash.length;j+=28)h=Math.imul(31,h)+hash[j]|0;
      return {h,yaw:inspection.yaw,pitch:inspection.pitch,angle:showcase.model.rotation.y}
    });
    const rest=await draw();
    await page.evaluate(()=>{window.model=showcase.model;window.saveBefore=JSON.stringify(profileData())});
    const {x,y,width,height}=await preview.boundingBox(),cx=x+width/2,cy=y+height/2;
    await page.mouse.move(cx,cy);await page.mouse.down();
    await page.mouse.move(x-20,y-20,{steps:12});await page.mouse.up();
    const turned=await draw();
    assert.notEqual(turned.h,rest.h);
    assert.ok(turned.yaw>2&&turned.pitch< -1);
    await page.mouse.move(cx,cy);
    assert.deepEqual(await draw(),turned);
    assert.ok(await page.evaluate(()=>window.model===showcase.model&&!menuDirty&&JSON.stringify(profileData())===saveBefore));
    await page.mouse.dblclick(cx,cy);
    assert.deepEqual(await draw(),rest);
    // Pointer capture can outlive the panel on compact screens.
    const resizeTo=async(width,height)=>{
      await page.setViewportSize({width,height});
      // Layout can finish before the native resize handler updates WebGL.
      await page.waitForFunction(()=>hud.width===innerWidth&&hud.height===innerHeight,null,{polling:16});
    };
    await page.mouse.down();
    await resizeTo(640,360);
    assert.equal(await preview.isVisible(),false);
    await page.mouse.move(240,140);await page.mouse.up();
    await resizeTo(1280,720);
    assert.deepEqual(await draw(),rest);
    assert.ok(await page.evaluate(()=>Number.isFinite(showcase.cam.right)));
    await preview.focus();
    await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowDown');
    const key=await draw();
    assert.ok(key.yaw<0&&key.pitch>0&&key.h!==rest.h);
    await page.getByRole('combobox',{name:"Attachment"}).selectOption("2");
    const suppressed=await draw();
    assert.ok(suppressed.h!==key.h&&suppressed.yaw===key.yaw&&suppressed.pitch===key.pitch);
    await preview.focus();await page.keyboard.press('Home');
    assert.equal((await draw()).yaw,0);
    // Spin actual meshes at both pitch limits. Check the bounds and
    // restore the viewport for the live game on every draw.
    await page.evaluate(()=>{
      const v=new T.Vector4();
      for(const w of [0,1,2,3,4]){
        opt.kits[5].w=w;menu(1);
        for(const pitch of [-1.55,1.15])for(const yaw of [0,1.3,3]){
          Object.assign(inspection,{yaw,pitch});menuDirty=true;loop(last+17);
          const {model,cam}=showcase,b=new T.Box3().setFromObject(model);
          if(b.max.x>cam.right||b.min.x<cam.left||b.min.y<cam.bottom||b.max.y>cam.top)
            throw Error('clipped preview '+[w,yaw,pitch]);
          renderer.getViewport(v);
          if(v.z!==world.width||v.w!==world.height||renderer.getContext().getError())
            throw Error('viewport not restored')
        }
      }
    });
    await page.getByRole('button',{name:'Play',exact:true}).click();
    await page.getByRole('button',{name:'Create-a-Class'}).click();
    assert.equal((await draw()).yaw,0);
    assert.deepEqual(errors,[]);
    console.log('Pointer capture, keyboard, reset, all five primaries, bounds, saves and viewport passed')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
