const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.getByRole('button',{name:'Previous conditions, current Day'}).click();
    await page.getByRole('button',{name:'Previous conditions, current Creek fog'}).click();
    await page.reload();
    assert.equal(await page.getByRole('button',{name:'Next conditions, current Rain'}).count(),1);
    const result=await page.evaluate(()=>{
      function check(ok,why){if(!ok)throw Error(why)}
      check(opt.weather===4&&scene.fog.density===skies[2].fog,'rain reload and visibility');
      check(!localStorage.getItem('dustline2.recovery'),'unexpected save repair');
      for(let best of [0,1230]){
        opt.runBest=best;opt.weather=4;
        const rain=profileData(),next=readProfile(rain);
        check(rain.version===3&&next.weather===4&&next.runBest===best,'rain profile');
        opt.weather=2;
        const old=profileData();
        check(old.version===(best?2:1)&&readProfile(old).weather===2,'old profile compatibility');
        old.settings.weather=4;
        check(!readProfile(old),'rain in an older format');
        rain.settings.weather=5;
        check(!readProfile(rain),'invalid weather');
      }
      Object.assign(opt,{weather:4,mode:0,allies:0,enemies:1,hc:false,shadows:0,volume:0,reduceMotion:0});
      start();paused=false;now=8;phase='live';dt=1/60;me.p.set(0,0,18);
      units[1].p.set(0,0,-17);units[1].yaw=pi;
      lighting();loop(last);perceive(units[1]);
      check(units[1].target===me&&Number.isFinite(windStrength.value),'sight or wind');
      units[1].awards=[3];activate(units[1],3);air();
      check(aircraft[0].p.y===24,'storm orbit leaked into rain');

      // Render just the instanced road to isolate the rings from weather,
      // moving grass, recoil and cloud layers.
      const gl=renderer.getContext(),road=new T.InstancedMesh(cube,M.road,1);
      road.setMatrixAt(0,new T.Matrix4().makeScale(8,.26,8));
      const sample=new T.Scene(),view=new T.PerspectiveCamera(55,1,.05,20);
      view.position.set(0,2.8,2.5);view.lookAt(0,0,0);
      sample.add(road,new T.HemisphereLight(0xffffff,0x888888,2));
      const size=200,pixels=new Uint8Array(size*size*4);
      function frame(t){
        now=t;fieldWind();renderer.setViewport(0,0,size,size);
        renderer.clear();renderer.render(sample,view);
        gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return pixels.slice()
      }
      const diff=(x,y)=>x.reduce((n,v,i)=>i%4===0&&v!==y[i]?n+1:n,0);
      const wet=frame(5),rings=diff(wet,frame(5.16));
      check(rings>0&&rings<size*size/4,'rain rings '+rings);
      opt.reduceMotion=1;
      check(!diff(frame(5),frame(5.16)),'reduced motion');
      opt.weather=2;lighting();
      const dry=frame(5),changed=diff(wet,dry);
      check(changed>size*size*.7,'no wet pavement');
      for(let w of [3,4,0,2]){opt.weather=w;lighting();frame(7)}
      check(!diff(dry,frame(5))&&M.grass.color.getHex()===0xffffff&&M.dirt.color.getHex()===0xffffff,'wet surface leak');
      check(!gl.getError(),'GL error');
      return {rings,changed}
    });
    assert.deepEqual(errors,[]);
    console.log('Rain saves, portable profiles, sight, flight, wet roads, reduced motion and cleanup passed',result);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
