const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      window.reseed=()=>{n=42};
      Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const counts=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function arrive(mark,player,from,opening){
        reseed();
        Object.assign(opt,{mode:0,hc:false,allies:2,enemies:1,diff:1,volume:0,weather:1});
        start(false,opening);phase='live';paused=false;now=12;dt=1/60;
        me.p.copy(player);
        const pair=units.slice(1,3);
        for(let i=0;i<2;i++){
          pair[i].p.copy(from[i]);pair[i].nextThink=999
        }
        units[3].p.set(-30,0,-52);
        callSquad(mark);
        check(rally?.goals.size===2,'rejected '+mark.toArray());
        let settled=0;
        while(now+dt<rally.end&&settled<1.25){
          now+=dt;pathBudget=1;
          for(let a of pair)bot(a);
          if(pair.every(a=>atRally(a,rally.goals.get(a))))settled+=dt
        }
        check(settled>=1.25,'late arrival '+mark.toArray());
        check(Math.abs(wrap(pair[0].yaw-pair[1].yaw))>pi/2,'duplicate sectors '+mark.toArray());
        const before=serial;
        for(let a of pair)bot(a);
        check(serial===before,'idle guards repeated their sightline checks');
        return pair
      }
      const stats={visible:0,base:0,watch:0,front:0,frontBase:0,frontWatch:0};
      // Only introduce the silent opponent after both guards have chosen their headings.
      // Test the same unobstructed, walkable spots against the old and new headings.
      function sample(mark,pair){
        let enemy=units[3],front=side(0)>0?0:pi,chosen=pair.map(a=>a.yaw);
        let previous=stats.watch-stats.base;
        function detects(yaws){
          return pair.some((a,i)=>{
            a.yaw=yaws[i];a.target=null;perceive(a);
            return a.target===enemy
          })
        }
        for(let x=mark.x-30;x<=mark.x+30;x+=2)for(let z=mark.z-30;z<=mark.z+30;z+=2){
          let cell=node(x,z),levels=[];
          if(grid[cell])levels.push(ground(x,z));
          if(upstairs[cell])levels.push(3.3);
          if(lowerNode[cell])levels.push(bank(z));
          for(let y of levels){
            enemy.p.set(x,y,z);
            if(dist(mark,enemy.p)>30||pair.some(a=>dist(a.p,enemy.p)<=6))continue;
            if(!pair.some(a=>visible(eye(a),eye(enemy))))continue;
            let base=+detects([front,front]),watch=+detects(chosen);
            stats.visible++;stats.base+=base;stats.watch+=watch;
            if(Math.abs(wrap(angle(mark,enemy.p)-front))<=1.22){
              stats.front++;stats.frontBase+=base;stats.frontWatch+=watch
            }
          }
        }
        check(stats.watch-stats.base>previous,'coverage did not improve at '+mark.toArray())
      }
      for(let side of [1,-1]){
        for(let s of stairs){
          let p=V(s.x,3.3,s.z),from=[0,1].map(dx=>s.foot.clone().add(V(dx,0,1)));
          sample(p,arrive(p,V(s.x-2,3.3,s.z-6),from,side))
        }
        for(let x of bridges){
          let p=V(x,-2.4,0);
          sample(p,arrive(p,V(x,0,17),[V(x-1,0,15),V(x+1,0,15)],side))
        }
        for(let z of [0,20,-15]){
          let p=V(0,0,z);
          sample(p,arrive(p,V(0,0,z+10),[V(-2,0,z+9),V(2,0,z+9)],side))
        }
      }
      const [a,mate]=arrive(V(),V(0,0,10),[V(-2,0,9),V(2,0,9)],1),enemy=units[3];
      // A sound can turn a guard toward a fixed position, without tracking through smoke.
      smoke=[{p:eye(a),r:4}];
      enemy.p.copy(a.p).add(V(-10,0,0));
      enemy.p.y=bank(enemy.p.z);
      enemy.noise={at:now,until:now+.32,p:enemy.p.clone()};
      perceive(a);
      check(!a.target&&a.memory===enemy.noise.p,'heard through smoke as a live target');
      enemy.p.x+=20;
      let startYaw=a.yaw;bot(a);
      check(a.yaw<startYaw&&!a.target,'ignored or tracked a sound');
      a.contact={p:enemy.p.clone(),until:now+3};
      bot(a);
      check(a.yaw>startYaw,'direct report did not override sound');
      a.contact=null;smoke=[];now+=3;
      releaseOrder(mate);
      for(let i=0;i<60;i++){now+=dt;bot(a)}
      check(Math.abs(wrap(a.yaw))<.01,'lone guard still watching a flank');
      enemy.p.set(0,0,-12);perceive(a);
      check(a.target===enemy&&a.react>now&&a.shot<0,'normal acquisition and reaction');
      return stats
    });
    assert.ok(counts.watch>counts.base*1.5&&counts.frontWatch>=counts.frontBase*.9,JSON.stringify(counts));
    assert.deepEqual(errors,[]);
    console.log('Settled rally sectors, both sides, hearing, callouts and solo guard passed',counts);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
