const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.requestAnimationFrame=()=>0;
      window.randomSeed=12;
      Math.random=()=>((window.randomSeed=Math.imul(window.randomSeed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href,{timeout:120000});
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:0,enemies:1,diff:2,hc:false,volume:0});
      let decks=0;
      for(const x of bridges){
        start();phase='live';paused=false;now=20;dt=1/60;
        const a=units[1];
        a.p.set(x-2,bank(2),2);me.p.set(x-8,bank(-8),-8);
        Object.assign(a,{yaw:angle(a.p,me.p),target:me,weapon:0,ready:0,nextThink:0});
        a.kit.w=0;a.kit.q=1;a.ammo[0]=0;a.reserve[0]=120;
        reload(a);
        check(visible(eye(a),eye(me)),'bot starts exposed');
        // Give the alerted bot a successful cover roll during the reload.
        window.randomSeed=7;
        for(let i=0;i<65;i++){
          now+=dt;pathBudget=1;bot(a);
          check(a.grounded&&a.p.y===bank(a.p.z),'left creek bed at '+x);
        }
        check(a.cover&&a.p.distanceTo(a.cover)<.5&&a.reload>now,'no cover dash at '+x);
        check(!visible(eye(a),eye(me)),'exposed during reload at '+x);

        // On the road, still allow dashes to the rail but never over the lip.
        a.h=C.height[0];a.stance=0;a.reload=a.hide=0;a.ammo[0]=30;a.cover=null;
        let choices=0;
        for(let i=-3;i<=3;i++)for(let z=-4;z<=4;z+=2)for(const s of [-1,1]){
          a.p.set(x+i,0,z);me.p.set(x+s*8,bank(-6),-6);
          if(!visible(eye(a),eye(me)))continue;
          const goal=nearbyCover(a,me);
          if(!goal||dist(goal,a.p)<.1)continue;
          check(goal.y===0&&ground(goal.x,goal.z)===0,'dash off bridge at '+x);
          choices++;
        }
        check(choices>0,'no deck dashes at '+x);
        decks+=choices;
      }
      return {bridges:bridges.length,decks};
    });
    assert.deepEqual(errors,[]);
    console.log('Creek reload cover and deck dashes passed',stats);
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
