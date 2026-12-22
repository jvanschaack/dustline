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
      window.requestAnimationFrame=()=>0;
      let seed=42;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const stats=await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(mode){
        Object.assign(opt,{mode,hc:false,allies:1,enemies:1});start();paused=false;now=20;phase='live';ends=now+C.round;dt=1/60;
        units[2].dead=now;units[2].down=false;
      }
      let walks=0,paths=0,recoveries=0,rescues=0;
      for(const x of bridges)for(const s of [-1,1]){
        setup(2);
        const below=V(x,-2.4,0),above=V(x,0,0);
        const entrance=V(x+s*6,-2.4,0),exit=V(x-s*6,-2.4,0);
        check(route(entrance,exit).length===12,'crossing detour');
        check(route(above,below).length>15&&route(below,above).length>15,'direct path through deck');
        check(clear(x,-2.4,0,1.8)&&!clear(x,-2.1,0,1.8)&&clear(x,0,0,1.8),'headroom');
        for(const hz of [45,60,144])for(const h of [0,1,2]){
          dt=1/hz;me.p.copy(entrance);me.move.set(0,0,0);
          Object.assign(me,{vy:0,h:C.height[h],stance:h,grounded:true,yaw:-s*pi/2});
          const speed=[9,2.8,1.3][h];
          for(let i=0;i<hz*13/speed;i++){
            now+=dt;movement(me,V(-s,0,0),speed);
            check(Math.abs(me.p.y+2.4)<1e-5,'teleported onto deck');
          }
          check((me.p.x-x)*s< -5.5,'blocked passage');walks++;
        }
        me.p.copy(below);me.h=1.8;me.stance=0;me.grounded=true;dt=1/60;
        check(!inZone(me)&&!inReach(me,above),'contested or reached through deck');
        check(objectiveLevel(above,'TAKE')==='ZONE ABOVE'&&objectiveLevel(below,'TAKE')==='TAKE','upper marker');
        jump();
        for(let j=0;j<80;j++){now+=dt;movement(me,V(),0);check(me.p.y< -2.19&&!me.mantle,'ceiling escape')}
        check(me.grounded,'did not land');
        if(!x)for(const hz of [30,45,60,144]){
          me.p.copy(below);me.h=.52;me.stance=2;me.grounded=true;me.vy=0;dt=1/hz;
          units[1].p.set(1,0,26);relay.last=now;relay.until=now+relayCycle;
          const held=relay.held[0];
          for(let i=0;i<4*hz;i++){
            if(me.grounded)jump();
            now+=dt;movement(me,V(),0);relayLogic();
            check(!inZone(me)&&relay.held[0]===held,'prone jump captured from below at '+hz);
          }
          me.vy=0;me.grounded=true;me.stance=0;me.h=1.8;
        }
        me.p.copy(above);check(inZone(me)===(x===0),'wrong surface objective');
        check(objectiveLevel(below,'TAKE EMP')==='TAKE EMP BELOW','lower marker');
        for(const h of [-2.4,0]){
          me.p.set(x,h,0);units[1].p.copy(entrance);
          nextCall=0;callSquad();
          check(rally&&[...rally.goals.values()].every(p=>p.y===h),'wrong rally level '+h);
          endRally()
        }
        for(let z=-4;z<=4;z++)for(let u=-3;u<=3;u++){
          const p=V(x+u,-2.4,z);
          if(!clear(p.x,p.y,p.z,1.83,.43))continue;
          check(caseLanding(p).equals(p),'moved case');
          const path=route(entrance,p);
          check(path.length&&path[0].equals(p),'wrong goal '+p.toArray());
          paths++
        }
        for(const task of ['case','revive']){
          setup(1);
          const ally=units[1];
          ally.p.copy(entrance);ally.checkpoint=true;
          me.p.copy(task==='case'?above:below);
          if(task==='case'){
            emp.p=caseLanding(below);check(!interaction(me),'case through deck')
          }else{
            emp.p.set(0,0,40);me.dead=now;me.down=true;
          }
          for(let i=0;i<600;i++){
            now+=dt;pathBudget=1;
            bot(ally);
            if(task==='case'?emp.carrier===ally:!me.dead)break;
          }
          check(task==='case'?emp.carrier===ally:!me.dead,'failed '+[task,x,s,ally.p.toArray()]);
          if(task==='case')recoveries++;else rescues++
        }
      }
      let corners=0;
      // Nearest whole metre is inside a crate. Replanning must keep the
      // carrier in the creek rather than sending it to the road overhead.
      for(const [x,z] of [[-36.4,1.6],[-36.4,2.7],[-36.4,3.7],[-36.2,1.6],[-36.2,2.7],[-36.2,3.7],[-35.5,1.6]]){
        for(const startX of [-45,-33]){
          setup(1);
          const ally=units[1],drop=V(x,-2.4,z);
          check(clear(x,-2.4,z,1.8),'corner blocked '+[x,z]);
          me.p.set(-39,0,0);ally.p.set(startX,-2.4,0);ally.checkpoint=true;
          emp.p=caseLanding(drop);check(emp.p.equals(drop),'moved corner drop');
          for(let i=0;i<600&&!emp.carrier;i++){now+=dt;pathBudget=1;bot(ally)}
          check(emp.carrier===ally,'corner pickup '+[x,z,startX,ally.p.toArray()]);
          corners++
        }
      }
      return {walks,paths,recoveries,rescues,corners}
    });
    assert.deepEqual(errors,[]);
    console.log('Bridge deck separation, headroom, underpass routes, rally and Cyber passed',stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
