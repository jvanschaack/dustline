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
      Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      let ally,enemy;
      function setup(){
        Object.assign(opt,{mode:0,allies:1,enemies:1,hc:false});
        start();now=10;dt=1/60;paused=false;
        [,ally,enemy]=units;
        me.p.set(2,0,6);ally.p.set(0,0,6);ally.yaw=0;
        enemy.p.set(0,0,-5);enemy.yaw=0;enemy.target=me;
        Object.assign(enemy.kit,{w:0,a:0,p:1,r:0});
        enemy.weapon=0;enemy.ammo[0]=30;
        smoke=[{p:V(0,1.4,0),r:4.8}];
      }
      // Check the actual unit dots on both the rotating and full maps.
      function radar(report){
        const draw=ctx.arc;
        try{
          for(const full of [false,true]){
            const dots=[];
            ctx.arc=function(x,z,r,...args){
              if(r===1.3)dots.push([x,z]);
              return draw.call(this,x,z,r,...args)
            };
            map(160,160,280,full);
            const expected=[ally.p,report].filter(Boolean).map(p=>[p.x,p.z]);
            check(JSON.stringify(dots)===JSON.stringify(expected),'radar '+JSON.stringify({full,dots,expected}));
          }
        }finally{ctx.arc=draw}
      }
      function hidden(report){
        check(!visible(eye(ally),eye(enemy)),'expected smoke screen');
        perceive(ally);
        check(!ally.target&&(report?ally.memory?.equals(report):!ally.memory),'bad hidden contact '+JSON.stringify({actual:ally.memory,report}));
      }
      setup();
      const shot=enemy.p.clone();fire(enemy);now+=.2;
      enemy.p.x=3;ally.p.x=-1;hidden(shot);radar(shot);
      uav[0]=now+1;hidden(shot);radar(shot); // Ghost is not a live UAV contact.
      enemy.kit.p=0;hidden(enemy.p);radar(enemy.p);
      const seen=enemy.p.clone();enemy.p.x=2;now+=1.1;
      hidden(seen);radar(shot); // A stale shot must not overwrite more recent intel.
      now+=.31;radar(null);

      setup();
      enemy.kit.a=2;fire(enemy);movement(enemy,V(1,0,0),6);
      check(enemy.speed>1,'missing quiet step');hidden(null);radar(null);
      equipWeapon(enemy,5);now+=.3;fire(enemy);
      const pistol=enemy.p.clone();enemy.p.x+=2;now+=.1;hidden(pistol);radar(pistol);
      spawn(enemy);radar(null);

      setup();
      fire(enemy);now+=.1;enemy.kit.r=1;enemy.p.x=1;movement(enemy,V(1,0,0),6);
      const step=enemy.p.clone();enemy.p.x=2;now+=.1;hidden(step);radar(shot);
      now+=.3;hidden(step); // The step expired while the older shot still rings.
      setup();
      enemy.kit.r=1;movement(enemy,V(1,0,0),6);
      const foot=enemy.p.clone();enemy.p.z=-9;now+=.1;hidden(foot);radar(null);
      ally.memory=null;now+=.23;hidden(null);

      // Crossing into range after the sound cannot reveal the new position.
      setup();ally.p.z=20;enemy.p.z=-24;fire(enemy);enemy.p.z=-21;now+=.2;hidden(null);
      ally.p.z=18;enemy.p.z=-26;hidden(V(0,0,-24));
      now+=1.41;ally.memory=null;hidden(null);

      setup();smoke=[];ally.yaw=pi;
      fire(enemy);enemy.p.x=1;now+=.4;perceive(ally);
      check(!ally.target&&ally.memory?.equals(shot),'old report tracked a silent rear flank');
      ally.yaw=0;perceive(ally);
      check(ally.target===enemy&&ally.memory.equals(enemy.p),'visible opponent lost');
      setup();smoke=[];ally.yaw=pi;fire(enemy);perceive(ally);
      check(ally.target===enemy,'missed a visible shooter at the sound');
    });
    assert.deepEqual(errors,[]);
    console.log('Shot and step reports, map positions, UAV, Ghost, suppressor, hearing range and visibility passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
