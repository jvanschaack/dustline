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
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:120000});
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:0,enemies:1,weather:0,shadows:0,reduceMotion:0,scale:100,fov:70});
      resize();lighting();start();phase='live';paused=false;now=4;dt=1/60;
      me.p.set(.8,0,25.5);me.pitch=-.06;me.yaw=ads=0;
      pov();fieldWind();
      check(!rainField,'allocated rain in clear weather');
      const inside=(x,y,z)=>rainSheltered({x,y,z});
      for(const [type,x,z,w] of layout){
        check(inside(x,1.6,z)&&!inside(x,12,z)&&!inside(x+w/2+1,1.6,z),type+' roof footprint');
      }
      check(inside(19,10,-24)&&!inside(26,9,-24)&&inside(26,7,-24),'barn roof pitch');
      check(inside(-21,8,22)&&!inside(-14,8,22)&&inside(-47,5,-37),'attic and shed');
      check(inside(44,4,18)&&!inside(44,5,18)&&!inside(44,1,25),'fuel canopy');
      for(const x of bridges)check(inside(x,-.5,0)&&!inside(x,0,0)&&!inside(x+4,-.5,0),'bridge deck');

      skies[4]??=skies[2];
      opt.weather=4;lighting();
      const previous=seed;
      fieldWind();windStrength.value??=1.42;
      check(seed===previous&&rainField.visible,'weather changed map RNG');
      const field=rainField,gl=renderer.getContext();
      prepareInstances();sky.position.copy(camera.position);
      renderer.info.autoReset=false;
      const frame=()=>{
        renderer.info.reset();renderer.clear();renderer.render(scene,camera);
        const {calls,triangles}=renderer.info.render;
        const data=new Uint8Array(world.width*world.height*4);
        gl.readPixels(0,0,world.width,world.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return {calls,triangles,data};
      };
      const diff=(a,b)=>{
        let n=0;
        for(let i=1;i<a.data.length;i+=4)if(Math.abs(a.data[i]-b.data[i])>5)n++;
        return n;
      };
      field.visible=false;const dry=frame();
      field.visible=true;const wet=frame();
      const triangles=wet.triangles-dry.triangles;
      check(wet.calls-dry.calls===1&&triangles>0&&triangles<=8000,'rain draw budget');
      const rain=diff(dry,wet);
      check(rain>100&&rain<world.width*world.height*.025,'road rain coverage');
      ads=1;updateRain();const aimed=diff(dry,frame());
      check(aimed>0&&aimed<rain,'aiming should soften streaks');
      ads=0;opt.reduceMotion=1;updateRain();const reduced=frame();
      check(reduced.triangles-dry.triangles===triangles/2&&diff(dry,reduced)<rain,'reduced motion');
      opt.reduceMotion=0;now+=.05;fieldWind();windStrength.value??=1.42;
      check(diff(wet,frame())>rain/2&&seed===previous,'rain animation');

      // Render only the droplets to a black background. With the actual
      // walls hidden, dry pixels depend entirely on shader clipping.
      field.layers.set(2);camera.layers.set(2);renderer.setClearColor(0);
      field.visible=false;const black=frame();field.visible=true;
      const probe=(x,y,z,far,near=.05)=>{
        camera.position.set(x,y,z);camera.rotation.set(0,0,0);
        camera.near=near;camera.far=far;camera.updateProjectionMatrix();
        return diff(black,frame());
      };
      const close=probe(0,1.6,25,7),far=probe(0,1.6,25,38,14);
      check(close>50&&far>50,'near and distant rain');
      camera.fov=42; // Keep the first four metres inside even the narrow bridge.
      for(const [x,y,z] of [[19,8,-22],[-21,1.6,24],[-47,1.6,-35],[44,1.6,20],[0,-1.8,2],[-39,-1.8,2]]){
        check(probe(x,y,z,4)===0,'indoor rain at '+[x,y,z]);
      }
      check(probe(-21,1.6,18,25)>50&&probe(0,1.6,1,6)>20,'rain beyond a door or on deck');
      opt.weather=2;fieldWind();check(!field.visible,'rain persisted');
      opt.weather=4;fieldWind();check(field.visible&&rainField===field,'rain field reuse');
      return {triangles,rain,aimed,reduced:diff(dry,reduced),close,far};
    });
    assert.deepEqual(errors,[]);
    console.log('Rain draw, animation, sight picture and cover passed',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
