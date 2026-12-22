const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:480}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      function check(ok,msg){if(!ok)throw Error(msg)}
      Object.assign(opt,{mode:1,allies:1,enemies:1});
      start();phase='live';now=5;paused=false;dt=1/120;
      const a=units[1],enemy=units[2],v=V();
      emp.carrier=a;
      // A level track, with real movement, pose evaluation and baked mesh vertices.
      floorAt=()=>0;clear=()=>true;
      function bottom(mesh){
        const points=mesh.geometry.attributes.position;
        let min=Infinity;
        for(let i=0;i<points.count;i++)
          min=Math.min(min,v.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld).y);
        return min;
      }
      let contacts=0,maxSlip=0;
      for(const [stance,speed] of [[0,2],[0,5.5],[1,1.7],[2,1.3]]){
        for(const turn of [0,pi/2,pi,-pi/4]){
          const heading=dir(.43+turn);
          Object.assign(a,{yaw:.43,stance,h:C.height[stance],gait:0});
          a.move.copy(heading).multiplyScalar(speed);a.p.set(0,0,0);
          const last=[null,null],peak=[0,0],planted=[0,0];
          for(let n=0;n<120;n++){
            now+=dt;movement(a,heading.clone(),speed);animateUnit(a);a.body.updateMatrixWorld(true);
            for(const [i,leg] of a.legs.entries()){
              const y=bottom(leg.foot);
              check(y>-.00001&&bottom(leg.knee)>0,'boot or knee penetrated ground');
              peak[i]=Math.max(peak[i],y);
              const contact=y<1e-7?V().setFromMatrixPosition(leg.foot.matrixWorld):null;
              if(contact&&last[i]){
                maxSlip=Math.max(maxSlip,contact.distanceTo(last[i]));planted[i]++;contacts++;
              }
              last[i]=contact;
            }
          }
          check(planted.every(n=>n>=5),'missing ground contact');
          check(peak.every(y=>y>(stance===2?.015:speed>5?.16:.04)),'insufficient foot lift');
        }
      }
      check(maxSlip<.001,'sole slid by more than 1 mm while planted');
      for(const h of [1.8,1.5,1.2,.52]){
        a.h=h;a.speed=0;animateUnit(a);a.body.updateMatrixWorld(true);
        check(Math.abs(a.torso.localToWorld(V(0,1.8,0)).y-h)<1e-6,'helmet drift');
        check(a.rifle.parent===a.torso&&a.pack.parent===a.torso&&a.pack.visible,'detached equipment');
        for(const leg of a.legs){
          check(Math.abs(bottom(leg.foot))<1e-6,'idle foot height');
          if(h===1.2)check(leg.knee.rotation.x< -1.3,'straight crouch');
        }
      }
      // Interpolate across the end of a cycle, then change the live pose.
      Object.assign(a,{yaw:0,speed:2,dx:2,dz:0,gait:.96,h:1.8});
      const first=recordFrame();now+=.05;a.gait=1.04;
      const second=recordFrame();a.gait=1;animateUnit(a);a.body.updateMatrixWorld(true);
      const feet=a.legs.map(l=>l.foot.matrixWorld.clone());
      Object.assign(a,{speed:0,dx:0,h:1.2,gait:0});emp.carrier=null;
      replay={frames:[first,second],index:0,from:first.t,who:enemy};me.dead=now-.025;
      const snap=sampleReplay();animateUnit(a,snap.s[a.id],snap.time);a.body.updateMatrixWorld(true);
      check(a.pack.visible&&a.legs.every((l,i)=>l.foot.matrixWorld.elements.every(
        (x,j)=>Math.abs(feet[i].elements[j]-x)<1e-6)),'killcam pose mismatch');
      check(a.legs[0].knee.geometry===enemy.legs[1].knee.geometry&&
        a.legs[1].foot.geometry===enemy.legs[0].foot.geometry,'unshared lower joints');
      return {contacts,maxSlip};
    });
    assert.deepEqual(errors,[]);
    console.log('Walk, run, crouch, prone, sidestep, backpedal, equipment and replay passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
