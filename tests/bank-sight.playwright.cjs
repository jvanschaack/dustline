const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      let state=12;Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:120000});
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,enemies:1,allies:0,diff:1,hc:false,volume:0,weather:0});
      start();paused=false;phase='live';now=10;dt=1/60;
      let a=units[1],shots=0,checks=0;
      a.weapon=a.kit.w=0;a.kit.a=0;me.stance=2;me.h=C.height[2];me.safe=0;
      for(let [x,s] of [[5,1],[-5,-1],[-44,1]]){
        // A standing guard and a prone player. Their eye ray dips about
        // 11 cm below the crest, between two successive collision samples.
        a.p.set(x,0,16.45*s);me.p.set(x,bank(3.2),3.2*s);
        a.yaw=angle(a.p,me.p);a.target=null;a.memory=null;
        const o=eye(a),q=eye(me),d=q.clone().sub(o),len=d.length();
        d.normalize();perceive(a);
        check(!a.target&&!a.memory&&!visible(o,q)&&!visible(q,o),'hidden flank '+[x,s]);
        const near=trace(o,d,len,.96),far=trace(q,d.clone().negate(),len);
        check(near.obj?.m==='grass'&&Math.abs(near.t+o.y/d.y)<1e-8,'first contact on level ground');
        check(far.obj?.m==='dirt'&&Math.abs(far.point.z)<10&&far.point.y===bank(far.point.z),'reverse contact on slope');
        // Exercise bullet occlusion independently of the perception gate.
        a.target=me;a.ammo[0]=24;
        a.pitch=Math.atan2(me.p.y+me.h*.66-o.y,dist(a.p,me.p));
        for(let i=0;i<24;i++){now+=.11;fire(a);shots++}
        check(a.ammo[0]===0&&me.hp===100,'covered head took damage');
        a.target=null;a.p.z=14*s;perceive(a);
        check(a.target===me&&visible(eye(me),eye(a)),'clear ray over the lip');
        // Sweep standing, crouching and prone at the same crossing.
        for(let h of C.height)for(let j=0;j<120;j++){
          const u=V(x,1.62,s*(12+j*.08)),v=V(x,bank(6)+h*.9,6*s);
          const edge=u.y+(v.y-u.y)*(s*10-u.z)/(v.z-u.z);
          if(Math.abs(edge)<1e-8)continue;
          check(visible(u,v)===(edge>0)&&visible(v,u)===(edge>0),'asymmetric bank '+[x,s,h,j]);
          checks++;
        }
      }
      me.p.set(5,bank(6),6);
      check(blastDamage(V(5,.08,10.25),me,7)===0,'blast through crest');
      check(blastDamage(V(5,.08,9.9),me,7)>0,'blast above crest');
      for(const z of [-12,-10,-8,-6,0,6,8,10,12]){
        const o=V(5,bank(z)+.18,z),d=V(0,-1,0);
        check(!trace(o,d,.17).obj&&Math.abs(trace(o,d,.21).t-.18)<1e-8,'short vertical ray '+z);
      }
      check(trace(V(0,1,0),V(0,-1,0),4).obj?.m==='cement','road bridge above channel');
      return {checks,shots};
    });
    assert.deepEqual(errors,[]);
    console.log('Bank sight, rifle shots, blast cover and first terrain contact passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
