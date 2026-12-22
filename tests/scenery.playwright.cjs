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
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      const next=Math.random;window.randomCalls=0;
      Math.random=()=>{window.randomCalls++;return next()};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const samples=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      // The loft and mill share the lower planks' batch. The end landings
      // must meet the long deck without sealing the stair opening.
      const floors=scenery.filter(b=>b.mesh.material===M.threshing);
      check(floors.length===1&&floors[0].bounds.length===7,'plank floor draw');
      const board=(x,z)=>floors[0].bounds.some(b=>b.containsPoint(V(x,3.3,z)));
      check(board(19,-24)&&board(13,-28)&&board(13,-20)&&!board(13,-24),'loft stairwell');
      check(board(-20,-25)&&board(-26.4,-29)&&board(-26.4,-21)&&!board(-26.4,-25),'mill stairwell');
      // Test the visual geometry too. Decorative timber has no colliders.
      const timber=scenery.filter(b=>[M.wood,M.crate,M.bark,M.trim,M.red].includes(b.mesh.material))
        .flatMap(b=>b.bounds);
      const drive=scenery.filter(b=>[M.slate,M.dark,M.ochre,M.trim].includes(b.mesh.material))
        .flatMap(b=>b.bounds);
      function opening(parts,x,y,z,w,h,d){
        const box=new T.Box3().setFromCenterAndSize(V(x,y,z),V(w,h,d));
        check(!parts.some(b=>box.intersectsBox(b)),'blocked opening at '+[x,y,z]);
      }
      // Keep the mill shaft clear of a standing jump, including under its hangers.
      opening(drive,-20,5.96,-25,15.1,.4,18.1);
      for(const s of [-1,1]){
        opening(timber,19,7.8,-24+s*10,2,1.54,.8);
        for(const t of [-1,0,1]){
          opening(timber,19+t*4.95,5.05,-24+s*10,1.9,1.2,.8);
          opening(timber,19+s*7.5,5.05,-24+t*6.6,.8,1.2,1.9);
          // The existing dark mullion separates the two clear panes.
          for(const offset of [-.52,.52]){
            opening(drive,-20+t*5.28+offset,5.05,-25+s*9.5,.86,1.2,.8);
            opening(drive,-20+s*8,5.05,-25+t*6.27+offset,.8,1.2,.86);
          }
        }
      }
      // Both ridges and the tree line share one unshadowed draw outside all four map corners.
      const horizon=scenery.filter(b=>b.mesh.material===M.hill||b.mesh.material===M.cloud);
      const ridge=horizon.find(b=>b.mesh.material===M.hill).mesh;
      const clouds=horizon.find(b=>b.mesh.material===M.cloud);
      check(horizon.length===2&&horizon.every(b=>!b.mesh.castShadow),'skyline draws or shadows');
      check(clouds.bounds.every(b=>b.min.y>35),'low cloud over aircraft');
      const pos=ridge.geometry.getAttribute('position'),tri=new T.Triangle(),origin=V(),closest=V();
      check(pos.count/3<=1600&&ridge.instanceMatrix.count===1,'ridge geometry budget');
      for(let i=0;i<pos.count;i+=3){
        tri.setFromAttributeAndIndices(pos,i,i+1,i+2);
        tri.a.y=tri.b.y=tri.c.y=0;
        check(tri.closestPointToPoint(origin,closest).length()>86,'ridge inside playable square');
      }
      const ray=new T.Raycaster(V(0,2,0));
      for(let i=0;i<128;i++){
        const angle=pi*(i+.5)/64;
        ray.ray.direction.set(Math.sin(angle),0,Math.cos(angle));
        check(ray.intersectObject(ridge,false).length>=2,'open seam at '+angle);
      }
      const gl=renderer.getContext(),samples=[];
      Object.assign(opt,{slot:3,allies:9,enemies:10,reduceMotion:1});
      start();paused=false;now=10;
      for(let a of units.slice(1))a.p.set(a.id%5-2,0,-3-Math.floor(a.id/5));
      renderer.info.autoReset=false;
      const versions=()=>scenery.map(({mesh})=>mesh.instanceMatrix.version).join();
      function draw(full=false){
        // Reference render with every static instance submitted, same camera and lighting.
        if(full)sceneView.intersectsBox=()=>true;
        renderer.info.reset();loop(last);
        if(full)delete sceneView.intersectsBox;
        const {calls,triangles}=renderer.info.render;
        const pixels=new Uint8Array(world.width*world.height*4);
        gl.readPixels(0,0,world.width,world.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return {calls,triangles,pixels};
      }
      function compare(frame,full,label){
        let bad=0;
        for(let j=0;j<frame.pixels.length;j+=4)
          for(let k=0;k<3;k++)if(Math.abs(frame.pixels[j+k]-full.pixels[j+k])>3){bad++;break}
        check(bad<8,label+' lost '+bad+' pixels');
      }
      for(const weather of [0,1])for(const shadows of [0,1]){
        Object.assign(opt,{weather,shadows});lighting();
        // Refresh facing away, then turn and zoom without advancing game time.
        me.p.set(0,0,9);me.yaw=pi;me.pitch=0;ads=1;
        draw();
        if(shadows)for(let {mesh,source} of scenery)
          check(!mesh.castShadow||mesh.count===source.length/16,'missing shadow casters');
        me.yaw=.13;
        const turned=draw(),scope=draw(),v=versions();
        draw();check(v===versions(),'unchanged camera rewrote matrices');
        const full=draw(true);
        compare(turned,full,'first turn');compare(scope,full,'scope');
        check(scope.calls<90&&scope.triangles<full.triangles*.7,'scope no longer saves draws');
        ads=0;me.p.set(-2.8,0,52);me.yaw=0;
        const spawn=draw();compare(spawn,draw(true),'spawn');
        check(spawn.calls<155,'outdoor draw count');
        samples.push([weather,shadows,scope.calls,scope.triangles,full.triangles]);
      }
      // A black light map isolates the fixtures from the sky and the sun.
      // Switch weather twice to exercise cached programs and texture reuse.
      const plan=duskLight.image,blank=document.createElement('canvas');
      blank.width=plan.width;blank.height=plan.height;
      function field(image){
        duskLight.image=image;duskLight.needsUpdate=true;
        return draw()
      }
      Object.assign(opt,{slot:0,weather:1,shadows:1});
      lighting();start(true);ads=0;
      let canopy;
      for(const [x,z,yaw,pitch] of [[20,42,.2,0],[-21,11.6,pi,-.13],[34.3,19,1.6,.08]]){
        me.p.set(x,0,z);me.yaw=yaw;me.pitch=pitch;draw();
        const dark=field(blank),lit=field(plan);
        check(dark.calls===lit.calls,'extra light draws');
        let bright=0,upper=0;
        for(let i=0;i<lit.pixels.length;i+=4){
          if(lit.pixels[i]-dark.pixels[i]<10)continue;
          bright++;
          if(i>.8*lit.pixels.length)upper++;
        }
        check(bright>900,'missing light at '+x);
        if(x===20)check(upper===0,'depot light leaked upstairs');
        if(x===34.3)canopy=lit;
      }
      opt.weather=0;lighting();draw();
      compare(field(plan),field(blank),'daylight');
      opt.weather=1;lighting();draw();
      compare(field(plan),canopy,'dusk after switch');
      // Level views over a terrain seam used to draw the creek bed over the bridge
      // on SwiftShader. Read the actual framebuffer, including the foreground.
      Object.assign(opt,{slot:0,weather:0,shadows:1});
      lighting();start(true);me.pitch=0;
      for(const [x,z,yaw] of [[0,6,0],[0,10,0],[0,26,0],[4,15,-pi/2]]){
        me.p.set(x,0,z);me.yaw=yaw;
        const {pixels}=draw();
        let black=0;
        for(let i=0;i<pixels.length;i+=4)if(!(pixels[i]||pixels[i+1]||pixels[i+2]))black++;
        check(black<100,'black terrain at '+[x,z,yaw]+' covered '+black+' pixels');
      }
      // Look down at the actual instanced road shader without trucks or HUD.
      // Catch repeated tiles, gaps at the joints and paint on the missing crossing.
      const roads=scenery.filter(b=>b.mesh.material===M.road);
      check(roads.length===1,'road batching');
      const road=roads[0].mesh.clone(),stage=new T.Scene(),over=new T.OrthographicCamera(-8,8,9,-9,.1,20);
      road.instanceMatrix.array.set(roads[0].source);road.count=roads[0].source.length/16;
      stage.add(road,new T.AmbientLight(0xffffff,Math.PI));
      over.rotation.x=-Math.PI/2;
      for(const x of [0,-39,40])for(const s of [-1,1]){
        over.position.set(x,10,s*10);renderer.clear();renderer.render(stage,over);
        const pixels=new Uint8Array(640*360*4);
        gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const paint=(offset,dist)=>{
          const i=4*(640*Math.floor(180-s*dist*20)+Math.floor(320+offset*40));
          return pixels[i]-pixels[i+2]>65;
        };
        if(x===40){
          check(paint(0,.4)&&!paint(0,-1),'east warning');
          check(bank(0)<-2&&ground(x,0)<-2,'east bank');
        }else{
          check(paint(0,-1)&&paint(0,0)&&paint(x===0?0:-.46,6),'bridge approach '+[x,s]);
          check(ground(x,0)===0&&solids.some(b=>b.m==='cement'&&b.y1===0&&inside(x,0,b,0)),'bridge deck');
        }
      }
      over.rotation.x=Math.PI/2;
      for(const x of bridges){
        over.position.set(x,-3,0);renderer.clear();renderer.render(stage,over);
        const pixel=new Uint8Array(4);
        gl.readPixels(320,180,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        check(pixel[0]>80&&pixel[0]-pixel[2]<65,'paint on underside of bridge '+x);
      }
      // One draw for fields, slopes and bed. The field tile remains intact
      // and repainting the creek must never perturb layout or match randomness.
      const soil=scenery.filter(b=>b.mesh.material===M.dirt);
      check(soil.length===1&&!soil[0].mesh.castShadow,'soil batching');
      const canvas=M.dirt.map.image,tile=document.createElement('canvas');
      tile.width=tile.height=256;
      tile.getContext('2d').drawImage(canvas,-64,0);
      const original=seed,calls=window.randomCalls,again=creekAtlas(tile);
      check(seed===original&&window.randomCalls===calls,'creek changed random sequence');
      check(canvas.width<=2048&&canvas.height<=512,'creek atlas budget');
      const read=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const a=read(canvas),b=read(again);
      for(let i=0;i<a.length;i+=571)check(a[i]===b[i],'creek changed on repaint');
      const dirt=soil[0].mesh.clone();
      dirt.instanceMatrix.array.set(soil[0].source);dirt.count=soil[0].source.length/16;
      stage.remove(road);stage.add(dirt);
      const view=new T.OrthographicCamera(-16,16,12,-12,.1,20);
      view.rotation.x=-Math.PI/2;
      for(const x of [0,-39,40]){
        view.position.set(x,10,0);renderer.clear();renderer.render(stage,view);
        const pixels=new Uint8Array(640*360*4);
        gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const green=(i,z)=>pixels[4*(640*Math.floor(180-15*z)+i)+1];
        const row=z=>Array.from({length:620},(_,i)=>green(10+i,z)).reduce((s,v)=>s+v,0)/620;
        check(row(0)>Math.max(row(-7),row(7))+30,'missing strata at '+x);
        // The pale ribbon should cross both sides instead of repeating each tile.
        let north=0,south=0;
        for(let i=10;i<630;i++){
          const d=green(i,-1.5)-green(i,1.5);
          if(d>30)north++;if(d< -30)south++;
        }
        check(north>30&&south>30,'missing wash at '+x);
      }
      check(!gl.getError(),'WebGL error');
      return samples;
    });
    assert.deepEqual(errors,[]);
    console.log('Day and dusk scenery, shadow refresh, scope, turn and spawn views passed',samples);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
