const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.context().setOffline(true);
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:'Previous conditions, current Day'}).click();
    await page.reload();
    assert.equal(await page.getByRole('button',{name:'Next conditions, current Creek fog'}).count(),1);
    const stats=await page.evaluate(()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      check(opt.weather===5&&Number.isFinite(windStrength.value),'condition restore');
      check(!localStorage.getItem('dustline2.recovery'),'save repair');
      for(let captions of [0,1]){
        opt.captions=captions;
        const file=profileData(),next=readProfile(file);
        check(file.version===6&&next.weather===5&&next.captions===captions,'profile');
        file.version=5;
        check(!readProfile(file),'downgraded file');
        file.version=6;file.settings.weather=6;
        check(!readProfile(file),'bad weather');
      }

      // Compare the analytical depth against numerical integration in both directions.
      let worst=0;
      for(let a of [-2,-.77,0,.64999,.65,.65001,1.6,5,28])for(let b of [-1.84,-.9,.65,1.6,4.1,20]){
        let height=0;
        for(let j=0;j<1024;j++)height+=Math.max(0,mistTop-mix(a,b,(j+.5)/1024));
        const density=mistDensity(a,b);
        check(density===mistDensity(b,a),'asymmetric haze');
        worst=Math.max(worst,Math.abs(density-(skies[5].fog+mistSlope*height/1024)))
      }
      check(worst<1e-6,'depth integral');
      Object.assign(opt,{mode:0,hc:false,shadows:0,volume:0,allies:0,enemies:1});
      start();now=5;phase='live';paused=false;dt=1/60;
      const enemy=units[1];
      me.p.set(1,-2.4,0);me.yaw=-Math.PI/2;
      enemy.p.set(-25,-2.4,0);enemy.yaw=Math.PI/2;
      const sight=()=>visible(eye(enemy),eye(me));
      // The creek pole at (-8, 0) blocks the center even on a clear day.
      opt.weather=0;lighting();
      check(!sight(),'pole did not block clear-weather view');
      // Keep all sight and flash distances identical in the open lane beside it.
      me.p.z=enemy.p.z=-4;
      let views=[];
      for(let w of [0,5,4,5,3,5,0]){
        opt.weather=w;lighting();loop(last);loop(last);
        check(Number.isFinite(windStrength.value)&&!renderer.getContext().getError(),'graphics');
        views.push(sight());
      }
      check(views.join()==='true,false,true,false,true,false,true','weather transition '+views);
      opt.weather=5;lighting();
      perceive(enemy);check(!enemy.target,'long approach');
      enemy.p.x=-9;perceive(enemy);
      check(enemy.target===me&&sight(),'close approach');
      me.p.set(0,0,-11);enemy.p.set(0,0,11);
      check(sight(),'bridge crossing');
      // A flash resting in the deepest haze can lose line of sight even
      // though two standing soldiers can still see each other's eyes.
      me.p.set(1,-2.4,-4);enemy.p.set(-12,-2.4,-4);
      check(sight(),'standing at 13 m');
      me.safe=me.blind=0;
      function flashAt(x){
        launch(enemy,2,V(0,0,0),now);
        grenades[0].p.set(x,-2.32,-4);
        equipment();
        return me.blind>now
      }
      check(!flashAt(-12)&&flashAt(-8),'low flash range');

      // Read an unlit black target through white fog. The center ray
      // reaches its front face at distance d on each diagonal.
      const sample=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.035,140);
      const plane=new T.PlaneGeometry(4,4),patch=new T.Mesh(plane,contactMat);
      sample.fog=new T.FogExp2(0xffffff,skies[5].fog);
      sample.add(patch);
      const original=contactMat.color.clone(),alpha=contactMat.opacity,gl=renderer.getContext();
      const pixel=new Uint8Array(4),samples=[];
      try{
        contactMat.opacity=1;contactMat.color.setHex(0);
        renderer.setViewport(0,0,65,65);
        for(let [a,b,d] of [[-.78,-.78,10],[-.78,-.78,26],[1.62,1.62,26],[-1.93,1.62,22],[1.62,-1.93,22]]){
          cam.position.set(0,a,0);
          patch.position.set(0,b,-Math.sqrt(d*d-(a-b)**2));
          cam.lookAt(patch.position);patch.lookAt(cam.position);
          renderer.clear();renderer.render(sample,cam);
          gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          const expected=255*(1-Math.exp(-Math.pow(d*mistDensity(a,b),2)));
          samples.push([pixel[0],Math.round(expected)]);
          check(Math.abs(pixel[0]-expected)<2,'fog pixel '+JSON.stringify(samples))
        }
      }finally{
        contactMat.color.copy(original);contactMat.opacity=alpha;plane.dispose();
        renderer.setViewport(0,0,world.width,world.height)
      }
      return {views,worst,samples}
    });
    assert.deepEqual(errors,[]);
    console.log('Dawn mist, save, profile, depth integral, switching, bot sight and bridge passed',stats)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
