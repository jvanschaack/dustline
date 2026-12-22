const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    await page.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)};
      function setup(mode=0){
        Object.assign(opt,{allies:2,enemies:1,mode,hc:false});
        start();now=5;phase='live';dt=1/60;
        me.p.set(0,0,20);me.yaw=me.pitch=0;
        units[1].p.set(0,0,18);units[2].p.set(0,0,16);
        units[3].p.set(0,0,8);
        me.kit.s=[0,1,3];
        return units.slice(1)
      }
      const kill=(a,b)=>damage(b,a,200,'Knife');
      for(const mode of [0,1,2]){
        let [ally,,enemy]=setup(mode);
        me.streak=me.best=2;
        damage(enemy,ally,1,'Test');
        me.awards=[3];activate(me,3);
        for(let i=0;i<6;i++){air();now+=.25}
        check(enemy.dead&&me.kills===1&&me.score===100&&ally.assists===1,'support credit');
        check(me.streak===2&&me.best===2&&!me.awards.length&&score[0]===(mode===0?1:0),'support funded itself');
        spawn(enemy);now+=2;kill(me,enemy);
        check(me.streak===3&&me.awards.join()==='0','normal reward after support');
        spawn(enemy);now+=2;enemy.p.set(0,0,8);
        blast(eye(enemy),me,9,'Airstrike');
        check(me.kills===3&&me.streak===3&&me.awards.length===1,'strike duplicated threshold');
        kill(enemy,me);spawn(me);
        for(let i=0;i<12;i++){
          spawn(enemy);enemy.p.set(0,0,8);now+=1.1;
          for(let j=0;j<5;j++){air();now+=.25}
        }
        check(me.kills>4&&me.kills<=11&&!aircraft.length&&!me.streak&&!me.awards.length&&me.best===3,'post-respawn support loop');
      }
      // Keep the burst on a valid opponent, then rotate past a respawned target.
      let [near,other,owner]=setup();
      me.safe=now+1;me.p.set(8,0,0);near.p.set(10,0,0);other.p.set(0,0,1);
      owner.awards=[3];activate(owner,3);
      const ship=aircraft[0];
      air();check(near.hp===77&&other.hp===100&&me.hp===100,'protected slot or range priority');
      for(let i=0;i<4;i++){now+=.25;air()}
      check(near.dead&&me.hp===100,'lost burst');
      spawn(near);near.safe=0;near.p.set(10,0,0);now+=1.5;air();
      check(near.hp===100&&me.hp===100&&other.hp===100,'no break between bursts');
      now+=.16;air();
      check(near.hp===100&&me.hp===77,'repeated focus');
      ship.hp=0;now+=.25;air();
      check(!aircraft.length&&me.hp===77,'destroyed gunship fired');

      for(const state of ['alive','dead','spawned']){
        let [,,enemy]=setup();
        me.streak=me.best=2;me.safe=now+1;
        launch(me,1,V());check(!me.safe,'protected throw');
        const g=grenades[0];g.stuck=true;g.p.copy(eye(enemy));
        if(state!=='alive')kill(enemy,me);
        if(state==='spawned')spawn(me);
        now=g.end;equipment();
        check(me.kills===1&&me.score===100,'sticky credit');
        check(state==='alive'?me.best===3&&me.awards.join()==='0':me.best===2&&!me.awards.length,'sticky '+state);
      }
      let [ally,,enemy]=setup(1);
      me.safe=now+1;enemy.p.set(0,0,19);melee();
      check(enemy.dead&&!me.safe,'protected melee');
      me.awards=[0,0];ally.awards=[0];
      activate(me,0);let expires=now+C.uav;
      activate(me,0);now+=3;activate(ally,0);
      check(me.awards.length===1&&ally.awards.length===1&&uav[0]===expires,'wasted UAVs');
      now=expires;activate(me,0);
      check(!me.awards.length&&uav[0]===now+C.uav,'saved UAV');
      newRound();check(!uav[0]&&!ally.awards.length&&!aircraft.length,'round reset');
    });
    assert.deepEqual(errors,[]);
    console.log('Support credit, streak isolation, target rotation, safe attacks and repeated UAVs passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
