const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{
      let state=42;window.calls=0;window.requestAnimationFrame=()=>0;
      Math.random=()=>{window.calls++;return (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296};
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,allies:0,enemies:1,weather:0,shadows:0,reduceMotion:0,darkFlash:0,scale:100});
      resize();lighting();start();phase='live';paused=false;now=10;dt=1/60;
      const launch=(a,j=3)=>{
        a.awards=[j];activate(a,j);const f=aircraft.at(-1);f.next=Infinity;return f;
      };
      function draw(){
        const n=window.calls;
        flushEffects();
        check(window.calls===n,'exhaust consumed combat random numbers');
        return exhaust.count;
      }
      function sparks(){
        return Array.from({length:exhaust.count},(_,i)=>exhaust.instanceColor.getX(i)>.65).filter(Boolean).length;
      }
      const enemy=units[1],ship=launch(enemy),hp=ship.hp;
      function aim(){
        me.p.set(0,0,0);me.yaw=angle(me.p,ship.p);me.pitch=Math.atan2(ship.p.y-eye(me).y,dist(me.p,ship.p));
      }
      air();aim();check(!draw(),'pristine patrol');
      ads=1;fire(me);check(ship.hp<hp&&draw()>0,'first hit');
      now+=1.34;air();effects();aim();kick=drift=shake=ads=0;pov();prepareInstances();
      const light=draw();
      check(!sparks(),'sparks from light damage');
      const gl=renderer.getContext();
      function render(){
        draw();renderer.clear();renderer.render(scene,camera);
        const pixels=new Uint8Array(640*360*4);
        gl.readPixels(0,0,640,360,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        return {pixels,...renderer.info.render};
      }
      ship.hp=hp;const clean=render();
      ship.hp=hp*.14;const worn=render(),full=exhaust.count;
      check(full>light&&sparks()>0&&full<=20,'critical damage');
      check(worn.calls===clean.calls+1&&worn.triangles===clean.triangles+2*full,'trail draw cost');
      let changed=0;
      for(let i=0;i<clean.pixels.length;i+=4){
        if(Math.abs(worn.pixels[i+2]-clean.pixels[i+2])<5)continue;
        changed++;
        check(Math.abs(i/4%640-320)>6||Math.abs(Math.floor(i/2560)-180)>5,'smoke covered cabin');
      }
      check(changed>60&&!gl.getError(),'missing trail');
      check(!smoke.length&&visible(eye(me),ship.p),'visual smoke blocked sight');
      opt.darkFlash=1;draw();check(!sparks(),'dark flash');
      opt.darkFlash=0;opt.reduceMotion=1;
      check(draw()>0&&exhaust.count<light&&!sparks(),'reduced motion');
      opt.reduceMotion=0;
      now+=.43;air();draw();check(!sparks(),'continuous sparks');
      me.dead=now;replay={duration:2};
      check(!draw()&&!exhaust.parent,'live trail in killcam');
      me.dead=0;replay=null;
      check(draw()>0,'trail not restored');
      ship.hp=0;air();
      check(!draw()&&!exhaust.parent,'destroyed patrol');
      const friendly=launch(me),cargo=launch(enemy,1);air();
      friendly.hp=cargo.hp=hp*.14;
      check(!draw(),'friendly or transport');
      const expiring=launch(enemy);expiring.hp=hp*.5;air();check(draw()>0,'second patrol');
      now+=C.heli+dt;air();check(!draw()&&!exhaust.parent,'expired patrol');
      return {changed,addedCalls:worn.calls-clean.calls,addedTriangles:worn.triangles-clean.triangles};
    });
    assert.deepEqual(errors,[]);
    console.log('Gunship exhaust, aim visibility, accessibility, killcam and cleanup passed',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
