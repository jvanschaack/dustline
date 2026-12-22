const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:0,enemies:1});
      start();now=5;phase='live';paused=false;dt=1/60;
      me.p.set(0,0,24);me.yaw=me.pitch=0;units[1].p.set(0,0,6);
      function deploy(x,z){
        me.tactical=1;launch(me,3,V(),now);
        let g=grenades.at(-1);g.stuck=true;g.p.set(x,.08,z);
        equipment();return smoke.at(-1)
      }
      const a=V(0,1.6,22),b=V(0,1.6,6);
      check(visible(a,b),'blocked control');
      const cloud=deploy(0,10);
      check(visible(a,b)&&cloud.r<.2,'instant smoke wall');
      now+=1.01;equipment();
      check(!visible(a,b)&&cloud.o.position.equals(cloud.p)&&cloud.o.scale.x===cloud.r,'sight and render radius');
      check(visible(a,V(0,1.6,16)),'foreground sight blocked');
      const gl=renderer.getContext(),pixel=new Uint8Array(4);
      const target=new T.Mesh(cube,new T.MeshBasicMaterial({color:0xff00ff,fog:false}));
      target.position.set(0,1.62,5);target.scale.set(1,1,.1);scene.add(target);
      function center(){
        pov();fieldWind();renderer.clear();renderer.render(scene,camera);
        gl.readPixels(world.width/2,world.height/2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        return pixel.slice(0,3).join()
      }
      const magenta='255,0,255';
      cloud.o.visible=false;check(center()===magenta,'missing control color');
      const base=renderer.info.render.calls;
      cloud.o.visible=true;
      let colors=new Set();
      for(let j=0;j<12;j++){
        now+=.1;equipment();let c=center();colors.add(c);
        check(c!==magenta&&renderer.info.render.calls===base+1,'center opacity or draw count');
      }
      check(colors.size>3,'frozen cloud');
      cloud.p.x=4.74;
      const grazing=center();target.visible=false;
      check(center()===grazing,'one-way vision along a grazing sight line');
      target.visible=true;cloud.p.x=0;
      target.position.z=17;
      check(center()===magenta,'smoke drew over foreground');
      target.position.z=15.2;
      check(visible(eye(me),target.position)&&center()===magenta,'outer wisps hid a visible opponent');
      me.p.z=5.25;target.position.z=-1;
      check(!visible(eye(me),target.position),'inside observer incorrectly has sight');
      const hidden=center();target.visible=false;
      check(center()===hidden,'one-way vision looking out through the cloud edge');
      target.visible=true;
      me.p.z=5.20;
      check(visible(eye(me),target.position)&&center()===magenta,'outside observer looking away was blinded');
      me.p.z=10;me.h=.52;me.pitch=-.01;target.position.set(0,.4,5);
      const prone=center();target.visible=false;
      check(center()===prone,'prone observer can see through smoke');
      target.visible=true;me.h=1.8;me.pitch=0;target.position.y=1.62;
      for(const weather of [0,1,2]){
        opt.weather=weather;lighting();check(center()!==magenta&&gl.getError()===0,'inside smoke or GL error');
      }
      me.p.z=24;target.visible=false;
      for(const x of [-4,1,4])deploy(x,11);
      now+=1.5;equipment();center();
      check(smoke.length===4&&smoke.every(f=>f.o.material===cloud.o.material&&f.o.geometry===cloud.o.geometry),'shared cloud resources');
      const clouds=smoke.slice();now=cloud.end-.05;equipment();
      check(cloud.r<.25,'did not dissipate');
      now+=C.smoke;equipment();
      check(!smoke.length&&clouds.every(f=>!f.o.parent)&&visible(a,b),'expired cloud');
      deploy(0,10);newRound();check(!smoke.length,'cloud survived round reset');
    });
    assert.deepEqual(errors,[]);
    console.log('Smoke growth, sight, foreground depth, animated center, weather, shared resources and expiry passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
