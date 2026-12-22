const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:90000});
    const stats=await page.evaluate(()=>{
      function check(ok,message){if(!ok)throw Error(message)}
      Object.assign(opt,{mode:1,hc:false,allies:9,enemies:10,weather:0,volume:0});
      start();phase='live';now=6;dt=1/60;paused=false;
      const a=units[1],v=V(),gun=a.rifle;
      function bottom(mesh){
        const pos=mesh.geometry.attributes.position;
        let y=Infinity;
        for(let i=0;i<pos.count;i++)y=Math.min(y,v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).y);
        return y;
      }
      function pose(p=a,t=now){animateUnit(a,p,t);a.body.updateMatrixWorld(true)}
      function tip(i){const [length,bore]=fieldTips[i];return gun.localToWorld(V(.133,bore,-length))}
      me.p.set(0,0,5);me.yaw=0;me.pitch=-.25;
      a.p.set(0,0,4);emp.carrier=null;emp.p.set(0,0,-8);
      Object.assign(a,{dead:5,down:true,speed:3,gait:.27,dz:-3,yaw:.63,scoped:true});
      let poses=0,minTip=Infinity,maxTip=0;
      for(const fall of [-1,1])for(let i=0;i<6;i++)for(const h of [1.8,1.2,.52]){
        Object.assign(a,{weapon:i,h,fall,pitch:h===1.2?-.42:.78});
        a.kit.w=i===5?0:i;a.ammo[i]=2;
        let prev;
        for(let n=0;n<=45;n++){
          pose(a,a.dead+n*.01);poses++;
          const end=tip(i);
          check(!a.glint.visible&&gun.visible,'glint or missing rifle');
          check(!prev||prev.distanceTo(end)<.23,'muzzle jumped');
          check(bottom(gun.children[0])>-.002,'barrel crossed ground '+[fall,i,h,n]);
          prev=end;
        }
        check(a.fieldMag.visible===(i!==4)&&a.fists[0].arm.visible,'support arm or magazine');
        check(a.shadow.visible&&a.shadow.position.distanceTo(a.p)>.8,'shadow stayed under feet');
        check(a.h===h&&a.p.y===0&&a.ammo[i]===2&&a.weapon===i,'simulation changed');
        a.body.traverseVisible(o=>{if(o.isMesh)check(bottom(o)>=0,'settled below ground '+[fall,i,h])});
        check(a.legs.every(l=>bottom(l.foot)<.012)&&bottom(a.torso.children[0])<.01,'floating');
        check(prev.y<.07&&bottom(gun.children[0])<.025,'muzzle upright or floating');
        minTip=Math.min(minTip,prev.y);maxTip=Math.max(maxTip,prev.y);
      }
      for(const fall of [-1,1]){
        a.fall=fall;a.knife=a.dead+.26;pose();
        check(!gun.visible&&a.fists.every(f=>f.arm.visible),'drew a gun during melee fall');
        a.body.traverseVisible(o=>{if(o.isMesh)check(bottom(o)>=0,'knife crossed ground')});
      }
      // Revive, switch and draw the original casualty from recorded data.
      Object.assign(a,{h:1.8,pitch:.13,weapon:3,knife:0});a.kit.w=3;a.ammo[3]=4;
      pose();const frame=recordFrame(),saved=gun.matrixWorld.clone(),mesh=gun.children[0].geometry;
      keys.KeyF=true;interact(me,a);now+=C.revive+.01;interact(me,a);keys.KeyF=false;
      pose();check(!a.dead&&!a.down&&!a.fieldMag.visible&&!a.fists[0].arm.visible,'stale revive pose');
      check(a.shadow.scale.z===.62&&a.shadow.rotation.y===0&&gun.rotation.z===0,'revive transform');
      equipWeapon(a,5);pose();const live=gun.children[0].geometry;
      pose(frame.s[a.id],frame.t);
      check(mesh!==live&&mesh===gun.children[0].geometry&&saved.equals(gun.matrixWorld),'replay mismatch');
      pose();check(gun.children[0].geometry===live&&!a.glint.visible&&!a.fieldMag.visible,'live sidearm');
      // A full team of casualties should reuse the batches already needed for reloads.
      for(const u of units.slice(1)){
        const i=u.weapon=u.id%6;
        u.p.set(u.id%5-2,0,-Math.floor(u.id/5));u.kit.w=i===5?0:i;
        u.ammo[i]=1;u.reload=now+.75;u.reloadTime=1;u.loadStart=now-.25;
      }
      loop(last);
      const batches=squads.size;
      for(const u of units.slice(1)){u.dead=now-.5;u.down=true;u.fall=u.id%2?1:-1;u.reload=0}
      loop(last);
      check(squads.size===batches&&[...squads.values()].every(b=>b.count<=40),'new geometry or batch overflow');
      check(!renderer.getContext().getError(),'graphics error');
      return {poses,minTip,maxTip,batches};
    });
    assert.deepEqual(errors,[]);
    console.log('Fallen weapons, ground contact, melee, revive, replay and shared batches passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
