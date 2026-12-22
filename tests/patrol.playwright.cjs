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
      let seed=42,force=false;
      window.reseed=n=>{seed=n};
      window.rollSupport=()=>{force=true};
      Math.random=()=>{
        if(force){force=false;return 0}
        return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
      };
      window.requestAnimationFrame=()=>0;
    });
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      Object.assign(opt,{mode:0,allies:0,enemies:1,hc:false,diff:1});
      function setup(){
        start();now=50;ends=350;phase='live';paused=false;dt=1/60;
        me.p.set(0,0,16);me.kit.p=1;me.kit.r=0;me.kit.a=2;
        const a=units[1];a.p.set(0,0,6);a.yaw=0;a.nextThink=0;
        a.grenTime=999;a.checkpoint=true;
        return a
      }
      // The same patrol must emerge for either hidden location, even at replans.
      function patrolPath(x){
        const a=setup();a.p.set(0,0,0);me.p.set(x,0,48);
        a.flank=0;window.reseed(42);
        const path=[];
        for(let i=0;i<330;i++){
          if(i===150)a.change=now;
          tick();
          check(!visible(eye(a),eye(me))&&!a.target&&!a.memory,'invalid hidden setup');
          if(i%30===0)path.push([a.goal.toArray(),a.p.toArray()]);
        }
        return JSON.stringify(path)
      }
      check(patrolPath(-52)===patrolPath(52),'hidden Ghost changed patrol');
      const lanes=new Set();
      for(let i=0;i<40;i++){
        const a=setup();
        for(let j=0;j<120;j++)tick();
        check(!me.dead&&!a.target&&a.shot<0,'turned on silent rear flank');
        a.goal=null;a.p.set(0,0,0);
        const g=orders(a);
        check(grid[node(g.x,g.z)]&&route(a.p,g).length,'unreachable patrol point');
        lanes.add(Math.round(g.x/20));
      }
      check(lanes.has(0)&&Math.min(...lanes)<0&&Math.max(...lanes)>0,'lost flanking lanes');

      // Hold the strike for a recent report. Other queued support can still launch.
      const a=setup();
      function support(){
        a.nextThink=now+1;window.rollSupport();bot(a)
      }
      a.awards=[2,0];support();
      check(uav[1]>now&&a.awards.join()==='2'&&!aircraft.length,'blind strike or blocked UAV');
      perceive(a);check(!a.target&&!a.memory,'Ghost revealed by UAV');
      a.memory=V(30,0,30);a.forget=now-.1;support();
      check(a.awards.includes(2)&&!aircraft.length,'expired strike coordinates');

      // The UAV can report the ordinary player through smoke but cannot grant a shot.
      me.p.z=24;me.tactical=1;launch(me,3,V(),now);
      const g=grenades.at(-1);g.stuck=true;g.p.set(0,.08,15);
      equipment();now+=1.1;equipment();me.noise=me.loud=0;
      a.yaw=pi;a.memory=null;perceive(a);
      check(!a.target&&!a.memory&&!visible(eye(a),eye(me)),'smoke or Ghost bypass');
      me.kit.p=0;perceive(a);
      check(!a.target&&a.memory?.equals(me.p),'missing UAV coordinates');
      const report=me.p.clone();
      me.p.x+=3;support();
      check(aircraft.length===3&&aircraft[1].center.equals(report),'strike tracked hidden movement');

      // Even a cached visual target must not update strike coordinates or fire through smoke.
      const b=setup();b.yaw=pi;me.p.z=24;perceive(b);
      check(b.target===me,'missing visual control');
      const seen=me.p.clone();me.p.z+=2;
      smoke.push({p:V(0,1.5,15),r:4.8});
      b.nextThink=now+.16;b.react=now-.1;b.awards=[2];
      window.rollSupport();bot(b);
      check(b.shot<0&&aircraft[1].center.equals(seen),'stale target bypassed smoke');
      perceive(b);check(!b.target,'failed to drop concealed target');

      // Damage attribution must not become a live radar ping on the attacker.
      for(const mode of [0,1,2]){
        Object.assign(opt,{mode,allies:1,enemies:1,hc:true});
        start();now=50;phase='live';
        const [,ally,enemy]=units;
        ally.p.set(0,0,8);ally.yaw=0;enemy.p.set(0,0,-4);
        me.p.set(45,0,-47);
        perceive(ally);check(ally.target===enemy,'missing hostile report');
        damage(ally,me,2,W[5].name);
        ally.nextThink=now+.15;ally.awards=[2];window.rollSupport();bot(ally);
        check(ally.hp===28&&aircraft[1]?.center.equals(enemy.p),'friendly fire redirected strike');
      }
      Object.assign(opt,{mode:0,allies:0,hc:false});
      for(const weapon of ['Gunship','Airstrike','Frag']){
        const enemy=setup();
        me.p.set(45,0,-47);enemy.p.set(0,0,8);
        if(weapon==='Gunship'){me.awards=[3];activate(me,3);air()}
        else blast(eye(enemy).add(V(0,0,6)),me,7,weapon,weapon==='Frag'?me.deaths:undefined);
        check(enemy.hp<100&&!enemy.dead&&enemy.taggers[me.id]===now,weapon+' lost damage credit');
        check(!enemy.memory,weapon+' revealed remote owner');
        damage(enemy,me,2,W[0].name);
        const lastHit=me.p.clone();me.p.x+=2;
        check(enemy.memory?.equals(lastHit)&&enemy.forget===now+3,'direct hit lost position');
      }

      // Reproduce a retreat at the mill with a live patrol path leading toward the shooter.
      function encounter(x,z,u,v){
        const a=setup();a.p.set(x,0,z);me.p.set(u,0,v);
        a.yaw=angle(a.p,me.p);a.target=me;a.react=now-.1;
        a.weapon=a.kit.w=0;a.ammo[0]=30;a.reserve[0]=90;
        a.path=[V(0,0,30)];a.nextPath=now+1;
        check(visible(eye(a),eye(me)),'invalid exposed starting position');
        return a
      }
      function retreat(a){
        window.reseed(1);perceive(a);
        check(a.hide>now&&!a.path.length&&a.nextPath===0,'stale patrol path');
        check(dist(a.p,a.cover)<=5.01&&clear(a.cover.x,a.cover.y,a.cover.z,1.8),'unreachable cover');
        for(let i=0;i<60;i++)tick();
        check(a.stance===1&&!visible(eye(a),eye(me))&&a.shot<0,'failed to break sight');
      }
      const hurt=encounter(-11,-17.9,-20.3,11.6);
      hurt.ammo[0]=3;hurt.kit.q=1;
      damage(hurt,me,65,W[0].name);retreat(hurt);
      check(hurt.p.z<-18,'followed old path instead of stepping behind wall');
      check(hurt.reload>now&&hurt.hide>=hurt.reload,'abandoned tactical reload');
      // Reload in place behind low cover, or sidestep when a crouch alone is insufficient.
      for(const x of [-10,22]){
        const a=encounter(x,12,x,36);
        a.ammo[0]=0;reload(a);a.react=now+.1;
        window.reseed(1);perceive(a);check(!a.hide,'reload bypassed reaction time');
        now=a.react;retreat(a);
        check(a.hide>=a.reload&&a.reload>now,'left cover during reload');
        check(x===-10?a.speed===0&&a.p.x===x&&a.p.z===12:Math.abs(a.p.x-x)>1,'wrong use of cover');
        for(let i=0;i<90;i++)tick();
        check(!a.reload&&a.ammo[0]&&a.hide<now&&orders(a)!==a.cover,'failed to resume after reload');
      }
      const open=encounter(0,50,0,58);
      damage(open,me,65,W[0].name);window.reseed(1);perceive(open);
      check(!open.hide&&open.target===me,'abandoned fight for nonexistent cover');
      const unseen=encounter(-10,12,-10,36);
      unseen.ammo[0]=0;reload(unseen);smoke.push({p:V(-10,1.5,24),r:4.8});
      window.reseed(1);perceive(unseen);
      check(!unseen.target&&!unseen.hide,'selected cover against an unseen shooter');

      // Two empty Ramparts used to claim cover only 53 cm apart. The second
      // could also move into the lane after the first had already committed.
      opt.enemies=2;
      function emptyRampart(a){
        a.weapon=a.kit.w=2;a.kit.q=1;a.ammo[2]=0;a.reserve[2]=100;
        a.yaw=angle(a.p,me.p);a.target=me;a.react=now-.1;a.grenTime=999;
        reload(a);window.reseed(1);perceive(a);
      }
      for(const late of [false,true]){
        const a=encounter(22,12,22,36),mate=units[2];
        if(!late)mate.p.set(23.25,0,12);
        emptyRampart(a);
        if(late)mate.p.set(23.25,0,12);
        emptyRampart(mate);
        check(a.cover&&mate.cover&&dist(a.cover,mate.cover)>.61,'overlapping destinations');
        for(let i=0;i<240;i++){
          tick();
          for(const u of [a,mate]){
            check(u.grounded,'jumped into teammate during reload');
            if(i>=60)check(u.reload>now&&u.stance===1&&!visible(eye(u),eye(me)),'stalled in view');
          }
        }
      }
      const blocked=encounter(22,12,22,36);
      emptyRampart(blocked);
      check(blocked.cover.x>23,'expected right lane');
      units[2].p.set(23.25,0,12);
      // Keep this teammate stationary and let the reloader perceive and move normally.
      for(let i=0;i<90;i++){now+=dt;bot(blocked);check(blocked.grounded,'jumped at blocked lane')}
      check(blocked.p.x<21&&blocked.stance===1&&!visible(eye(blocked),eye(me)),'failed to change lanes');
    });
    assert.deepEqual(errors,[]);
    console.log('Hidden patrols, flanking lanes, last reports, smoke, Ghost, UAV and cover checks passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
