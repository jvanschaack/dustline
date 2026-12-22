const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:800,height:450}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:90000});
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,slot:0,hc:false,allies:0,enemies:1,weather:0,volume:0,fov:70});
      start();now=5;phase='live';dt=1/60;paused=false;me.safe=Infinity;
      const a=units[1],gun=a.rifle,gl=renderer.getContext(),pixels=[];
      Object.assign(a,{target:me,h:1.2,stance:1,speed:0,ready:0,scoped:true});
      const pose=(p=a,t=now)=>{animateUnit(a,p,t);a.body.updateMatrixWorld(true)};
      function draw(show){
        gun.visible=show;prepareInstances();renderer.clear();renderer.render(scene,camera);
        const data=new Uint8Array(world.width*world.height*4);
        gl.readPixels(0,0,world.width,world.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
        return {data,calls:[...squads.values()].filter(b=>b.visible).length};
      }
      let samples=0,minY=Infinity;
      for(const bridge of bridges)for(const side of [-1,1]){
        a.p.set(bridge+side*2.86,0,8.1);me.p.set(bridge+side*5.45,0,10.45);
        me.yaw=angle(me.p,a.p);me.pitch=Math.atan2(.93-eye(me).y,dist(me.p,a.p));
        a.yaw=angle(a.p,me.p);a.pitch=Math.atan2(me.h*.66-eye(a).y,dist(me.p,a.p));
        check(visible(eye(a),me.p.clone().add(V(0,me.h*.66,0))),'invalid bridge sight line');
        for(let i=0;i<6;i++){
          now+=2;a.kit.w=i===5?0:i;a.weapon=i;a.shot=-10;a.ammo[i]=3;a.nextShot[i]=0;
          const [length,bore]=fieldTips[i];
          pose();
          const tip=()=>gun.localToWorld(V(.133,bore,-length));
          check(tip().y>1.03&&tip().distanceTo(fieldOrigin(a,eye(a)))<1e-5,'bore inside rail '+[bridge,side,i]);
          minY=Math.min(minY,tip().y);
          if(i===0&&bridge===0){
            pov();const off=draw(false),on=draw(true);
            let area=0;
            for(let j=0;j<on.data.length;j+=4)if(Math.abs(on.data[j]-off.data[j])>8)area++;
            check(area>25&&on.calls===off.calls+1,'invisible weapon or extra batches '+[area,on.calls,off.calls]);
            pixels.push(area);
          }
          fire(a);pose();check(a.shot===now&&a.shotLine.from.distanceTo(tip())<1e-5,'clipped fire origin');
          samples++;
        }
      }
      // Both the hips and weapon must follow recorded stance instead of the live one.
      a.weapon=a.kit.w=0;a.ammo[0]=3;a.shot=-10;
      const matrices=()=>[a.torso.children[0],a.legs[0],gun].map(m=>m.matrixWorld.clone());
      let last=-1;
      for(let h of [.52,1.2,1.8]){
        a.h=h;pose();const old=recordFrame(),saved=matrices();
        const at=gun.localToWorld(V(.133,.006,-.996));
        check(at.y>last,'non-monotonic mount');last=at.y;
        let crown=0;
        for(const mesh of a.uniform){
          const pos=mesh.geometry.attributes.position,v=V();
          for(let j=0;j<pos.count;j++)crown=Math.max(crown,v.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).y);
        }
        check(Math.abs(crown-h)<.012,'helmet moved beyond the hit volume');
        a.h=h===1.8?.52:1.8;pose();pose(old.s[a.id],old.t);
        check(matrices().every((m,i)=>m.equals(saved[i])),'replay used live stance');
      }
      check(!gl.getError(),'graphics error');return {samples,minY,pixels};
    });
    assert.deepEqual(errors,[]);
    console.log('Both bridge rails, exposed weapons, shot origins and recorded stances passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
