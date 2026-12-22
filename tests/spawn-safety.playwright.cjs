const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      let n=42;
      window.reseed=()=>{n=42};
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(mode,n){
        Object.assign(opt,{mode,allies:n-1,enemies:n,hc:false,diff:1});
        start();phase='live';paused=false;dt=1/60;now=28;
      }
      function camp(team,positions){
        const enemies=units.filter(a=>a.team!==team);
        enemies.forEach((a,i)=>{
          const [x,z]=positions[i]||[-40+i*8,-50];
          a.p.set(x,0,z).multiplyScalar(side(team));
          check(clear(a.p.x,0,a.p.z,1.8),'invalid camp')
        });
        return enemies
      }
      function verify(a){
        const s=side(a.team),p=a.p;
        check(p.z*s===52||p.z*s===56,'crossed spawn boundary');
        check(a.safe===now+1&&a.ready===now+.24,'changed protection or readiness');
        check(units.every(b=>b===a||b.dead||dist(p,b.p)>=3),'spawned into another body');
        check(grid[node(p.x,p.z)]&&clear(p.x,0,p.z,1.8),'blocked position');
        for(let d=0;d<=9;d+=.25){
          const q=p.clone().addScaledVector(dir(a.yaw),d);
          check(clear(q.x,0,q.z,1.8),'facing into spawn cover')
        }
      }
      // Two teammates already took the safest slots. The third return used to
      // put the player's eye inside the first teammate's helmet.
      setup(0,6);
      camp(0,[[-22,54],[-19,53],[-16,54],[-13,54],[-10,52]]);
      units.slice(3,6).forEach((a,i)=>a.p.set(i-1,0,14));
      for(const a of units.slice(0,3)){a.dead=now-C.respawn;a.deaths=1}
      window.reseed();spawn(units[1]);spawn(units[2]);tick();
      check(!me.dead&&me.yaw>0,'no alternate exit');verify(me);
      check(route(me.p,V(0,0,13)).length,'unreachable patrol lane');

      for(const mode of [0,2])for(const team of [0,1]){
        setup(mode,10);
        const squad=units.filter(a=>a.team===team);
        for(const positions of [
          [[-50,53],[-47,53],[-41,52],[-37,54]],
          [[-42,50],[0,50],[42,50]]
        ]){
          const enemies=camp(team,positions);
          for(let wave=0;wave<10;wave++){
            for(const a of squad){a.dead=now-C.respawn;a.deaths++}
            for(const a of squad){
              spawn(a);verify(a);
              for(const b of enemies){
                const d=dist(a.p,b.p);
                check(d>=10,'avoidable close ambush');
                if(positions.length===4)check(d>C.botSight||!visible(eye(b),eye(a)),'avoidable flank exposure');
              }
            }
          }
        }
      }
      // A death in an earlier Cyber round must not change the next starting formation.
      setup(1,10);for(const a of units)a.deaths=1;
      round=2;newRound();
      for(const a of units){
        const s=side(a.team);
        check(a.p.z*s>0&&a.yaw===(s===1?0:pi)-.48,'Cyber side or heading changed')
      }
    });
    assert.deepEqual(errors,[]);
    console.log('Player respawn, 80 full waves, both sides, exits, protection, camps and Cyber side swap passed');
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
