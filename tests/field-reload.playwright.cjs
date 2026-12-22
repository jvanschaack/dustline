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
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:0,allies:9,enemies:10,hc:false,volume:0});
      start();phase='live';now=6;dt=1/60;paused=false;
      me.p.set(0,0,6);me.yaw=0;me.pitch=-.16;
      let poses=0,maxReach=0;
      function begin(a,i,n){
        Object.assign(a,{weapon:i,scoped:true,ready:0,reload:0});
        a.kit.w=i;a.nextShot[i]=0;a.ammo[i]=0;a.reserve[i]=n;
        reload(a);check(a.reload>now,'did not start');
      }
      for(let a of [units[1],units[10]])for(let i=0;i<=5;i++){
        const {arm,elbow}=a.fists[0];
        a.kit.q=a.team?1:0;
        begin(a,i,12);
        let seen=0;
        for(let t=0;t<100;t++){
          now=a.loadStart+a.reloadTime*t/100;
          for(let h of [1.8,1.2,.52])for(let pitch of [-.95,0,.95]){
            Object.assign(a,{h,pitch});
            animateUnit(a);a.body.updateMatrixWorld(true);
            check(a.rifle.visible&&!a.glint.visible&&arm.visible&&!a.fists[1].arm.visible,'bad hand or scope');
            check(a.fieldMag.visible===(i!==4),'wrong magazine');
            check(elbow.matrixWorld.elements.every(Number.isFinite),'invalid pose');
            maxReach=Math.max(maxReach,arm.position.distanceTo(V(-.31,1.31,0)));
            check(maxReach<.14&&elbow.scale.z===1,'shoulder left its pad');
            if(i!==4&&t>=18&&t<=78){
              let hand=elbow.localToWorld(V(0,0,-.327));
              let grip=a.fieldMag.localToWorld(V(-.047,-.04,0));
              check(hand.distanceTo(grip)<.00001,'detached magazine');
              if(a.fieldMag.position.y<-.36)seen++
            }
            poses++
          }
        }
        check(i===4||seen>0,'magazine never moved');
        now=a.reload;refill(a);
        if(i===4){
          check(a.reload>now,'missing next shell');
          animateUnit(a);check(a.rifle.rotation.z<-.3,'raised between shells');
          cancelReload(a)
        }
        animateUnit(a);
        check(!arm.visible&&!a.fieldMag.visible&&a.rifle.rotation.z===0&&a.glint.visible===(i===3),'finish');
      }
      const a=units[1];
      a.p.set(0,0,3);a.pitch=0;a.h=1.8;begin(a,3,8);
      now+=a.reloadTime*.5;animateUnit(a);a.body.updateMatrixWorld(true);
      const pose=a.fieldMag.matrixWorld.clone(),frame=recordFrame();
      equipWeapon(a,5);animateUnit(a);
      check(!a.fieldMag.visible&&!a.fists[0].arm.visible&&!a.glint.visible,'swap');
      animateUnit(a,frame.s[a.id],frame.t);a.body.updateMatrixWorld(true);
      check(a.fieldMag.visible&&pose.equals(a.fieldMag.matrixWorld),'replay used live weapon');
      a.knife=now+.3;animateUnit(a);
      check(!a.rifle.visible&&a.fists.every(f=>f.arm.visible&&f.elbow.scale.z===1),'knife');
      a.knife=0;
      begin(a,4,2);
      now=a.reload-.02;const first=recordFrame();
      now=a.reload;refill(a);now+=.03;const second=recordFrame();
      me.dead=now-.04;
      replay={frames:[first,second],index:0,from:first.t,who:units[10]};
      const snap=sampleReplay();animateUnit(a,snap.s[a.id],snap.time);
      check(a.fists[0].arm.visible&&a.rifle.rotation.z<-.3&&!a.fieldMag.visible,'replay raised between shells');
      replay=null;me.dead=0;
      for(let u of units.slice(1)){
        u.p.set(u.id%5-2,0,-Math.floor(u.id/5));begin(u,3,8);
      }
      now+=.38;loop(last);
      let draw=[...squads.values()].find(b=>b.geometry===a.fieldMag.geometry);
      check(draw?.count===19,'magazines not batched');
      for(let u of units.slice(1))cancelReload(u);
      loop(last);check(!draw.visible&&!renderer.getContext().getError(),'stale geometry');
      return {poses,maxReach}
    });
    assert.deepEqual(errors,[]);
    console.log('Field reload, both squads, shells, grip, glint, replay, swap, knife and batches passed',stats)
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
