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
      let seed=42;
      window.reseed=()=>{seed=42};
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      // Simulate the maximum attacking squad without a defender interrupting the hold.
      for(const hz of [30,60,120])for(const team of [0,1])for(const rnd of [1,3])for(const formation of [0,1,2]){
        window.reseed();
        Object.assign(opt,{mode:1,hc:true,allies:options.allies.at(-1),enemies:options.enemies.at(-1),diff:1});
        start();round=rnd;phase='live';now=50;ends=350;paused=false;dt=1/hz;
        const s=side(team),guards=units.filter(a=>a.team===team&&a!==me);
        check(guards.length===(team?10:9),'maximum roster missing guards');
        Object.assign(emp,{planted:true,team,end:now+35,p:V(0,0,-s*42)});
        for(const a of units){a.nextThink=999;a.p.set(20+a.id,0,10);a.yaw=s===1?0:pi}
        // Line at the site, tight cluster around the planter, and a wave approaching from the creek.
        for(const [i,a] of guards.entries()){
          const x=formation===0?(i-4)*.82:formation===1?(i%3-1)*.85:(i-4)*1.5;
          const z=formation===0?36:formation===1?36+Math.floor(i/3):26;
          a.p.set(x,0,-s*z);
        }
        const posts=guards.map(a=>orders(a));
        check(new Set(posts.map(p=>node(p.x,p.z))).size===guards.length,'guards sharing a post');
        for(const p of posts){
          check(grid[node(p.x,p.z)]&&route(emp.p,p).length,'unreachable post');
          check(visible(p.clone().add(V(0,1.62,0)),emp.p.clone().add(V(0,1.4,0))),'blind post');
        }
        for(let i=0;i<20*hz;i++){
          now+=dt;pathBudget=1;
          for(const a of guards){
            bot(a);
            if(i>=10*hz)check(a.grounded&&a.speed<.1&&!a.stuck,'guard still jumping or moving');
          }
        }
        for(const a of guards){
          check(a.p.distanceTo(orders(a))<.75,'guard failed to arrive');
          check(guards.every(b=>a===b||orders(a).distanceTo(orders(b))>.6),'duplicate fallback post');
          check(Math.abs(wrap(a.yaw-angle(a.p,emp.p)))<.1,'guard facing away from device');
        }
        const [first,second]=guards,assigned=orders(first);
        first.p.copy(orders(second));first.stuck=.35;
        check(orders(first)===assigned,'blocked guard claimed a teammate’s post');
      }

      // A blocked guard can settle nearby. A successful defuse and replant must replace those orders.
      Object.assign(opt,{allies:1,enemies:1});
      start();phase='live';now=20;ends=200;
      const [,blue,red]=units;
      function hold(a,p,seconds){
        a.p.copy(p);interact(a);now+=seconds+.1;interact(a);
      }
      emp.carrier=red;
      hold(red,sites[0],C.plant);
      check(emp.planted&&orders(blue)===emp.p,'defender lost device order');
      const original=orders(red);
      red.p.set(0,0,38);red.stuck=.35;
      check(orders(red)===original,'crowded the next post during the opening spread');
      now+=3.1;
      red.p.set(2,0,31.45);
      check(orders(red)===original,'held the truck entrance during the first wave');
      red.p.set(0,0,38);
      check(!original.equals(red.p)&&orders(red).equals(red.p),'blocked guard kept pushing');
      now+=3;
      red.p.set(2,0,31.45);
      check(orders(red).equals(red.p),'late guard still pushing at the truck');
      hold(blue,emp.p,C.defuse);
      check(emp.carrier===blue&&!emp.planted,'failed to retake device');
      hold(blue,sites[1],C.plant);
      check(emp.planted&&orders(blue).distanceTo(emp.p)<11&&orders(red)===emp.p,'stale posts after replant');
    });
    assert.deepEqual(errors,[]);
    console.log('Cyber 10v10 guard posts, 36 squad arrivals at 30/60/120 Hz, occupied approaches and replant passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
