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
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const result=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:1,enemies:1,hc:false,volume:0});
      start();phase='live';now=6;dt=1/60;paused=false;
      const a=units[1],{arm,elbow}=a.fists[0];
      a.p.set(0,0,14);me.p.set(0,0,18);units[2].p.set(0,0,-2);
      Object.assign(a,{weapon:3,scoped:true,yaw:0,pitch:0,ready:0});
      a.kit.w=3;a.kit.l=0;a.ammo[3]=4;a.reserve[3]=8;a.lethal=1;
      const before=recordFrame(),at=now+=.02;
      check(botGrenade(a,0,16),'safe throw rejected');
      const g=grenades[0];
      check(grenades.length===1&&!a.lethal&&g.p.equals(eye(a))&&g.v.equals(V(0,9.45,-16/1.42))&&
        g.end===at+grenadeFuses[0]&&a.ready===at+.46&&a.grenTime===at+15,'launch changed');
      animateUnit(a);a.body.updateMatrixWorld(true);
      const release=elbow.localToWorld(V(0,0,-.327)).y;
      check(release>1.75&&a.rifle.rotation.x<-.5&&arm.visible&&!a.glint.visible,'high release');
      now+=.03;const after=recordFrame();
      now=at+.14;loop(last);
      check(elbow.localToWorld(V(0,0,-.327)).y<release-.3&&
        !pools.flash?.batch?.visible&&grenades.length===1,'missing follow-through or false flash');
      now=at+.45;fire(a);check(a.ammo[3]===4,'fired early');
      now=a.ready;animateUnit(a);
      check(!arm.visible&&!a.fieldMag.visible&&a.glint.visible&&a.rifle.rotation.x===0,'recovery');

      // The throw starts between samples. Replay it after a respawn with a different kit.
      now=at+.01;animateUnit(a);a.body.updateMatrixWorld(true);
      const live=elbow.matrixWorld.clone();
      now=at+1;spawn(a);animateUnit(a);check(!a.toss&&!arm.visible,'stale pose');
      me.dead=now;replay={frames:[before,after],index:0,from:before.t,who:units[2]};
      for(const offset of [-.01,.01]){
        now=me.dead+offset+.02;
        const snap=sampleReplay();animateUnit(a,snap.s[a.id],snap.time);a.body.updateMatrixWorld(true);
        check(offset<0?!arm.visible:arm.visible&&live.elements.every((v,i)=>
          Math.abs(v-elbow.matrixWorld.elements[i])<1e-7),'release in replay');
      }
      replay=null;me.dead=0;

      // Low rescue smoke still follows its original bounce toward the casualty.
      Object.assign(opt,{mode:1,allies:2,enemies:1});
      start();phase='live';now=40;ends=190;
      const [,medic,ally,enemy]=units;
      medic.p.set(-11,0,55);medic.yaw=pi/2;ally.p.set(0,0,55);enemy.p.set(15,0,55);
      damage(ally,enemy,200,'Test');
      Object.assign(medic,{aid:ally,memory:enemy.p.clone(),forget:now+2,grenTime:0});medic.kit.t=1;
      check(screenRescue(medic)&&grenades.length===1&&grenades[0].v.equals(V(12.5,3,0))&&
        !medic.tactical&&medic.ready===now+.46,'rescue');
      animateUnit(medic);
      const wrist=medic.fists[0].elbow.localToWorld(V(0,0,-.327));
      check(wrist.y<release-.12&&wrist.y>1.4,'low throw');

      let poses=0,maxSlide=0;
      for(const u of [medic,enemy])for(let i=0;i<6;i++)for(const low of [true,false]){
        u.weapon=i;u.ammo[i]=3;u.reload=0;u.shot=-10;u.scoped=true;u.tactical=u.lethal=1;
        botLaunch(u,low?3:0,V(0,low?3:9.45,-11),low);
        const {arm,elbow}=u.fists[0];
        for(const h of [1.8,1.2,.52])for(const pitch of [-.95,0,.95])for(let j=0;j<46;j++){
          Object.assign(u,{h,pitch,yaw:low?.96:.12});
          animateUnit(u,u,now+j*.01);u.body.updateMatrixWorld(true);
          maxSlide=Math.max(maxSlide,arm.position.distanceTo(V(-.31,1.31,0)));
          check(arm.visible&&!u.fists[1].arm.visible&&!u.glint.visible&&elbow.matrixWorld.elements.every(Number.isFinite)&&
            u.fieldMag.visible===(i!==4)&&maxSlide<.14,'throw rig '+[i,h,pitch,j,maxSlide]);
          poses++
        }
      }
      now+=.18;reload(medic);animateUnit(medic);
      check(medic.reload>now&&medic.rifle.rotation.x===medic.pitch,'ignored reload');
      cancelReload(medic);animateUnit(medic);
      check(!medic.fists[0].arm.visible,'cancel restored interrupted throw');

      // Reverse the order. Keep the release visible across the refill.
      now+=1;medic.ammo[5]=2;medic.reserve[5]=10;medic.pitch=0;
      reload(medic);
      const due=medic.reload;
      check(due>now+.11,'fixture did not reload');
      now=due-.11;medic.lethal=1;
      botLaunch(medic,0,V(0,9.45,-12));animateUnit(medic);
      check(medic.rifle.rotation.x<-.5&&medic.reload===due&&medic.ammo[5]===2,'reload hid release');
      now=due;refill(medic);animateUnit(medic);
      check(medic.rifle.rotation.x<-.5&&medic.ammo[5]>2&&medic.ready>now,'refill interrupted throw');
      medic.dead=now;animateUnit(medic);
      check(!medic.fists[0].arm.visible,'dead soldier throwing');
      return {poses,maxSlide}
    });
    assert.deepEqual(errors,[]);
    console.log('Field throw, projectile, grip, replay, rescue smoke and interruptions passed',result)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
