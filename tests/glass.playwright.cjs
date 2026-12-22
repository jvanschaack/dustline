const {chromium}=require('playwright-core');
const {join}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function run(){
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
    await page.goto(pathToFileURL(join(__dirname,'..','Dustline.html')).href);
    const count=await page.evaluate(()=>{
      const check=(condition,message)=>{if(!condition)throw Error(message)};
      const broken=()=>panes.filter(p=>p.broken);
      const matrix=p=>{const m=new T.Matrix4();p.batch.getMatrixAt(p.index,m);return m};
      const original=new Map(panes.map(p=>[p,matrix(p)]));
      Object.assign(opt,{allies:0,enemies:1,mode:0,hc:false});
      start();paused=false;dt=1/60;now=6;
      const enemy=units[1];
      let rings=0;
      sound=(frequency,duration,gain,pos)=>{if(frequency===2170&&pos)rings++};
      me.p.set(-16.58,0,12.9);me.yaw=pi;me.pitch=0;ads=1;
      enemy.p.set(-16.58,0,14.1);
      check(visible(eye(me),eye(enemy))&&!broken().length,'Sight query changed the window');
      fire(me);
      const panel=broken()[0];
      check(enemy.hp<100&&broken().length===1&&rings===1,'Shot through one pane');
      check(matrix(panel).equals(hiddenPane),'Still rendered after shot');
      const initial=enemy.hp;
      now+=.3;drift=kick=0;fire(me);
      check(enemy.hp===2*initial-100&&rings===1,'Repeat damage or duplicate sound');
      restorePanes();now+=.4;melee();
      check(enemy.dead&&panel.broken,'Knife contact');
      newRound();
      check(!broken().length&&matrix(panel).equals(original.get(panel)),'Round reset');
      me.p.set(-16.58,0,12.9);me.yaw=pi;me.pitch=0;
      prime('KeyG');equipment();
      check(!broken().length,'Preview broke a pane');
      releaseGrenade();
      for(let i=0;i<4;i++){now+=dt;equipment()}
      check(panel.broken&&!grenades[0].bounced,'Grenade collision changed');
      restorePanes();
      blast(V(-16.58,1.6,12.9),me,7,'Frag');
      check(panel.broken&&broken().length<panes.length,'Blast radius');
      newRound();now+=2;
      enemy.p.set(17.2,3.3,17.1);
      me.awards.push(3);activate(me,3);air();
      check(enemy.hp===77&&broken().length===1,'Gunship shot through depot');
      restorePanes();
      for(const pane of panes){
        const d=pane.size.x<.1?V(1,0,0):V(0,0,1);
        const o=pane.p.clone().addScaledVector(d,-.25);
        breakAlong(o,d,.1);
        check(!pane.broken,'Glass past a blocked ray');
        breakAlong(o,d,.5);
        check(pane.broken,'Missed pane');
      }
      flushEffects();
      check(pools.shard.batch.count===56,'Unbounded shards');
      now+=1;effects();flushEffects();
      check(!pools.shard.batch.visible,'Stale shards');
      quit();loop(last+17);
      check(panes.every(p=>!p.broken&&matrix(p).equals(original.get(p))),'Lobby reset');
      return panes.length;
    });
    // Each stair house has one fewer double window beside the west entrance.
    assert.equal(count,184);
    assert.deepEqual(errors,[]);
    console.log('184 panes, bullet damage, knife, grenade, blast, gunship, sight, bounded shards and resets passed');
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
